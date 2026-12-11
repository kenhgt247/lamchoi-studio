"""Real browser export using the exact tested local pipeline; no mock media."""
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
        page.goto(f"http://127.0.0.1:{server.server_port}/editor/")
        page.wait_for_function("document.querySelector('#title').value.length>0")
        page.locator("#title").fill("Đường về làng - Film Studio UI")
        page.locator("#title").press("Tab")
        page.locator("#tracks .track").nth(2).locator("button").first.click()
        page.locator("#film-export").click()
        page.locator("#voice-preview").click(timeout=15000)
        page.wait_for_function("!document.querySelector('#render-audio').hidden",timeout=180000)
        assert page.locator("#render-audio").get_attribute("src").endswith("sample.wav")
        page.locator("#render-start").click()
        page.wait_for_function("document.querySelector('#render-stage').textContent.startsWith('Hoàn thành') || document.querySelector('#render-stage').textContent.startsWith('Thất bại')",timeout=2400000,polling=1000)
        assert page.locator("#render-stage").inner_text().startswith("Hoàn thành"),page.locator("#render-log").inner_text()
        assert not page.locator("#render-video").get_attribute("hidden")
        url=page.locator("#render-video").get_attribute("src")
        response=page.request.get(f"http://127.0.0.1:{server.server_port}"+url,headers={"Range":"bytes=0-1023"})
        assert response.status==206 and len(response.body())==1024
        info=page.request.get(f"http://127.0.0.1:{server.server_port}"+url.rsplit("/",1)[0]+"/verification.json").json()
        assert info["final"]["durationSec"]>=19.8 and info["voiceLines"]==4
        assert not errors,errors
        page.screenshot(path=str(ROOT/"output/film-ui.png"))
        b.close()
finally:
    server.shutdown();server.server_close()
