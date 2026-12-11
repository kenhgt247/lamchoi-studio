import unittest
from multiscene_pipeline import merge_narration

class MultiTests(unittest.TestCase):
    def test_global_subtitles(self):
        m={"duration":20,"lines":[{"id":"01","at":1,"audioPath":"audio/01.wav","durationSec":2,"show":"Xin chào"}]}
        result=merge_narration([("scene-01",m),("scene-02",m),("scene-03",m)])
        self.assertEqual(result["duration"],60)
        self.assertEqual([l["at"] for l in result["lines"]],[1,21,41])
        self.assertEqual(len({l["id"] for l in result["lines"]}),3)
