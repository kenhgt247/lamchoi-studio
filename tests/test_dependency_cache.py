import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from dependency_cache import fingerprint,ensure_remotion
import os
class CacheTests(unittest.TestCase):
    def test_lock_hash_and_offline(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)
            (p/"package.json").write_text("{}")
            (p/"package-lock.json").write_text("{}")
            first=fingerprint(p)
            with self.assertRaises(RuntimeError):
                ensure_remotion(p,offline=True)
            def install(*args,**kwargs):
                b=p/"node_modules/.bin"
                b.mkdir(parents=True,exist_ok=True)
                (b/("remotion.cmd" if os.name=="nt" else "remotion")).touch()
            with patch("studio.npm",side_effect=install) as npm:
                self.assertTrue(ensure_remotion(p))
                self.assertFalse(ensure_remotion(p,offline=True))
                self.assertEqual(npm.call_count,1)
                (p/"package-lock.json").write_text('{"changed":true}')
                self.assertNotEqual(first,fingerprint(p))
                with self.assertRaises(RuntimeError):
                    ensure_remotion(p,offline=True)
                self.assertTrue(ensure_remotion(p))
                self.assertEqual(npm.call_count,2)
