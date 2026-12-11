import unittest
import json
from pathlib import Path

class VillageTests(unittest.TestCase):
    def test_timeline(self):
        p=json.loads((Path(__file__).resolve().parents[1]/"studio/worlds/village/project.json").read_text(encoding="utf-8"))
        self.assertEqual(p["duration"],20)
        self.assertEqual(len(p["characters"]),2)
        for name in ("walk","shots"):
            times=[x["at"] for x in p[name]]
            self.assertEqual(times,sorted(set(times)))
            self.assertEqual(times[0],0)
            self.assertEqual(times[-1],p["duration"])
        self.assertTrue(all(0<=x["at"]<p["duration"] for x in p["lines"]))
