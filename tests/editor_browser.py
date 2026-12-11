"""Exercise actual editor UI and edited Papercraft preview in Chromium."""
import functools
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
out=root/"output"
out.mkdir(exist_ok=True)
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root/"build/web"))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=b.new_page(viewport={"width":1440,"height":950})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/editor/")
        page.locator("#title").wait_for()
        page.wait_for_function("document.querySelector('#title').value.length > 0")
        page.locator("#title").fill("Làng thử nghiệm")
        page.locator("#title").press("Tab")
        page.locator('[data-add="houses"]').click()
        page.locator("#properties input").first.fill("11")
        page.locator("#properties input").first.press("Tab")
        page.locator("#save").click()
        page.reload()
        page.wait_for_function("document.querySelector('#title').value === 'Làng thử nghiệm'")
        assert page.locator('#objects [data-kind="houses"]').count()==4
        page.locator("#film").click()
        page.locator("#preview").click()
        page.wait_for_function("document.querySelector('#view').contentWindow.__papercraft?.ready === true",timeout=180000,polling=1000)
        frame=page.frame_locator("#view")
        actual=page.locator("#view").evaluate("(f)=>f.contentWindow.__lamchoi.project")
        assert actual["title"]=="Làng thử nghiệm"
        assert len(actual["world"]["houses"])==4
        assert actual["world"]["houses"][-1]["x"]==11
        page.wait_for_function("document.querySelector('#view-status').textContent.includes('sẵn sàng')",timeout=10000)
        page.locator("#seek").click()
        assert page.locator("#view-status").inner_text().startswith("Khung hình")
        assert not errors, errors
        page.screenshot(path=str(out/"editor-preview.png"))
        b.close()
finally:
    server.shutdown()
