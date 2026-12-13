import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from maker_runtime import runtime_files  # noqa: E402

WEB = ROOT / "build/web"


@unittest.skipUnless((WEB / "worlds/village/scene.js").exists(), "run python studio.py prepare first")
class MakerRuntime(unittest.TestCase):
    def test_runtime_is_small_and_complete(self):
        info = runtime_files(WEB)
        files = set(info["files"])
        for needed in ["worlds/village/scene.js", "worlds/village/quest.js", "maker/touch.js", "vendor/three/three.module.js", "LICENSE-PAPERCRAFT.txt"]:
            self.assertIn(needed, files)
        self.assertFalse(any(f.startswith(("films/", "gallery/", "voice/", "editor/index")) for f in files))
        self.assertLess(info["bytes"], 15 * 1024 * 1024)
        for f in files:
            self.assertTrue((WEB / f).is_file(), f)

    def test_written_manifest_matches(self):
        written = json.loads((WEB / "maker/runtime.json").read_text(encoding="utf-8"))
        self.assertEqual(written["files"], runtime_files(WEB)["files"])


if __name__ == "__main__":
    unittest.main()
