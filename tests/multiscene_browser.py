"""Use the real local UI to render the sample movie; inspect final MP4 and subtitles."""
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
        browser=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=browser.new_page(viewport={"width":1440,"height":950})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        origin=f"http://127.0.0.1:{server.server_port}"
        page.goto(origin+"/editor/movie.html")
        page.wait_for_function("document.querySelector('#duration').textContent==='60 giây'")
        page.locator("#duplicate").click()
        assert page.locator("#duration").inner_text()=="80 giây"
        page.once("dialog",lambda d:d.accept())
        page.locator("#remove").click()
        assert page.locator("#duration").inner_text()=="60 giây"
        page.locator("#scene-list .scene-card").nth(1).click()
        page.locator("#up").click()
        assert page.locator("#scene-list .scene-card").first.inner_text().startswith("1. Bên ao sen")
        page.locator("#down").click()
        page.locator("#transition").select_option("fade")
        page.locator("#save").click()
        page.reload()
        page.wait_for_function("document.querySelector('#duration').textContent==='60 giây'")
        assert page.locator("#scene-list .scene-card").first.inner_text().startswith("1. Đường làng")
        page.locator("#film-export").click()
        page.locator("#render-start").click(timeout=15000)
        page.wait_for_function("document.querySelector('#render-stage').textContent.startsWith('Hoàn thành') || document.querySelector('#render-stage').textContent.startsWith('Thất bại')",timeout=3600000,polling=1500)
        assert page.locator("#render-stage").inner_text().startswith("Hoàn thành"),page.locator("#render-log").inner_text()
        url=page.locator("#render-video").get_attribute("src")
        assert url and url.endswith("lamchoi-film.mp4")
        info=page.request.get(origin+url.rsplit("/",1)[0]+"/verification.json").json()
        assert info["sceneCount"]==3 and info["voiceLines"]==10,info
        assert abs(info["final"]["durationSec"]-60)<.2,info
        assert info["audio"]["mean_volumeDb"]>=-35,info
        sub=page.request.get(origin+url.rsplit("/",1)[0]+"/subtitles.srt").text()
        assert "00:00:22," in sub and "00:00:42," in sub,sub
        assert not errors,errors
        page.screenshot(path=str(ROOT/"output/multiscene-ui.png"))
        browser.close()
finally:
    server.shutdown();server.server_close()
