import functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
out=ROOT/"output";out.mkdir(exist_ok=True)
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT/"build/web"))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=b.new_page(viewport={"width":1440,"height":950})
        errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/editor/")
        page.wait_for_function("document.querySelector('#title').value.length>0")
        page.locator("#file").set_input_files(str(ROOT/"studio/editor/rig-showcase.json"))
        page.wait_for_function("document.querySelectorAll('#palette select')[2]?.value==='rigged'")
        page.locator("#film").click();page.locator("#preview").click()
        page.wait_for_function("document.querySelector('#view').contentWindow.__papercraft?.ready && document.querySelector('#view').contentWindow.__lamchoi?.cinema.motion==='rigged'",timeout=180000)
        def state(t):
            return page.evaluate("""t=>{const w=document.querySelector('#view').contentWindow;w.__papercraft.restart();w.__papercraft.step(t);return w.__lamchoi.animation}""",t)
        a=state(4);assert a["an"]["rig"]["joints"][0]["elbow"]<-.6,a
        assert all(j["grip"] for j in a["an"]["rig"]["joints"]),a
        page.locator("#view").screenshot(path=str(out/"rig-wave.png"))
        run=state(7.5);assert max(j["knee"] for j in run["an"]["rig"]["joints"])>.3,run
        page.locator("#view").screenshot(path=str(out/"rig-run.png"))
        sit=state(15);assert all(j["knee"]>1.3 for j in sit["an"]["rig"]["joints"]),sit
        page.locator("#view").screenshot(path=str(out/"rig-sit.png"))
        again=state(4);assert again["an"]["rig"]==a["an"]["rig"],(again,a)
        assert not errors,errors
        b.close()
finally:
    server.shutdown();server.server_close()
