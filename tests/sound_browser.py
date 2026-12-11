import functools,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT/"build/web"))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True)
        page=b.new_page(viewport={"width":1440,"height":950})
        errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/editor/")
        page.wait_for_function("document.querySelector('#title').value.length>0")
        page.locator("#file").set_input_files(str(ROOT/"studio/editor/sound-showcase.json"))
        page.wait_for_function("document.querySelector('#title').value==='Âm thanh của khu vườn'")
        page.locator("#edit-sound").click()
        assert page.locator("#sound-enabled").is_checked()
        assert page.locator("#sound-voices .sound-row").count()==4
        assert page.locator("#sound-effects .sound-row").count()==3
        page.locator("#sound-voices .sound-row").first.locator("input").first.fill("1.15")
        page.locator("#sound-voices .sound-row").first.locator("input").first.press("Tab")
        page.locator("#sound-apply").click()
        page.locator("#save").click();page.reload()
        page.wait_for_function("document.querySelector('#title').value==='Âm thanh của khu vườn'")
        page.locator("#edit-sound").click()
        assert page.locator("#sound-voices .sound-row").first.locator("input").first.input_value()=="1.15"
        assert not errors,errors
        b.close()
finally:
    server.shutdown();server.server_close()
