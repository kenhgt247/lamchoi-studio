import hashlib
import math
import shutil
import tempfile
import unittest
import wave
from pathlib import Path
from audio_design import synthesize_bed,prepare_voices
from voice_engine import inspect_wav
from speech_animation import envelope
import array
class AudioTests(unittest.TestCase):
    def test_bed_is_deterministic_and_bounded(self):
        with tempfile.TemporaryDirectory() as d:
            a,b=Path(d)/"a.wav",Path(d)/"b.wav"
            s={"ambience":{"kind":"rain","gain":.8},"effects":[{"kind":"chime","at":.3,"length":.5,"gain":1}]}
            synthesize_bed(s,2,42,a);synthesize_bed(s,2,42,b)
            self.assertEqual(a.read_bytes(),b.read_bytes())
            with wave.open(str(a),"rb") as w:
                self.assertEqual(w.getnframes(),96000)
                values=array.array("h",w.readframes(96000))
            self.assertGreater(max(values),500);self.assertLess(max(map(abs,values)),32767)
    @unittest.skipUnless(shutil.which("ffmpeg"),"FFmpeg unavailable")
    def test_processed_voice_matches_duration_and_envelope(self):
        with tempfile.TemporaryDirectory() as d:
            source,dest=Path(d)/"src",Path(d)/"dst";source.mkdir();dest.mkdir()
            path=source/"line.wav"
            with wave.open(str(path),"wb") as w:
                w.setnchannels(1);w.setsampwidth(2);w.setframerate(48000)
                w.writeframes(array.array("h",(round(6000*math.sin(2*math.pi*220*i/48000)) for i in range(96000))).tobytes())
            r={"id":"line","voice":"sample","say":"text",**inspect_wav(path)}
            p={"characters":[{"id":"an","voice":"sample"}],"lines":[{"id":"line","speaker":"an","say":"text"}],"sound":{"voices":{"line":{"rate":1.25,"pitch":2,"gain":1.1}}}}
            post=prepare_voices(p,{"lines":[r]},source,dest)["lines"][0]
            self.assertAlmostEqual(post["durationSec"],1.6,delta=.12)
            self.assertEqual(post["sourceSha256"],r["sha256"])
            self.assertNotEqual(post["sha256"],r["sha256"])
            self.assertAlmostEqual(envelope(dest/"line.wav")["duration"],post["durationSec"],places=5)
