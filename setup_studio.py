"""First-run setup and diagnostics. Run from Python 3.12 with internet access.
No admin privileges, no system package installation; prerequisites are explicit.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import venv

ROOT=Path(__file__).resolve().parent
VENV=ROOT/".venv"
MARK=ROOT/"build/install-state.json"
PY=VENV/("Scripts/python.exe" if os.name=="nt" else "bin/python")
REQUIRED=("git","node","ffmpeg","ffprobe")

def run(*args,env=None):
    print("+"," ".join(map(str,args)),flush=True)
    subprocess.run(list(map(str,args)),cwd=ROOT,env=env,check=True)

def prereqs():
    if sys.version_info[:2]!=(3,12):
        raise RuntimeError("Cần Python 3.12 (64-bit). Trên Windows chạy py -3.12.")
    missing=[s for s in REQUIRED if not shutil.which(s)]
    if not shutil.which("npm.cmd" if os.name=="nt" else "npm"):
        missing.append("npm")
    if missing:
        raise RuntimeError("Thiếu công cụ trong PATH: "+", ".join(missing))
    node=subprocess.check_output(["node","--version"],text=True).strip()
    if int(node.lstrip("v").split(".")[0])<20:
        raise RuntimeError("Cần Node.js 20 trở lên (khuyên dùng 22 LTS).")
    return {"python":sys.version.split()[0],"node":node}

def source_fingerprint():
    h=hashlib.sha256()
    for name in ("upstream-lock.json","requirements-render.txt","setup_studio.py","dependency_cache.py","studio.py"):
        h.update((ROOT/name).read_bytes())
    # Rebuild web after a code update, without requiring a git command at startup.
    for path in sorted((ROOT/"studio").rglob("*")):
        if path.is_file():
            h.update(path.relative_to(ROOT).as_posix().encode())
            h.update(path.read_bytes())
    return h.hexdigest()

def installed():
    try:
        state=json.loads(MARK.read_text(encoding="utf-8"))
        return state.get("fingerprint")==source_fingerprint() and PY.is_file() and (ROOT/"build/web/index.html").is_file() and (ROOT/"build/remotion-film/.lc-deps.json").is_file()
    except (OSError,ValueError,TypeError):
        return False

def setup(warm_voice=False):
    versions=prereqs()
    MARK.unlink(missing_ok=True)
    run("git","submodule","update","--init","--recursive")
    if not PY.is_file():
        venv.EnvBuilder(with_pip=True).create(VENV)
    env=os.environ.copy()
    env["PYTHONUTF8"]="1"
    env["HF_HOME"]=str(ROOT/".model-cache")
    run(PY,"-m","pip","install","-r","requirements-render.txt","./vendor/cit-voice-studio",env=env)
    run(PY,"-m","playwright","install","chromium",env=env)
    run(PY,"studio.py","prepare",env=env)
    run(PY,"setup_studio.py","--prepare-remotion",env=env)
    if warm_voice:
        run(PY,"voice_engine.py","render","--allow-model-download","--output","output/model-warmup",env=env)
    MARK.parent.mkdir(parents=True,exist_ok=True)
    MARK.write_text(json.dumps({"fingerprint":source_fingerprint(),"versions":versions,"voice_warmed":warm_voice},indent=2),encoding="utf-8")
    print("Setup completed. Start with START-STUDIO.cmd.",flush=True)

def prepare_remotion():
    import studio
    from dependency_cache import ensure_remotion
    work=studio.BUILD/"remotion-film"
    shutil.copytree(studio.REM,work,dirs_exist_ok=True,ignore=shutil.ignore_patterns(".git","node_modules"))
    ensure_remotion(work)
    # Remotion's local headless browser may require a first-use download.
    studio.npm("exec","--","remotion","browser","ensure",cwd=work)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--warm-voice",action="store_true")
    p.add_argument("--check",action="store_true")
    p.add_argument("--prepare-remotion",action="store_true")
    a=p.parse_args()
    try:
        if a.prepare_remotion:prepare_remotion()
        elif a.check:
            if not installed():
                print("Setup missing or source changed. Run SETUP-STUDIO.cmd.",file=sys.stderr)
                return 1
            print("Studio setup ready.")
        else:setup(a.warm_voice)
        return 0
    except (OSError,RuntimeError,subprocess.CalledProcessError) as e:
        print("Setup error:",e,file=sys.stderr)
        return 1
if __name__=="__main__":sys.exit(main())
