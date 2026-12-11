"""Test actual paper meshes in the browser, including persisted editor changes."""
import functools
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT/"build/web"))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=b.new_page(viewport={"width":1500,"height":950})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/editor/")
        page.wait_for_function("document.querySelector('#title').value.length>0")
        for i,key in enumerate(("bench","fence","lantern","well","banana","flower","cart","stall")):
            page.locator("#asset-type").select_option(key)
            page.locator("[data-add=props]").click()
            inputs=page.locator("#properties input[type=number]")
            inputs.nth(0).fill(str(-16+i*4))
            inputs.nth(0).press("Tab")
            inputs.nth(1).fill("12")
            inputs.nth(1).press("Tab")
        page.locator("#objects [data-kind=characters]").nth(0).click()
        page.locator("#properties select").first.select_option("student")
        page.locator("#objects [data-kind=characters]").nth(1).click()
        page.locator("#properties select").first.select_option("elder")
        page.locator("#save").click()
        page.reload()
        page.wait_for_function("document.querySelectorAll('#objects [data-kind=props]').length===8")
        page.locator("#film").click()
        page.locator("#preview").click()
        page.wait_for_function("document.querySelector('#view').contentWindow.__papercraft?.ready && document.querySelector('#view').contentWindow.__lamchoi?.assets",timeout=180000)
        a=page.evaluate("document.querySelector('#view').contentWindow.__lamchoi.assets")
        assert len(a["props"])==8 and all(x["meshCount"]>0 for x in a["props"]),a
        assert [x["model"] for x in a["models"]]==["student","elder"],a
        assert not errors,errors
        page.screenshot(path=str(ROOT/"output/assets-editor.png"))
        page.locator("#view").screenshot(path=str(ROOT/"output/assets-world.png"))
        b.close()
finally:
    server.shutdown();server.server_close()
