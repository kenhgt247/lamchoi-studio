"""Compare real classic and cinematic renderer with identical authored assets."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
out=ROOT/"output"
out.mkdir(exist_ok=True)
project=json.loads((ROOT/"studio/editor/cinema-showcase.json").read_text(encoding="utf-8"))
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
        page.locator("#asset-search").fill("Xe đạp")
        assert page.locator("#asset-type option").count()==1
        page.locator("#asset-search").fill("")
        assert page.locator("#asset-type option").count()==20
        page.locator("#film").click()
        for name,cinema in (("classic",{"lighting":"classic","lens":"standard","motion":"classic"}),("golden",project["cinema"])):
            current={**project,"cinema":cinema}
            page.locator("#file").set_input_files({"name":"cinema.json","mimeType":"application/json","buffer":json.dumps(current,ensure_ascii=False).encode()})
            page.wait_for_function("(v)=>document.querySelector('#palette select').value===v",arg=cinema["lighting"])
            page.locator("#preview").click()
            page.wait_for_function("(v)=>{const w=document.querySelector('#view').contentWindow;return w.__papercraft?.ready && w.__lamchoi?.cinema.lighting===v}",arg=cinema["lighting"],timeout=180000)
            state=page.evaluate("""()=>{const w=document.querySelector('#view').contentWindow;w.__papercraft.restart();w.__papercraft.step(8.8);return {assets:w.__lamchoi.assets,animation:w.__lamchoi.animation,cinema:w.__lamchoi.cinema}}""")
            assert len(state["assets"]["props"])==12 and all(a["meshCount"]>0 for a in state["assets"]["props"]),state
            if name=="golden":
                e=state["animation"]["ba"]["expression"]
                assert e["headParts"]>=7 and abs(e["headPitch"])<.2,e
                # Papercraft transforms the reference lens for the output aspect.
                import math
                c=state["cinema"]
                a=c["aspect"]
                ty=math.tan(math.radians(32/2))
                if a<1:ty/=a*c["frameMagnification"]
                expected=math.degrees(2*math.atan(ty))
                assert abs(c["fov"]-expected)<.1 and abs(c["frameFov"]-expected)<.1,state
            page.locator("#view").screenshot(path=str(out/("cinema-"+name+".png")))
        assert not errors,errors
        b.close()
finally:
    server.shutdown();server.server_close()
