"""Remotion dependencies are installed once per pinned lockfile; no implicit reinstall on each render."""
import hashlib
import os
from pathlib import Path
import json
import studio

def fingerprint(work):
    h=hashlib.sha256()
    for name in ("package.json","package-lock.json"):
        h.update((work/name).read_bytes())
    return h.hexdigest()

def ensure_remotion(work, *, offline=False):
    work=Path(work)
    marker=work/".lc-deps.json"
    digest=fingerprint(work)
    binary=work/"node_modules"/".bin"/("remotion.cmd" if os.name=="nt" else "remotion")
    try:
        ready=binary.is_file() and json.loads(marker.read_text(encoding="utf-8"))["sha256"]==digest
    except (OSError,ValueError,KeyError,TypeError):
        ready=False
    if ready:
        return False
    if offline:
        raise RuntimeError("Thiếu thư viện Remotion đã chuẩn bị. Chạy SETUP-STUDIO.cmd khi có mạng.")
    marker.unlink(missing_ok=True)
    studio.npm("ci","--no-audit","--no-fund",cwd=work)
    if not binary.is_file():
        raise RuntimeError("Không tìm thấy Remotion CLI sau cài đặt")
    marker.write_text(json.dumps({"sha256":digest}),encoding="utf-8")
    return True
