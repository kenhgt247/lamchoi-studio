import math
import struct
import tempfile
import unittest
import wave
from pathlib import Path
from speech_animation import envelope

class SpeechTests(unittest.TestCase):
    def test_silence_and_sound(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"voice.wav"
            with wave.open(str(p),"wb") as w:
                w.setnchannels(1);w.setsampwidth(2);w.setframerate(48000)
                w.writeframes(b"".join(struct.pack("<h",int(9000*math.sin(i*.1)) if 16000<=i<32000 else 0) for i in range(48000)))
            v=envelope(p)
            self.assertEqual(len(v["mouth"]),30)
            self.assertEqual(v["mouth"][0],0)
            self.assertEqual(v["mouth"][-1],0)
            self.assertGreater(v["mouth"][15],.8)
            self.assertTrue(all(0<=x<=1 for x in v["mouth"]))
