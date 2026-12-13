"""List the static files a published Game Maker game needs.

Follows the real ES module imports from the village scene, so the exported
ZIP carries exactly the code the game runs and nothing from the film pipeline
that is never loaded.
"""
import json
import posixpath
import re
from pathlib import Path

ENTRIES = ["worlds/village/scene.js", "maker/touch.js"]
# Import map used by worlds/village/index.html, expressed from the web root.
BARE = {"three": "vendor/three/three.module.js"}
PREFIX = {"papercraft/": ""}
EXTRA = ["LICENSE-PAPERCRAFT.txt", "vendor/three/LICENSE"]
SPEC = re.compile(r"""(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"'\s]+)["']""")


def resolve(spec, importer):
    if spec in BARE:
        return BARE[spec]
    for prefix, target in PREFIX.items():
        if spec.startswith(prefix):
            return posixpath.normpath(target + spec[len(prefix):])
    if spec.startswith("./") or spec.startswith("../"):
        return posixpath.normpath(posixpath.join(posixpath.dirname(importer), spec))
    return None


def runtime_files(web):
    web = Path(web)
    seen, todo = set(), list(ENTRIES)
    while todo:
        path = todo.pop()
        if path in seen:
            continue
        file = web / path
        if not file.is_file():
            raise FileNotFoundError(f"Game runtime file missing: {path}")
        seen.add(path)
        if not path.endswith((".js", ".mjs")):
            continue
        for spec in SPEC.findall(file.read_text(encoding="utf-8")):
            target = resolve(spec, path)
            # Text that only looks like an import (comments, examples) resolves to nothing real.
            if target and not target.startswith("..") and (web / target).is_file():
                todo.append(target)
    for extra in EXTRA:
        if (web / extra).is_file():
            seen.add(extra)
    files = sorted(seen)
    size = sum((web / f).stat().st_size for f in files)
    return {"version": 1, "files": files, "bytes": size}


def write_runtime(web):
    data = runtime_files(web)
    out = Path(web) / "maker/runtime.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    return data
