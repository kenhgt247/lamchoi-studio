"""Direct local VieNeu Turbo speech verification (no inference API)."""
import argparse
import array
import hashlib
import json
import math
import os
from pathlib import Path
import re
import sys
import time
import wave

ROOT = Path(__file__).resolve().parent
CIT = ROOT / "vendor/cit-voice-studio"
PRESETS = CIT / "src/vieneu/assets/voices_v3_turbo.json"

def catalog(path=PRESETS):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    return [{"id": n, "description": v.get("description",""), "gender": v.get("gender","")}
            for n,v in data["presets"].items()]

def validate_samples(data, allowed):
    if not isinstance(data,dict) or not isinstance(data.get("lines"),list) or not 1 <= len(data["lines"]) <= 24:
        raise ValueError("Cần 1–24 câu đọc")
    seen=set()
    result=[]
    for l in data["lines"]:
        if not isinstance(l,dict):
            raise ValueError("Lời thoại không hợp lệ")
        id_,voice,text=(l.get(k) for k in ("id","voice","say"))
        if not isinstance(id_,str) or not re.fullmatch(r"[a-zA-Z0-9_-]{1,40}",id_) or id_.lower() in seen:
            raise ValueError("ID không hợp lệ hoặc trùng")
        if id_.lower() in {"con","prn","aux","nul"} or re.fullmatch(r"(com|lpt)[1-9]",id_.lower()):
            raise ValueError("ID trùng tên thiết bị Windows")
        seen.add(id_.lower())
        if not isinstance(voice,str) or voice not in allowed:
            raise ValueError(f"Giọng không có trong preset: {voice}")
        if not isinstance(text,str) or not 1 <= len(text.strip()) <= 250:
            raise ValueError("Lời đọc phải từ 1–250 ký tự")
        at=l.get("at")
        if at is not None and (type(at) not in (int,float) or not math.isfinite(at) or at<0):
            raise ValueError("Thời điểm không hợp lệ")
        result.append(dict(id=id_,voice=voice,say=text.strip(),at=at))
    return result

def inspect_wav(path):
    with wave.open(str(path),"rb") as w:
        rate,ch,n,width=w.getframerate(),w.getnchannels(),w.getnframes(),w.getsampwidth()
        if (rate,ch,width)!=(48000,1,2) or not .2<=n/rate<=120:
            raise ValueError("WAV phải mono PCM16 48kHz, 0.2–120s")
        samples=array.array("h",w.readframes(n))
    if sys.byteorder!="little":
        samples.byteswap()
    if len(samples)!=n:
        raise ValueError("Tệp WAV thiếu mẫu")
    duration=n/rate
    peak=max(abs(v) for v in samples)/32768
    rms=math.sqrt(sum((v/32768)**2 for v in samples)/n)
    clipped=sum(abs(v)>=32760 for v in samples)/n
    if peak<.01 or rms<.001 or clipped>.005:
        raise ValueError(f"Audio không đạt: peak={peak:.4f}, rms={rms:.4f}, clipped={clipped:.4%}")
    return dict(sampleRate=rate,channels=ch,durationSec=round(duration,6),peak=round(peak,6),
                rms=round(rms,6),clippingRatio=round(clipped,7),sha256=hashlib.sha256(Path(path).read_bytes()).hexdigest())

def render(args):
    # Configure Hub before importing upstream. No remote speech inference.
    for key in ("HF_HUB_OFFLINE","TRANSFORMERS_OFFLINE"):
        if args.allow_model_download:
            os.environ.pop(key,None)
        else:
            os.environ[key]="1"
    os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY","1")
    os.environ.setdefault("HF_HUB_DISABLE_IMPLICIT_TOKEN","1")
    from studio import check_sources
    check_sources()
    lines=validate_samples(json.loads(Path(args.project).read_text(encoding="utf-8")),{v["id"] for v in catalog()})
    output=Path(args.output).resolve()
    output.mkdir(parents=True,exist_ok=True)
    report=output/"report.json"
    report.unlink(missing_ok=True)
    sys.path.insert(0,str(CIT/"src"))
    from vieneu import Vieneu
    start=time.perf_counter()
    engine=Vieneu(mode="v3turbo",device="cpu",backend="onnx",precision=args.precision,threads=args.threads)
    load_sec=time.perf_counter()-start
    records=[]
    try:
        live={v[1] for v in engine.list_preset_voices()}
        for l in lines:
            if l["voice"] not in live:
                raise RuntimeError(f"Preset không có trong engine: {l['voice']}")
            t=time.perf_counter()
            wav=engine.infer(l["say"],voice=l["voice"])
            tmp=output/(l["id"]+".tmp.wav")
            path=output/(l["id"]+".wav")
            try:
                engine.save(wav,str(tmp))
                metrics=inspect_wav(tmp)
                tmp.replace(path)
            finally:
                tmp.unlink(missing_ok=True)
            sec=time.perf_counter()-t
            records.append({**l,**metrics,"audioPath":path.name,"synthesisSec":round(sec,3),"realTimeFactor":round(sec/metrics["durationSec"],3)})
            print(f"{l['id']} / {l['voice']}: {metrics['durationSec']:.2f}s audio, {sec:.2f}s compute",flush=True)
        if len({r["sha256"] for r in records})!=len(records):
            raise ValueError("Các câu thử có dữ liệu âm thanh trùng nhau")
    finally:
        engine.close()
    report.write_text(json.dumps(dict(engine="VieNeu v3 Turbo",backend="onnx",device="cpu",precision=args.precision,
        offlineMode=not args.allow_model_download,loadSec=round(load_sec,3),lines=records,
        note="Technical WAV checks only; pronunciation and perceived voice quality require listening."),ensure_ascii=False,indent=2),encoding="utf-8")
    print("PASS:",report,flush=True)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="cmd",required=True)
    sub.add_parser("voices")
    r=sub.add_parser("render")
    r.add_argument("--project",default=str(ROOT/"projects/voice-samples.json"))
    r.add_argument("--output",default=str(ROOT/"output/voice"))
    r.add_argument("--precision",choices=["int8","fp32"],default="int8")
    r.add_argument("--threads",type=int,choices=range(1,9),default=4)
    r.add_argument("--allow-model-download",action="store_true")
    a=p.parse_args()
    if a.cmd=="voices":
        print(json.dumps(catalog(),ensure_ascii=False,indent=2))
    else:
        render(a)

if __name__=="__main__":
    main()
