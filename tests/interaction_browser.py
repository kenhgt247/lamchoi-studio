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
        page.goto(f"http://127.0.0.1:{server.server_port}/editor/")
        page.wait_for_function("document.querySelector('#title').value.length>0")
        page.locator("#file").set_input_files(str(ROOT/"studio/editor/interaction-showcase.json"))
        page.wait_for_function("document.querySelector('#title').value==='Cuốn sách tặng bà'")
        page.locator("#edit-interactions").click()
        assert page.locator("#interaction-enabled").is_checked()
        page.locator("#interaction-apply").click()
        page.locator("#film").click();page.locator("#preview").click()
        page.wait_for_function("document.querySelector('#view').contentWindow.__papercraft?.ready && document.querySelector('#view').contentWindow.__lamchoi?.interactions",timeout=180000)
        def state(t):
            return page.evaluate("""t=>{const w=document.querySelector('#view').contentWindow;w.__papercraft.restart();w.__papercraft.step(t);return w.__lamchoi.interactions}""",t)
        a=state(4.01);assert a["items"]["gift"]["owner"]["actor"]=="an",a
        assert a["reaches"]["an:right"]<.15,a
        page.locator("#view").screenshot(path=str(out/"interaction-pick.png"))
        g=state(8.01);assert g["items"]["gift"]["owner"]["actor"]=="ba",g
        assert max(g["reaches"].values())<.15,g
        page.locator("#view").screenshot(path=str(out/"interaction-give.png"))
        d=state(12.01);assert d["items"]["gift"]["owner"] is None,d
        assert d["reaches"]["ba:left"]<.15,d
        s=state(16);q=s["seats"]["ba"];assert q["weight"]>.99 and abs(q["x"]-q["seatX"])<.01 and abs(q["z"]-q["seatZ"])<.01,s
        page.locator("#view").screenshot(path=str(out/"interaction-sit.png"))
        again=state(8.01);assert again["items"]["gift"]["owner"]==g["items"]["gift"]["owner"],again
        assert not errors,errors
        b.close()
finally:
    server.shutdown();server.server_close()
