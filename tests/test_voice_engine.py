import math
from pathlib import Path
import struct
import tempfile
import unittest
import wave
from voice_engine import validate_samples, inspect_wav

class VoiceTests(unittest.TestCase):
    def test_valid(self):
        rows=validate_samples({"lines":[{"id":"a","voice":"Hải Đăng","say":" Xin chào ","at":0}]},{"Hải Đăng"})
        self.assertEqual(rows[0]["say"],"Xin chào")
    def test_invalid(self):
        for id_,voice in [("../x","Hải Đăng"),("a","unknown"),("CON","Hải Đăng")]:
            with self.assertRaises(ValueError):
                validate_samples({"lines":[{"id":id_,"voice":voice,"say":"Xin chào"}]},{"Hải Đăng"})
        with self.assertRaises(ValueError):
            validate_samples({"lines":[{"id":"a","voice":"v","say":"a"},{"id":"A","voice":"v","say":"b"}]},{"v"})
    def test_wav_metrics(self):
        # Synthetic test fixture, never a replacement for real TTS.
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/"test.wav"
            for silent in (False,True):
                with wave.open(str(path),"wb") as w:
                    w.setnchannels(1);w.setsampwidth(2);w.setframerate(48000)
                    w.writeframes(b"".join(struct.pack("<h",0 if silent else int(4000*math.sin(i/30))) for i in range(24000)))
                if silent:
                    with self.assertRaises(ValueError):inspect_wav(path)
                else:self.assertAlmostEqual(inspect_wav(path)["durationSec"],.5)
