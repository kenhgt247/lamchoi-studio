"""Inspect actual mesh poses through deterministic capture and editor playback."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT/"build/web"))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=browser.new_page(viewport={"width":1440,"height":950})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/editor/")
        page.wait_for_function("document.querySelector('#title').value.length>0")
        page.locator("#file").set_input_files(str(ROOT/"studio/editor/action-showcase.json"))
        page.wait_for_function("document.querySelectorAll('.action-clip').length===10")
        page.locator("#objects [data-kind=characters]").nth(0).click()
        page.locator("#time").evaluate("(e)=>{e.value='18';e.dispatchEvent(new Event('input'))}")
        page.locator("#add-action").click()
        assert page.locator(".action-clip").count()==11
        page.locator("#delete").click()
        assert page.locator(".action-clip").count()==10
        page.locator("#save").click()
        page.reload()
        page.wait_for_function("document.querySelectorAll('.action-clip').length===10")
        page.locator("#film").click()
        page.locator("#preview").click()
        page.wait_for_function("document.querySelector('#view').contentWindow.__papercraft?.ready",timeout=180000)
        def state(t):
            return page.evaluate("""(t)=>{const w=document.querySelector('#view').contentWindow;w.__papercraft.restart();w.__papercraft.step(t);return w.__lamchoi.actions}""",t)
        assert abs(state(1.5)["an"]["z"]-1.5)<.03
        assert state(4)["an"]["leftArmZ"]<-.9
        assert state(5)["ba"]["bodyPitch"]>.4
        s=state(7.5);assert s["an"]["type"]=="run" and s["an"]["gait"]>1 and s["farmer"]["type"]=="work",s
        assert state(10.7)["an"]["bodyY"]>.7
        s=state(15);assert s["an"]["bodyY"]<-.6 and s["an"]["leftLegX"]<-1
        s=state(19.5);assert s["an"]["bodyY"]==0 and abs(s["an"]["z"]+5)<.03
        assert not errors,errors
        state(4)
        page.screenshot(path=str(ROOT/"output/action-editor.png"))
        browser.close()
finally:
    server.shutdown();server.server_close()
