"""Loopback-only job controller for the existing, tested film and voice CLIs."""
from collections import deque
import functools
import http.server
import json
import mimetypes
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import threading
from urllib.parse import urlsplit
import uuid

ROOT=Path(__file__).resolve().parent
WEB=ROOT/"build/web"
JOBS=ROOT/"output/studio-jobs"
LIMIT=100_000
STAGES={"voice":"Tạo giọng nói","scene":"Render đồ họa","compose":"Ghép phim và phụ đề","verify":"Kiểm tra video"}
FILES={"film":{"lamchoi-film.mp4","subtitles.srt","verification.json","project.json"},"voice":{"sample.wav","report.json"}}

class JobController:
    def __init__(self,root=JOBS):
        self.root=Path(root)
        self.lock=threading.Lock()
        self.jobs={}
        self.active=None
    def begin(self,kind,body):
        if not isinstance(body,dict) or kind not in FILES:
            raise ValueError("Yêu cầu không hợp lệ")
        download=body.get("allowModelDownload",False)
        precision=body.get("precision","int8")
        if type(download) is not bool or precision not in ("int8","fp32"):
            raise ValueError("Thiết lập mô hình không hợp lệ")
        if kind=="film":
            project=body.get("project")
            quality=body.get("quality","review")
            if not isinstance(project,dict) or quality not in ("review","full"):
                raise ValueError("Dự án hoặc chất lượng không hợp lệ")
            payload=project
        else:
            from voice_engine import catalog,validate_samples
            payload={"lines":[{"id":"sample","voice":body.get("voice"),"say":body.get("say")}]}
            validate_samples(payload,{v["id"] for v in catalog()})
        with self.lock:
            if self.active:
                raise RuntimeError("Đang có một tác vụ. Chỉ chạy một tác vụ mỗi lần.")
            jid=uuid.uuid4().hex
            path=self.root/jid
            path.mkdir(parents=True)
            source=path/"input.json"
            source.write_text(json.dumps(payload,ensure_ascii=False),encoding="utf-8")
            dest=path/"result"
            if kind=="film":
                pipeline="multiscene_pipeline.py" if payload.get("format")=="lamchoi-multiscene-v1" else "film_pipeline.py"
                cmd=[sys.executable,str(ROOT/pipeline),"--project",str(source),"--output-dir",str(dest),"--quality",quality,"--precision",precision]
            else:
                cmd=[sys.executable,str(ROOT/"voice_engine.py"),"render","--project",str(source),"--output",str(dest),"--precision",precision]
            if download:cmd.append("--allow-model-download")
            job={"id":jid,"kind":kind,"state":"running","stage":"voice","logs":deque(maxlen=80),"result":dest}
            self.jobs[jid]=job
            self.active=jid
            # Limit in-memory history; files remain on disk.
            while len(self.jobs)>20:self.jobs.pop(next(iter(self.jobs)))
            try:
                threading.Thread(target=self._run,args=(job,cmd,path),daemon=True).start()
            except Exception:
                self.active=None
                job["state"]="failed"
                raise
            return self.view(jid,locked=True)
    def _run(self,job,cmd,path):
        ok=False
        try:
            env=os.environ.copy()
            env.update(PYTHONUTF8="1",PYTHONUNBUFFERED="1")
            with (path/"job.log").open("w",encoding="utf-8") as log:
                with subprocess.Popen(cmd,cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding="utf-8",errors="replace",bufsize=1) as proc:
                    for line in proc.stdout:
                        log.write(line);log.flush()
                        line=line.strip()
                        with self.lock:
                            if line.startswith("LC_SCENE:"):
                                job["scene"]=line[9:]
                            if line.startswith("LC_STAGE:") and line[9:] in STAGES:
                                job["stage"]=line[9:]
                            if line:job["logs"].append(line[-1200:])
                    code=proc.wait()
                expected=FILES[job["kind"]]
                ok=code==0 and all((job["result"]/name).is_file() for name in expected)
                if not ok:
                    with self.lock:job["logs"].append(f"Tiến trình kết thúc với mã {code}; kiểm tra các dòng lỗi trên.")
        except Exception as e:
            with self.lock:job["logs"].append(str(e))
        finally:
            with self.lock:
                job["state"]="success" if ok else "failed"
                self.active=None
    def view(self,jid,locked=False):
        if not locked:
            with self.lock:return self.view(jid,locked=True)
        j=self.jobs.get(jid)
        if j is None:return None
        return {"id":jid,"kind":j["kind"],"state":j["state"],"stage":j["stage"],"scene":j.get("scene"),"logs":list(j["logs"]),
                "files":sorted(FILES[j["kind"]]) if j["state"]=="success" else []}
    def current(self):
        with self.lock:
            return self.view(self.active,locked=True) if self.active else None
    def file(self,jid,name):
        with self.lock:
            j=self.jobs.get(jid)
            if not j or j["state"]!="success" or name not in FILES[j["kind"]]:return None
            p=j["result"]/name
            return p if p.is_file() else None

class LocalServer(http.server.ThreadingHTTPServer):
    daemon_threads=True
    def __init__(self,address,controller=None,web=WEB):
        self.controller=controller or JobController()
        self.token=secrets.token_urlsafe(32)
        super().__init__(address,functools.partial(Handler,directory=str(web)))

class Handler(http.server.SimpleHTTPRequestHandler):
    # Windows registry can map .mjs to application/octet-stream. ES modules require JavaScript MIME.
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,".mjs":"text/javascript",".js":"text/javascript",".json":"application/json",".wasm":"application/wasm"}
    def valid_host(self):
        return self.headers.get("Host","") in {f"127.0.0.1:{self.server.server_port}",f"localhost:{self.server.server_port}"}
    def authorized(self):
        return self.valid_host() and self.headers.get("Origin","")==f"http://{self.headers.get('Host')}" and secrets.compare_digest(self.headers.get("X-LC-Token",""),self.server.token)
    def send_json(self,status,value):
        data=json.dumps(value,ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if not self.valid_host():return self.send_error(403)
        path=urlsplit(self.path).path
        if path=="/studio-local/status":
            return self.send_json(200,{"service":"lamchoi-local-v1","token":self.server.token,"active":self.server.controller.current()})
        m=re.fullmatch(r"/studio-local/jobs/([a-f0-9]{32})(?:/([a-zA-Z0-9_.-]+))?",path)
        if m:
            jid,name=m.groups()
            if name:
                p=self.server.controller.file(jid,name)
                if not p:return self.send_error(404)
                return self.send_asset(p)
            j=self.server.controller.view(jid)
            return self.send_json(200,j) if j else self.send_json(404,{"error":"Không tìm thấy tác vụ"})
        if path.startswith("/studio-local/"):return self.send_error(404)
        return super().do_GET()
    def do_HEAD(self):
        if not self.valid_host():return self.send_error(403)
        if urlsplit(self.path).path.startswith("/studio-local/"):return self.send_error(405)
        return super().do_HEAD()
    def do_POST(self):
        if not self.authorized():return self.send_json(403,{"error":"Chỉ chấp nhận yêu cầu từ Studio cục bộ"})
        m=re.fullmatch(r"/studio-local/(film|voice)",urlsplit(self.path).path)
        if not m:return self.send_json(404,{"error":"Không tìm thấy"})
        try:
            if self.headers.get("Transfer-Encoding"):raise ValueError("Không hỗ trợ transfer encoding")
            if self.headers.get_content_type()!="application/json":raise ValueError("Yêu cầu JSON")
            length=int(self.headers.get("Content-Length","0"))
            if not 1<=length<=LIMIT:raise ValueError("Dữ liệu quá lớn hoặc trống")
            self.connection.settimeout(10)
            data=json.loads(self.rfile.read(length))
            job=self.server.controller.begin(m[1],data)
            return self.send_json(202,job)
        except RuntimeError as e:return self.send_json(409,{"error":str(e)})
        except (ValueError,TypeError,UnicodeError) as e:return self.send_json(400,{"error":str(e)})
        except Exception as e:return self.send_json(500,{"error":str(e)})
    def send_asset(self,p):
        size=p.stat().st_size
        start,end=0,size-1
        header=self.headers.get("Range")
        if header:
            m=re.fullmatch(r"bytes=(\d*)-(\d*)",header)
            if not m or not any(m.groups()):
                self.send_response(416);self.send_header("Content-Range",f"bytes */{size}");self.end_headers();return
            a,b=m.groups()
            if a:start=int(a);end=min(int(b),end) if b else end
            else:start=max(0,size-int(b))
            if start>end or start>=size:
                self.send_response(416);self.send_header("Content-Range",f"bytes */{size}");self.end_headers();return
        self.send_response(206 if header else 200)
        self.send_header("Content-Type",mimetypes.guess_type(p.name)[0] or "application/octet-stream")
        self.send_header("Accept-Ranges","bytes")
        self.send_header("Content-Length",str(end-start+1))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        if header:self.send_header("Content-Range",f"bytes {start}-{end}/{size}")
        self.end_headers()
        with p.open("rb") as src:
            src.seek(start);left=end-start+1
            try:
                while left:
                    chunk=src.read(min(left,65536))
                    if not chunk:break
                    self.wfile.write(chunk);left-=len(chunk)
            except (BrokenPipeError,ConnectionResetError):pass

def serve(port=8765):
    with LocalServer(("127.0.0.1",port)) as server:
        print(f"http://127.0.0.1:{server.server_port}/editor/",flush=True)
        print("Keep this terminal open during rendering.",flush=True)
        server.serve_forever()
