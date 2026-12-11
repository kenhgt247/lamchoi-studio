"""Export a validated World Editor project with Papercraft, local VieNeu and Remotion."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
import uuid
from fractions import Fraction

import studio
from voice_engine import inspect_wav, catalog
from speech_animation import build_speech
from audio_design import prepare_voices, mix_background
ROOT=studio.ROOT
DEFAULT=ROOT/"studio/worlds/village/project.json"

def write_json(path,data):
    Path(path).write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding="utf-8")

def canonical_project(path):
    return json.loads(subprocess.check_output(["node",str(ROOT/"studio/editor/validate-cli.mjs"),str(Path(path).resolve())],encoding="utf-8"))

def voice_lines(p):
    voices={c["id"]:c["voice"] for c in p["characters"]}
    allowed={v["id"] for v in catalog()}
    if any(v not in allowed for v in voices.values()):
        raise ValueError("Preset không tồn tại trong mã nguồn VieNeu đã ghim")
    return [{"id":l["id"],"voice":voices[l["speaker"]],"say":l["say"],"at":l["at"]} for l in p["lines"]]

def make_manifest(p,report,audio_dir):
    records=report["lines"]
    if [r["id"] for r in records]!=[l["id"] for l in p["lines"]]:
        raise ValueError("Danh sách WAV không khớp kịch bản")
    voices={c["id"]:c["voice"] for c in p["characters"]}
    lines=[]
    for i,(l,r) in enumerate(zip(p["lines"],records)):
        path=audio_dir/(l["id"]+".wav")
        stats=inspect_wav(path)
        if r["voice"]!=voices[l["speaker"]] or r["say"]!=l["say"].strip() or stats["sha256"]!=r["sha256"]:
            raise ValueError("Audio không khớp dự án")
        duration=stats["durationSec"]
        limit=p["lines"][i+1]["at"]-.35 if i+1<len(p["lines"]) else p["duration"]-.35
        if l["at"]+duration>limit:
            raise ValueError(f"Lời {l['id']} dài {duration:.2f}s, vượt khoảng trống đến {limit:.2f}s. Sửa timeline hoặc rút ngắn thoại.")
        lines.append(dict(id=l["id"],speaker=l["speaker"],voice=r["voice"],at=l["at"],show=l["show"],audioPath="audio/"+path.name,durationSec=duration))
    return dict(duration=p["duration"],film="film.mp4",lines=lines)

def verify_video(path,width,height,fps,duration):
    data=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(path)],encoding="utf-8"))
    v=next((s for s in data["streams"] if s["codec_type"]=="video"),None)
    a=next((s for s in data["streams"] if s["codec_type"]=="audio"),None)
    if not v or not a:
        raise ValueError("Video thiếu hình hoặc âm thanh")
    if (v["width"],v["height"])!=(width,height) or Fraction(v["avg_frame_rate"])!=fps:
        raise ValueError("Sai kích thước hoặc fps")
    if abs(float(data["format"]["duration"])-duration)>.2:
        raise ValueError("Sai thời lượng video")
    if v.get("nb_frames") not in (None,"N/A") and int(v["nb_frames"])!=round(duration*fps):
        raise ValueError("Sai số khung hình")
    return dict(width=width,height=height,fps=fps,durationSec=float(data["format"]["duration"]),videoCodec=v["codec_name"],audioCodec=a["codec_name"],audioSampleRate=a.get("sample_rate"),sha256=hashlib.sha256(path.read_bytes()).hexdigest())

def srt_stamp(t):
    n=round(t*1000)
    h,n=divmod(n,3600000);m,n=divmod(n,60000);s,n=divmod(n,1000)
    return f"{h:02}:{m:02}:{s:02},{n:03}"

def export_srt(manifest,path):
    text="\n\n".join(f"{i}\n{srt_stamp(l['at'])} --> {srt_stamp(l['at']+l['durationSec'])}\n{l['show']}"
                      for i,l in enumerate(manifest["lines"],1))
    path.write_text(text+"\n" if text else "",encoding="utf-8")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project",default=str(DEFAULT))
    parser.add_argument("--output-dir",type=Path)
    parser.add_argument("--quality",choices=["review","full"],default="review")
    parser.add_argument("--precision",choices=["int8","fp32"],default="int8")
    parser.add_argument("--allow-model-download",action="store_true")
    args=parser.parse_args()
    studio.check_sources()
    for cmd in ("node","ffmpeg","ffprobe"):
        if not shutil.which(cmd):
            raise RuntimeError(f"Thiếu {cmd}")
    p=canonical_project(args.project)
    w,h,fps,scale=(540,960,15,.5) if args.quality=="review" else (1080,1920,30,1)
    run_dir=args.output_dir.resolve() if args.output_dir else studio.OUT/("film-"+uuid.uuid4().hex[:12])
    run_dir.mkdir(parents=True)
    write_json(run_dir/"project.json",p)
    audio=run_dir/"audio"
    audio.mkdir()
    source_audio=run_dir/"audio-source"
    print("EXPORT_DIR:",run_dir,flush=True)
    print("LC_STAGE:voice",flush=True)
    rows=voice_lines(p)
    if rows:
        voice_job=run_dir/"voice-job.json"
        write_json(voice_job,{"lines":rows})
        cmd=[sys.executable,ROOT/"voice_engine.py","render","--project",voice_job,"--output",source_audio,"--precision",args.precision]
        if args.allow_model_download:cmd.append("--allow-model-download")
        studio.run(*cmd)
        report=json.loads((source_audio/"report.json").read_text(encoding="utf-8"))
        report=prepare_voices(p,report,source_audio,audio)
    else:
        report={"lines":[]}
    manifest=make_manifest(p,report,audio)
    write_json(run_dir/"narration.json",manifest)
    export_srt(manifest,run_dir/"subtitles.srt")
    speech=build_speech(manifest,p,audio)
    write_json(run_dir/"speech-animation.json",speech)
    # Prepare only if missing; the CI prepares once. Render snapshot does not overwrite the sample.
    if not (studio.WEB/"editor/voices.mjs").exists():
        studio.prepare()
    print("LC_STAGE:scene",flush=True)
    snapshot=studio.WEB/"worlds/village/render-project.json"
    # exclusive creation avoids two simultaneous jobs mixing projects
    with snapshot.open("x",encoding="utf-8") as fh:
        json.dump({**p,'speech':speech},fh,ensure_ascii=False)
    try:
        studio.capture("worlds/village/index.html?film&export",f"film:timeline={p['duration']},{fps}",f"{w}x{h}",("--audio","--verify-frames","3"),output_dir=run_dir)
    finally:
        snapshot.unlink(missing_ok=True)
    film=run_dir/"film.mp4"
    sound_report=mix_background(film,p,run_dir)
    raw=verify_video(film,w,h,fps,p["duration"])
    # Use the pinned upstream NarratedFilm component, including ducking and embedded Vietnamese fonts.
    print("LC_STAGE:compose",flush=True)
    work=studio.BUILD/"remotion-film"
    shutil.copytree(studio.REM,work,dirs_exist_ok=True,ignore=shutil.ignore_patterns(".git","node_modules"))
    shutil.copy2(film,work/"public/film.mp4")
    shutil.copytree(audio,work/"public/audio",dirs_exist_ok=True,ignore=shutil.ignore_patterns("*.json"))
    write_json(work/"src/lc-narration.json",manifest)
    shutil.copy2(ROOT/"studio/remotion-entry.tsx",work/"src/lc-entry.tsx")
    from dependency_cache import ensure_remotion
    ensure_remotion(work,offline=os.environ.get("LC_OFFLINE_DEPS")=="1")
    final=run_dir/"lamchoi-film.mp4"
    studio.npm("exec","--","remotion","render","src/lc-entry.tsx","LamChoiFilm",final,"--codec=h264",f"--scale={scale}","--concurrency=2",cwd=work)
    print("LC_STAGE:verify",flush=True)
    result=verify_video(final,w,h,30,p["duration"])
    # Extract samples of the composed video (caption and scene review).
    for i,t in enumerate((1.5,7.5,13.5)):
        studio.run("ffmpeg","-v","error","-ss",t,"-i",final,"-frames:v",1,"-y",run_dir/f"review-{i+1}.png")
    write_json(run_dir/"verification.json",dict(quality=args.quality,raw=raw,final=result,voiceLines=len(manifest["lines"]),speechAnimation="wav-rms-30fps",audioDesign=sound_report,projectSha256=hashlib.sha256((run_dir/"project.json").read_bytes()).hexdigest(),note="Technical verification; word-level caption timing is approximate. Listen and inspect final film."))
    print("PASS:",final,flush=True)

if __name__=="__main__":
    main()
