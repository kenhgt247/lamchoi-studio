import functools,http.server,threading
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
        page.locator("#file").set_input_files(str(ROOT/"studio/editor/director-showcase.json"))
        page.wait_for_function("document.querySelector('#title').value==='Món quà nhỏ — Director Studio'")
        page.locator("#edit-director").click()
        assert page.locator("#director-enabled").is_checked()
        assert page.locator(".director-row").count()>=4
        page.locator("#director-apply").click()
        page.locator("#film").click();page.locator("#preview").click()
        page.wait_for_function("document.querySelector('#view').contentWindow.__papercraft?.ready && document.querySelector('#view').contentWindow.__lamchoi?.director.plan.length>0",timeout=180000)
        plan=page.evaluate("document.querySelector('#view').contentWindow.__lamchoi.director.plan")
        for i,s in enumerate(plan):
            t=s["at"]+.1
            state=page.evaluate("""t=>{const w=document.querySelector('#view').contentWindow;w.__papercraft.restart();w.__papercraft.step(t);return w.__lamchoi.director}""",t)
            assert state["shot"]["kind"]==s["kind"],state
            if s["kind"] in ("wide","pair","detail"):
                page.locator("#view").screenshot(path=str(out/("director-"+str(i)+"-"+s["kind"]+".png")))
        page.locator("#edit-director").click();page.locator("#director-enabled").uncheck();page.locator("#director-apply").click();page.locator("#preview").click()
        page.wait_for_function("document.querySelector('#view').contentWindow.__papercraft?.ready && document.querySelector('#view').contentWindow.__lamchoi?.project.director===null",timeout=180000)
        assert page.evaluate("document.querySelector('#view').contentWindow.__lamchoi.director.plan.length")==0
        assert not errors,errors
        b.close()
finally:
    server.shutdown();server.server_close()
