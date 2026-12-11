"""Inspect animated character mesh state using the generated real audio envelope."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
run=next(p for p in sorted((ROOT/"output").glob("film-*")) if (p/"speech-animation.json").is_file() and (p/"verification.json").is_file())
project=json.loads((run/"project.json").read_text(encoding="utf-8"))
speech=json.loads((run/"speech-animation.json").read_text(encoding="utf-8"))
snapshot=ROOT/"build/web/worlds/village/render-project.json"
with snapshot.open("x",encoding="utf-8") as out:json.dump({**project,"speech":speech},out,ensure_ascii=False)
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT/"build/web"))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=b.new_page(viewport={"width":540,"height":960})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/worlds/village/index.html?film&export&capture")
        page.wait_for_function("window.__lamchoi?.speechSource==='wav' && window.__papercraft?.ready",timeout=180000)
        for track in speech[:2]:
            candidates=range(6,len(track["mouth"])-6)
            i=max(candidates,key=lambda k:track["mouth"][k])
            t=track["at"]+i/30
            state=page.evaluate("(t)=>{let h=window.__papercraft;h.restart();h.step(t);return window.__lamchoi.animation}",t)
            assert state[track["speaker"]]["active"],state
            assert state[track["speaker"]]["mouthHeight"]>.02,state
            assert all(not v["active"] and v["mouthHeight"]==.015 for k,v in state.items() if k!=track["speaker"]),state
            page.screenshot(path=str(run/("speech-"+track["speaker"]+".png")))
        assert not errors,errors
        b.close()
finally:
    snapshot.unlink(missing_ok=True)
    server.shutdown();server.server_close()
