import functools,http.server,threading,json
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
        page.on("console",lambda m:print("BROWSER:",m.text,flush=True) if m.type=="error" else None)
        page.goto(f"http://127.0.0.1:{server.server_port}/editor/")
        page.wait_for_function("document.querySelector('#title').value.length>0")
        page.locator("#file").set_input_files(str(ROOT/"studio/editor/style-showcase.json"))
        page.wait_for_function("document.querySelector('#visual-style').value==='cozy'")
        page.locator("#film").click()
        for style in ("cozy","cinematic"):
            page.locator("#visual-style").select_option(style)
            page.locator("#preview").click()
            page.wait_for_function("(s)=>{const w=document.querySelector('#view').contentWindow;return w.__papercraft?.ready&&w.__lamchoi?.style.id===s}",arg=style,timeout=180000)
            state=page.evaluate("""()=>{const w=document.querySelector('#view').contentWindow;w.__papercraft.restart();w.__papercraft.step(8.01);return {style:w.__lamchoi.style,environment:w.__lamchoi.environment,interaction:w.__lamchoi.interactions,animation:w.__lamchoi.animation}}""")
            assert state["environment"]["theme"]=="reading" and state["environment"]["meshCount"]>100,state
            assert all((m["solidMeshes"]>20 if style=="cinematic" else m["solidMeshes"]==0) for m in state["style"]["models"]),state
            assert state["interaction"]["items"]["gift"]["owner"]["actor"]=="ba",state
            assert state["animation"]["an"]["emotion"]["smile"]>.5,state
            page.locator("#view").screenshot(path=str(out/("style-"+style+".png")))
            print(json.dumps({"style":style,"environment":state["environment"],"models":state["style"]["models"]},ensure_ascii=False))
        page.locator("#save").click();page.reload()
        page.wait_for_function("document.querySelector('#visual-style').value==='cinematic'")
        assert not errors,errors
        b.close()
finally:
    server.shutdown();server.server_close()
