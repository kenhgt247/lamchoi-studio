"""Render each new environment in the real editor and verify actual mesh counts."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
movie=json.loads((ROOT/"studio/editor/world-showcase.json").read_text(encoding="utf-8"))
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT/"build/web"))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=b.new_page(viewport={"width":1440,"height":950})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/editor/")
        page.wait_for_function("document.querySelector('#title').value.length>0")
        page.locator("#world-theme").select_option("city")
        assert page.locator("#world-description").inner_text().startswith("Nhà nhiều tầng")
        assert page.locator("#objects [data-kind=pond]").count()==0
        page.locator("#world-theme").select_option("forest")
        assert page.locator("#objects [data-kind=pond]").count()==1
        page.locator("#film").click()
        for s in movie["scenes"]:
            theme=s["project"]["world"]["theme"]
            page.locator("#file").set_input_files({"name":"world.json","mimeType":"application/json","buffer":json.dumps(s["project"],ensure_ascii=False).encode("utf-8")})
            page.wait_for_function("(theme)=>document.querySelector('#world-theme').value===theme",arg=theme)
            page.locator("#preview").click()
            page.wait_for_function("(theme)=>{let w=document.querySelector('#view').contentWindow;return w.__papercraft?.ready && w.__lamchoi?.environment.theme===theme}",arg=theme,timeout=180000)
            state=page.evaluate("document.querySelector('#view').contentWindow.__lamchoi.environment")
            assert state["objects"]>=3 and state["meshCount"]>=3,state
            page.evaluate("()=>{let h=document.querySelector('#view').contentWindow.__papercraft;h.restart();h.step(4)}")
            page.locator("#view").screenshot(path=str(ROOT/"output"/("world-"+theme+".png")))
        page.locator("#save").click()
        page.reload()
        page.wait_for_function("document.querySelector('#world-theme').value==='forest'")
        assert not errors,errors
        b.close()
finally:
    server.shutdown();server.server_close()
