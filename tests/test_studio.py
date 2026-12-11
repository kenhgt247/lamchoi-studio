import unittest
from studio import validate_script, localize_html, capture_harness, CDN, LOCAL

class FoundationTests(unittest.TestCase):
    def test_local_three(self):
        self.assertEqual(localize_html(CDN), LOCAL)
        with self.assertRaises(ValueError):
            localize_html("missing")
    def test_capture_clock(self):
        original = "let last = performance.now(), auto = true;"
        self.assertIn("!Q.has('capture')", capture_harness(original))
        with self.assertRaises(ValueError):
            capture_harness("unexpected")
    def test_script(self):
        d, lines = validate_script({"duration":45,"lines":[{"id":"b","at":2,"show":"B"},{"id":"a","at":0,"show":"A"}]})
        self.assertEqual(d,45)
        self.assertEqual([x["id"] for x in lines],["a","b"])
    def test_invalid_id(self):
        with self.assertRaises(ValueError):
            validate_script({"duration":45,"lines":[{"id":"../evil","at":0,"show":"A"}]})

if __name__=="__main__":
    unittest.main()
