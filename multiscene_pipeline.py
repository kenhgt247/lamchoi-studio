"""Render validated scenes with the existing film pipeline, then assemble a 60s+ movie."""
import argparse
import json
import re
import subprocess
import sys
import uuid
from pathlib import Path
import studio
from film_pipeline import write_json, verify_video, export_srt

ROOT=studio.ROOT
DEFAULT=ROOT/"studio/editor/multiscene-sample.json"

def canonical_movie(path):
    return json.loads(subprocess.check_output(["node",str(ROOT/"studio/editor/multiscene-cli.mjs"),str(path)],encoding="utf-8"))

def merge_narration(scene_manifests):
    lines=[]
    offset=0
    for sid,m in scene_manifests:
        for l in m["lines"]:
            lines.append({**l,"id":sid+"-"+l["id"],"at":l["at"]+offset,"audioPath":f"scenes/{sid}/"+l["audioPath"]})
        offset+=m["duration"]
    return {"duration":offset,"film":"lamchoi-film.mp4","lines":lines}

def assemble(movie,paths,final):
    # Preserve each scene's 20s timeline. Fade through black, not overlapping dialogue.
    filters=[]
    inputs=[]
    concat=""
    n=len(paths)
    for i,p in enumerate(paths):
        inputs+=["-i",str(p)]
        incoming=i>0 and movie["scenes"][i]["transition"]=="fade"
        outgoing=i+1<n and movie["scenes"][i+1]["transition"]=="fade"
        v=f"[{i}:v]setpts=PTS-STARTPTS,setsar=1,format=yuv420p"
        a=f"[{i}:a]asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo"
        if incoming:
            v+=",fade=t=in:st=0:d=0.25"
            a+=",afade=t=in:st=0:d=0.25"
        if outgoing:
            v+=",fade=t=out:st=19.75:d=0.25"
            a+=",afade=t=out:st=19.75:d=0.25"
        # AAC may decode extra padding. Trim to the actual scene duration.
        filters.extend([v+f",trim=duration=20[v{i}]",a+f",apad,atrim=duration=20[a{i}]"])
        concat+=f"[v{i}][a{i}]"
    filters.append(concat+f"concat=n={n}:v=1:a=1[v][mixed]")
    filters.append("[mixed]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]")
    studio.run("ffmpeg","-hide_banner","-loglevel","error",*inputs,"-filter_complex",";".join(filters),
               "-map","[v]","-map","[a]","-c:v","libx264","-preset","fast","-crf","18","-pix_fmt","yuv420p",
               "-r","30","-c:a","aac","-b:a","192k","-ar","48000","-movflags","+faststart","-y",final)

def audio_check(path):
    proc=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(path),"-vn","-af","volumedetect","-f","null","-"],
                        capture_output=True,text=True,encoding="utf-8",errors="replace",check=True)
    result={}
    for key in ("mean_volume","max_volume"):
        m=re.search(rf"{key}:\s*(-?[\d.]+) dB",proc.stderr)
        if not m:raise ValueError("Không đo được âm lượng video")
        result[key+"Db"]=float(m[1])
    if result["mean_volumeDb"]< -35 or result["max_volumeDb"]< -25:
        raise ValueError("Âm thanh quá nhỏ hoặc gần như im lặng")
    return result

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--project",default=str(DEFAULT),type=Path)
    p.add_argument("--output-dir",type=Path)
    p.add_argument("--quality",choices=["review","full"],default="review")
    p.add_argument("--precision",choices=["int8","fp32"],default="int8")
    p.add_argument("--allow-model-download",action="store_true")
    args=p.parse_args()
    studio.check_sources()
    movie=canonical_movie(args.project.resolve())
    out=args.output_dir.resolve() if args.output_dir else studio.OUT/("movie-"+uuid.uuid4().hex[:12])
    out.mkdir(parents=True)
    write_json(out/"project.json",movie)
    (out/"scenes").mkdir()
    paths=[];manifests=[];reports=[]
    for i,scene in enumerate(movie["scenes"]):
        print(f"LC_SCENE:{i+1}/{len(movie['scenes'])} {scene['title']}",flush=True)
        # Do not use untrusted names as filesystem paths. Scene ID is canonical, folder is numeric.
        folder=f"scene-{i+1:02d}"
        source=out/(folder+".json")
        dest=out/"scenes"/folder
        write_json(source,scene["project"])
        cmd=[sys.executable,ROOT/"film_pipeline.py","--project",source,"--output-dir",dest,"--quality",args.quality,"--precision",args.precision]
        if args.allow_model_download:cmd.append("--allow-model-download")
        studio.run(*cmd)
        paths.append(dest/"lamchoi-film.mp4")
        manifests.append((folder,json.loads((dest/"narration.json").read_text(encoding="utf-8"))))
        reports.append(json.loads((dest/"verification.json").read_text(encoding="utf-8")))
    print("LC_STAGE:compose",flush=True)
    final=out/"lamchoi-film.mp4"
    assemble(movie,paths,final)
    merged=merge_narration(manifests)
    write_json(out/"narration.json",merged)
    export_srt(merged,out/"subtitles.srt")
    print("LC_STAGE:verify",flush=True)
    w,h=(540,960) if args.quality=="review" else (1080,1920)
    final_info=verify_video(final,w,h,30,merged["duration"])
    loudness=audio_check(final)
    for i in range(len(paths)):
        studio.run("ffmpeg","-v","error","-ss",i*20+10,"-i",final,"-frames:v",1,"-y",out/f"scene-{i+1:02d}-preview.png")
    write_json(out/"verification.json",dict(quality=args.quality,sceneCount=len(paths),voiceLines=len(merged["lines"]),
         final=final_info,audio=loudness,scenes=reports,transitionMode="fade-through-black or cut; no timeline overlap"))
    print("PASS:",final,flush=True)

if __name__=="__main__":
    main()
