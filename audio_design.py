"""Offline narration post-processing and deterministic procedural sound bed."""
import array
import json
import math
from pathlib import Path
import random
import shutil
import subprocess
import sys
import wave

RATE=48000
DEFAULT={"rate":1,"pitch":0,"gain":1}

def prepare_voices(project,report,source,dest):
    """Verify synthesis provenance before processing; return a new processed report."""
    from voice_engine import inspect_wav
    records=report["lines"]
    if [r["id"] for r in records]!=[l["id"] for l in project["lines"]]:
        raise ValueError("Audio source does not match project")
    settings=(project.get("sound") or {}).get("voices",{})
    allowed={c["id"]:c["voice"] for c in project["characters"]}
    output=[]
    for l,r in zip(project["lines"],records):
        name=l["id"]+".wav"
        raw=source/name
        stats=inspect_wav(raw)
        if stats["sha256"]!=r["sha256"] or r["voice"]!=allowed[l["speaker"]] or r["say"]!=l["say"].strip():
            raise ValueError("Audio source provenance mismatch")
        cfg=settings.get(l["id"],DEFAULT)
        target=dest/name
        if cfg==DEFAULT:
            shutil.copy2(raw,target)
        else:
            hz=round(RATE*2**(cfg["pitch"]/12))
            # Resample changes pitch and time; atempo compensates the time independently.
            tempo=cfg["rate"]/(hz/RATE)
            filt=f"asetrate={hz},aresample={RATE},atempo={tempo:.8f},volume={cfg['gain']:.6f},alimiter=limit=0.94:level=0:latency=1"
            subprocess.run(["ffmpeg","-v","error","-nostdin","-i",str(raw),"-af",filt,"-ac","1","-ar",str(RATE),"-c:a","pcm_s16le","-y",str(target)],check=True)
        post=inspect_wav(target)
        output.append({**r,**post,"sourceSha256":stats["sha256"],"sourceDurationSec":stats["durationSec"],"postProcessing":dict(cfg),"audioPath":name})
    result={**report,"lines":output}
    (dest/"report.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    return result

def synthesize_bed(sound,duration,seed,path):
    """Synthetic ambience/SFX, not recordings. Seeded and bounded PCM16."""
    n=round(duration*RATE);rng=random.Random(int(seed))
    samples=array.array("f",[0.0])*n
    ambience=sound["ambience"];kind=ambience["kind"];gain=ambience["gain"]
    slow=0.0;fast=0.0
    if kind in ("breeze","rain") and gain:
        for i in range(n):
            t=i/RATE
            noise=rng.uniform(-1,1)
            slow=.995*slow+.005*noise
            fast=.82*fast+.18*noise
            if kind=="breeze":
                v=slow*.25+fast*.025
                v*=.7+.3*math.sin(t*.9)**2
            else:
                v=fast*.065+(noise-fast)*.014
            fade=min(1,t/.3,(duration-t)/.3)
            samples[i]+=v*gain*fade
    def add(start,length,volume,fn):
        first=max(0,round(start*RATE));count=min(round(length*RATE),n-first)
        if count<=0:return
        for j in range(count):
            t=j/RATE;u=j/max(1,count-1)
            samples[first+j]+=volume*fn(t,u)
    if kind=="birds" and gain:
        for start in (0.6,2.8,5.9,8.6,12.8,15.4,18.1):
            for k in range(2):
                hz=rng.uniform(1450,2350);d=rng.uniform(.11,.19)
                add(start+k*.22,d,.065*gain,lambda t,u,hz=hz,d=d: math.sin(math.pi*u)**2*math.sin(2*math.pi*(hz*t+520*t*t/d)))
    for e in sound["effects"]:
        k=e["kind"];d=e["length"];g=e["gain"];start=e["at"]
        if k=="chime":
            add(start,d,g*.18,lambda t,u: min(1,t/.008)*math.exp(-5*u)*(math.sin(2*math.pi*660*t)+.45*math.sin(2*math.pi*990*t)))
        elif k in ("step","knock"):
            hz=92 if k=="step" else 210
            add(start,d,g*.22,lambda t,u: min(1,t/.005)*math.exp(-14*u)*(.8*math.sin(2*math.pi*hz*t)+.22*rng.uniform(-1,1)))
        else:
            add(start,d,g*.055,lambda t,u: math.sin(math.pi*u)**2*rng.uniform(-1,1))
    pcm=array.array("h",(round(max(-.92,min(.92,v))*32767) for v in samples))
    if sys.byteorder!="little":pcm.byteswap()
    with wave.open(str(path),"wb") as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(RATE);w.writeframes(pcm.tobytes())

def mix_background(film,project,run_dir):
    sound=project.get("sound")
    if not sound:return None
    bed=run_dir/"sound-bed.wav";synthesize_bed(sound,project["duration"],project["seed"],bed)
    out=run_dir/"film-mixed.tmp.mp4"
    filt=f"[0:a]volume={sound['music']:.6f}[music];[1:a]volume=1[bed];[music][bed]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.92:level=0:latency=1[a]"
    subprocess.run(["ffmpeg","-v","error","-nostdin","-i",str(film),"-i",str(bed),"-filter_complex",filt,"-map","0:v:0","-map","[a]","-c:v","copy","-c:a","aac","-b:a","192k","-movflags","+faststart","-y",str(out)],check=True)
    out.replace(film)
    return {"ambience":sound["ambience"],"music":sound["music"],"effects":len(sound["effects"]),"voiceAdjustments":len(sound["voices"]),"syntheticSoundBed":True}
