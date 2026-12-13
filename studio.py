"""Local orchestration; rendering and inference use upstream implementations."""
import argparse
import functools
import http.server
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
BUILD = ROOT / "build"
OUT = ROOT / "output"
PC = ROOT / "vendor/papercraft/skills/papercraft"
CIT = ROOT / "vendor/cit-voice-studio"
REM = ROOT / "vendor/remotion-cuongit-template"
WEB = BUILD / "web"
RWORK = BUILD / "remotion"
FILM = OUT / "film.mp4"
MANIFEST = OUT / "narration.json"
CDN = "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js"
LOCAL = "/vendor/three/three.module.js"

def run(*args, cwd=ROOT, env=None):
    args = [str(a) for a in args]
    print("+", " ".join(args), flush=True)
    subprocess.run(args, cwd=cwd, env=env, check=True)

def npm(*args, cwd=ROOT):
    binary = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not binary:
        raise RuntimeError("Node.js/npm chưa được cài")
    run(binary, *args, cwd=cwd)

def check_sources():
    for item in json.loads((ROOT / "upstream-lock.json").read_text()):
        p = ROOT / item["path"]
        if not (p / ".git").exists():
            raise RuntimeError("Chạy git submodule update --init --recursive")
        rev = subprocess.check_output(["git", "-C", str(p), "rev-parse", "HEAD"], text=True).strip()
        if rev != item["commit"]:
            raise RuntimeError(f"Upstream revision mismatch: {p}: {rev}")

def localize_html(s):
    if CDN not in s:
        raise ValueError("Không tìm thấy import Three.js dự kiến")
    return s.replace(CDN, LOCAL)

def capture_harness(s):
    # Capture is driven by step(), not the real-time animation loop.
    old = "let last = performance.now(), auto = true;"
    if s.count(old) != 1:
        raise ValueError("Unexpected upstream harness")
    return s.replace(old, "let last = performance.now(), auto = !Q.has('capture');")

def prepare():
    check_sources()
    dep = ROOT / ".deps/graphics"
    dep.mkdir(parents=True, exist_ok=True)
    npm("install", "--prefix", dep, "--no-save", "--package-lock=false", "--ignore-scripts", "three@0.187.0")
    # Keep all upstream graphics assets including examples and original harness.
    shutil.copytree(PC / "assets", WEB, dirs_exist_ok=True)
    shutil.copytree(dep / "node_modules/three/build", WEB / "vendor/three", dirs_exist_ok=True)
    shutil.copy2(dep / "node_modules/three/LICENSE", WEB / "vendor/three/LICENSE")
    shutil.copy2(ROOT / "vendor/papercraft/LICENSE", WEB / "LICENSE-PAPERCRAFT.txt")
    film = WEB / "films/MoTrangWeb"
    shutil.copytree(REM / "papercraft/MoTrangWeb", film, dirs_exist_ok=True)
    shutil.copytree(PC / "assets/lib", film / "lib", dirs_exist_ok=True)
    shutil.copy2(PC / "assets/templates/popup-3d/harness.js", film / "harness.js")
    shutil.copy2(REM / "LICENSE", WEB / "LICENSE-REMOTION-TEMPLATE.txt")
    for p in WEB.rglob("*.html"):
        s = p.read_text(encoding="utf-8")
        if CDN in s:
            p.write_text(localize_html(s), encoding="utf-8")
    for p in ["templates/popup-3d/index.html", "films/MoTrangWeb/index.html"]:
        if LOCAL not in (WEB / p).read_text(encoding="utf-8"):
            raise RuntimeError(f"Local Three.js import missing: {p}")
    for p in [WEB / "templates/popup-3d/harness.js", film / "harness.js"]:
        p.write_text(capture_harness(p.read_text(encoding="utf-8")), encoding="utf-8")
    for p in WEB.rglob("*.html"):
        content = p.read_text(encoding="utf-8")
        if LOCAL in content:
            relative = os.path.relpath(WEB / "vendor/three/three.module.js", p.parent).replace(os.sep, "/")
            p.write_text(content.replace(LOCAL, relative if relative.startswith(".") else "./"+relative), encoding="utf-8")
    village = WEB / "worlds/village"
    shutil.copytree(ROOT / "studio/worlds/village", village, dirs_exist_ok=True)
    (village / "harness.js").write_text(capture_harness((PC / "assets/templates/popup-3d/harness.js").read_text(encoding="utf-8")), encoding="utf-8")
    shutil.copytree(ROOT / "studio/editor", WEB / "editor", dirs_exist_ok=True)
    shutil.copytree(ROOT / "studio/maker", WEB / "maker", dirs_exist_ok=True)
    from maker_runtime import write_runtime
    runtime = write_runtime(WEB)
    print(f"Game Maker runtime: {len(runtime['files'])} files, {runtime['bytes']/1048576:.1f} MB")
    shutil.copy2(ROOT / "studio/index.html", WEB / "index.html")
    shutil.copy2(ROOT / "studio/dashboard.mjs", WEB / "dashboard.mjs")
    print("Ready:", WEB)

def serve(port):
    if not (WEB / "index.html").exists():
        raise RuntimeError("Chạy python studio.py prepare trước")
    from local_studio import serve as serve_local
    serve_local(port)

def capture(page, shot, size, extra=(), output_dir=OUT):
    if not (WEB / page.split("?", 1)[0]).exists():
        raise RuntimeError("Chạy prepare trước")
    output_dir = Path(output_dir).resolve()
    output_dir.mkdir(parents=True, exist_ok=True)
    script = BUILD / "capture.py"
    source = (PC / "scripts/capture.py").read_text(encoding="utf-8")
    # The upstream capture server is independent of LocalServer. Windows MIME
    # registry entries may label JS modules as plain text; set types explicitly.
    mime_anchor = "    class Handler(http.server.SimpleHTTPRequestHandler):"
    if source.count(mime_anchor) != 1:
        raise ValueError("Unexpected upstream capture HTTP handler")
    source = source.replace(mime_anchor, mime_anchor + '\n        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".wasm": "application/wasm"}')
    source = source.replace("timeout=300)", "timeout=15000, polling=250)")
    # Surface a scene exception immediately, including a dynamic import failure.
    anchor = "                pg.on('pageerror', lambda e: errors.append(str(e)))"
    if anchor not in source:
        raise ValueError("Unexpected upstream capture error handler")
    source = source.replace(anchor, anchor + "\n                pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)")
    if os.environ.get("LC_SOFTWARE_GL") == "1":
        anchor = "        try: b = p.chromium.launch(channel='chrome', headless=True, args=args)"
        if source.count(anchor) != 1:
            raise ValueError("Unexpected upstream capture launcher")
        source = source.replace(anchor, "        args += ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']\n" + anchor)
    script.write_text(source, encoding="utf-8")
    run(sys.executable, script, WEB, shot,
        "--page", page, "--out", output_dir, "--size", size, *extra)

def validate_script(data):
    duration = data.get("duration")
    if not isinstance(duration, (float,int)) or not math.isfinite(duration) or not 0 < duration <= 600:
        raise ValueError("Invalid duration")
    lines = sorted(data["lines"], key=lambda l: l["at"])
    ids = set()
    for l in lines:
        if not re.fullmatch(r"[A-Za-z0-9_-]{1,40}", l["id"]) or l["id"] in ids:
            raise ValueError("Invalid or duplicate line ID")
        ids.add(l["id"])
        if not isinstance(l["at"], (int,float)) or not math.isfinite(l["at"]) or not 0 <= l["at"] < duration:
            raise ValueError("Invalid narration time")
        if not isinstance(l["show"], str) or not l["show"].strip() or not isinstance(l.get("say", l["show"]), str):
            raise ValueError("Invalid narration text")
    return duration, lines

def voice(args):
    check_sources()
    if not args.allow_model_download:
        os.environ["HF_HUB_OFFLINE"] = "1"
        os.environ["TRANSFORMERS_OFFLINE"] = "1"
    # Use pinned source first, not a remote HTTP endpoint.
    sys.path.insert(0, str(CIT / "src"))
    from vieneu import Vieneu
    import soundfile as sf
    duration, lines = validate_script(json.loads(Path(args.narration).read_text(encoding="utf-8")))
    expected = json.loads((ROOT / "studio/worlds/village/project.json").read_text(encoding="utf-8"))["duration"]
    if duration != expected:
        raise ValueError(f"Village film is fixed at {expected} seconds")
    OUT.mkdir(exist_ok=True)
    MANIFEST.unlink(missing_ok=True)
    audio = OUT / "audio"
    audio.mkdir(exist_ok=True)
    engine = Vieneu(mode="v3turbo", device="cpu", backend="onnx", precision=args.precision)
    result = []
    try:
        for i, l in enumerate(lines):
            path = audio / (l["id"] + ".wav")
            kwargs = {"voice":args.voice} if args.voice else {}
            samples = engine.infer(l.get("say", l["show"]).replace("|", " "), **kwargs)
            engine.save(samples, str(path))
            sec = sf.info(str(path)).duration
            limit = lines[i+1]["at"] - .15 if i+1 < len(lines) else duration - .3
            if l["at"] + sec > limit:
                raise ValueError(f'{l["id"]}: voice ends at {l["at"]+sec:.2f}s, limit {limit:.2f}s. Edit text/timing.')
            result.append(dict(id=l["id"],at=l["at"],show=l["show"],audioPath="audio/"+path.name,durationSec=sec))
    finally:
        engine.close()
    MANIFEST.write_text(json.dumps(dict(duration=duration,film="film.mp4",lines=result),ensure_ascii=False,indent=2),encoding="utf-8")

def compose():
    check_sources()
    if not FILM.is_file() or not MANIFEST.is_file():
        raise RuntimeError("Cần render và voice thành công trước")
    shutil.copytree(REM, RWORK, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".git","node_modules"))
    public = RWORK / "public"
    public.mkdir(exist_ok=True)
    shutil.copy2(FILM, public / "film.mp4")
    shutil.copytree(OUT / "audio", public / "audio", dirs_exist_ok=True)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    (RWORK / "src/lc-narration.json").write_text(json.dumps(manifest,ensure_ascii=False),encoding="utf-8")
    shutil.copy2(ROOT / "studio/remotion-entry.tsx", RWORK / "src/lc-entry.tsx")
    npm("ci", cwd=RWORK)
    npm("exec", "--", "remotion", "render", "src/lc-entry.tsx", "LamChoiFilm", OUT / "lamchoi-film.mp4", cwd=RWORK)

def main():
    p=argparse.ArgumentParser()
    sub=p.add_subparsers(dest="cmd",required=True)
    for name in ["prepare","smoke","still","village-still","render","compose"]:
        sub.add_parser(name)
    serve_p=sub.add_parser("serve")
    serve_p.add_argument("--port",type=int,default=8765)
    v=sub.add_parser("voice")
    v.add_argument("--narration",default=str(ROOT/"studio/worlds/village/project.json"))
    v.add_argument("--voice")
    v.add_argument("--precision",choices=["fp32","int8"],default="fp32")
    v.add_argument("--allow-model-download",action="store_true")
    a=p.parse_args()
    if a.cmd=="prepare": prepare()
    elif a.cmd=="serve": serve(a.port)
    elif a.cmd=="smoke":
        capture("templates/popup-3d/structures.html?res=0.65","structures:overview","960x540")
    elif a.cmd=="still":
        capture("templates/popup-3d/index.html","overview","1600x900")
        capture("films/MoTrangWeb/index.html","film-12s:time=12","1080x1920")
    elif a.cmd=="village-still":
        capture("worlds/village/index.html","village-game:overview","1600x900")
        capture("worlds/village/index.html?film","village-film:time=13","1080x1920")
    elif a.cmd=="render":
        duration = json.loads((ROOT / "studio/worlds/village/project.json").read_text(encoding="utf-8"))["duration"]
        capture("worlds/village/index.html?film",f"film:timeline={duration},30","1080x1920",("--audio","--verify-frames","6"))
    elif a.cmd=="voice": voice(a)
    elif a.cmd=="compose": compose()

if __name__=="__main__":
    main()
