import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from local_studio import LocalServer
ROOT=Path(__file__).resolve().parents[1]
server=LocalServer(("127.0.0.1",0))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=b.new_page(viewport={"width":1440,"height":950})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("console",lambda m:print("BROWSER:",m.text,flush=True) if m.type=="error" else None)
        url=f"http://127.0.0.1:{server.server_port}/"
        page.goto(url)
        response=page.request.get(url+"dashboard.mjs")
        assert "javascript" in response.headers.get("content-type",""),response.headers
        page.wait_for_function("document.querySelector('#service').dataset.ready==='true'")
        (ROOT/"output").mkdir(exist_ok=True)
        page.screenshot(path=str(ROOT/"output/dashboard.png"))
        page.locator('[data-project="game-showcase.json"]').click()
        page.wait_for_function("document.querySelector('#title')?.value==='Ba món quà cho bà'")
        page.locator("#edit-game").click()
        assert page.locator(".quest-item").count()==3
        page.goto(url)
        page.locator('[data-project="world-showcase.json"]').click()
        page.wait_for_function("document.querySelector('#movie-title')?.value==='Ba thế giới của An'")
        page.goto(url)
        page.locator('[data-project="action-showcase.json"]').click()
        page.wait_for_function("document.querySelector('#title')?.value==='Một ngày năng động — Action Studio'")
        assert page.locator(".action-clip").count()==10
        assert not errors,errors
        b.close()
finally:
    server.shutdown();server.server_close()
