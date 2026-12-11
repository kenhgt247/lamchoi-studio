"""Open Studio dashboard in the default browser; serve loopback only."""
import argparse
import os
from pathlib import Path
import sys
import webbrowser
from setup_studio import installed,ROOT

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--port",type=int,default=8765)
    p.add_argument("--no-browser",action="store_true")
    a=p.parse_args()
    if not installed():
        print("Run SETUP-STUDIO.cmd first.",file=sys.stderr)
        return 1
    os.environ.setdefault("HF_HOME",str(ROOT/".model-cache"))
    os.environ.setdefault("LC_OFFLINE_DEPS","1")
    from local_studio import LocalServer
    try:
        with LocalServer(("127.0.0.1",a.port)) as server:
            url=f"http://127.0.0.1:{server.server_port}/"
            print("Lam Choi Studio:",url,flush=True)
            print("Keep this terminal open. Ctrl+C stops the local server.",flush=True)
            if not a.no_browser:
                try:webbrowser.open(url)
                except Exception:print("Open the URL manually.")
            try:server.serve_forever()
            except KeyboardInterrupt:pass
        return 0
    except OSError as e:
        print("Cannot start local server:",e,file=sys.stderr)
        return 1
if __name__=="__main__":sys.exit(main())
