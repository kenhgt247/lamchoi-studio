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
        page=b.new_page(viewport={"width":1440,"height":950})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        url=f"http://127.0.0.1:{server.server_port}/editor/"
        page.goto(url+"script.html")
        page.wait_for_function("document.querySelector('#script-source').value.startsWith('PHIM')")
        page.locator("#compile").click()
        assert "40s" in page.locator("#summary").inner_text()
        page.wait_for_function("document.querySelector('#script-preview').contentWindow.__papercraft?.ready",timeout=180000)
        page.screenshot(path=str(ROOT/"output/script-studio.png"))
        page.locator("#open-editor").click()
        page.wait_for_function("document.querySelector('#movie-title')?.value==='Chuyến đi nhỏ'")
        page.goto(url+"script.html")
        page.locator("#game-template").click()
        page.wait_for_function("document.querySelector('#script-source').value.startsWith('GAME')")
        page.locator("#compile").click()
        assert "110 điểm" in page.locator("#summary").inner_text()
        page.wait_for_function("document.querySelector('#script-preview').contentWindow.__lamchoi?.quest",timeout=180000)
        page.locator("#open-editor").click()
        page.wait_for_function("document.querySelector('#title')?.value==='Tìm quà trong rừng'")
        page.locator("#edit-game").click()
        assert page.locator(".quest-item").count()==3
        assert not errors,errors
        b.close()
finally:
    server.shutdown();server.server_close()
