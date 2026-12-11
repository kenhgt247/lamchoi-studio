"""Frame-aligned mouth envelope from the actual generated PCM WAV (not phoneme recognition)."""
import array
import math
import sys
import wave

FPS=30

def envelope(path):
    with wave.open(str(path),"rb") as w:
        rate=w.getframerate()
        if (rate,w.getnchannels(),w.getsampwidth())!=(48000,1,2):
            raise ValueError("Expected VieNeu mono PCM16 48 kHz")
        n=w.getnframes()
        values=array.array("h",w.readframes(n))
    if sys.byteorder!="little":values.byteswap()
    if len(values)!=n or n==0:raise ValueError("Invalid speech audio")
    hop=rate//FPS
    rms=[math.sqrt(sum((v/32768)**2 for v in values[i:i+hop])/len(values[i:i+hop])) for i in range(0,n,hop)]
    ranked=sorted(rms)
    ref=max(.012,ranked[int((len(ranked)-1)*.90)])
    # A silence gate, followed by robust normalization. No random lip movement.
    raw=[max(0,min(1,(x-max(.003,ref*.07))/(ref*.8))) for x in rms]
    # Short symmetric smoothing avoids frame jitter while preserving pauses.
    smooth=[round((raw[i]*.7+(raw[i-1] if i else 0)*.15+(raw[i+1] if i+1<len(raw) else 0)*.15),4) for i in range(len(raw))]
    return {"fps":FPS,"duration":n/rate,"mouth":smooth}

def build_speech(manifest,project,audio_dir):
    lines={l["id"]:l for l in project["lines"]}
    result=[]
    for l in manifest["lines"]:
        track=envelope(audio_dir/(l["id"]+".wav"))
        result.append(dict(id=l["id"],speaker=l["speaker"],at=l["at"],gesture=lines[l["id"]].get("gesture","talk"),**track))
    return result
