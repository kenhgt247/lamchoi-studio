"""Real playable quest, authored in World Editor and recorded from Chromium."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
out=ROOT/"output/game-showcase"
out.mkdir(parents=True,exist_ok=True)
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT/"build/web"))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=b.new_page(viewport={"width":1280,"height":800})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        url=f"http://127.0.0.1:{server.server_port}"
        page.goto(url+"/editor/")
        page.wait_for_function("document.querySelector('#title').value.length>0")
        page.locator("#file").set_input_files(str(ROOT/"studio/editor/game-showcase.json"))
        page.wait_for_function("document.querySelector('#title').value==='Ba món quà cho bà'")
        page.locator("#edit-game").click()
        assert page.locator(".quest-item").count()==3
        page.locator("#game-apply").click()
        page.locator("#save").click()
        page.reload()
        page.wait_for_function("document.querySelector('#title').value==='Ba món quà cho bà'")
        page.locator("#preview").click()
        page.wait_for_function("document.querySelector('#view').contentWindow.__papercraft?.ready && document.querySelector('#view').contentWindow.__lamchoi?.quest",timeout=180000)
        data=page.evaluate("document.querySelector('#view').contentWindow.__lamchoi.project")
        assert data["game"]["title"]=="Ba món quà cho bà"
        page.screenshot(path=str(out/"game-editor.png"))
        context=b.new_context(viewport={"width":960,"height":540},record_video_dir=str(out),record_video_size={"width":960,"height":540})
        game=context.new_page()
        game.on("pageerror",lambda e:errors.append(str(e)))
        game.goto(url+"/worlds/village/index.html")
        game.wait_for_function("window.__papercraft?.ready",timeout=180000)
        game.evaluate("(p)=>sessionStorage.setItem('lamchoi.editor.preview.v1',JSON.stringify(p))",data)
        game.goto(url+"/worlds/village/index.html?editor=1")
        game.wait_for_function("window.__papercraft?.ready && window.__lamchoi?.quest",timeout=180000)
        game.locator("#quest-start").click()
        game.locator("canvas").first.click(position={"x":450,"y":340})
        def state():return game.evaluate("window.__lamchoi.quest")
        # Drive the actual game with keyboard. Discover orientation empirically, never teleport.
        def approach(target,tolerance):
            for _ in range(100):
                q=state();pos=q["player"]
                if ((pos["x"]-target[0])**2+(pos["z"]-target[1])**2)**.5<=tolerance:return
                before=pos
                best=None;bestdist=1e9
                for key in ("ArrowUp","ArrowDown","ArrowLeft","ArrowRight"):
                    game.keyboard.down(key);game.wait_for_timeout(220);game.keyboard.up(key)
                    cur=state()["player"]
                    distance=((cur["x"]-target[0])**2+(cur["z"]-target[1])**2)**.5
                    if distance<bestdist:best=key;bestdist=distance
                    if distance<=tolerance:return
                    # Reverse the probe approximately; position is always read from real game.
                    opposite={"ArrowUp":"ArrowDown","ArrowDown":"ArrowUp","ArrowLeft":"ArrowRight","ArrowRight":"ArrowLeft"}[key]
                    game.keyboard.down(opposite);game.wait_for_timeout(220);game.keyboard.up(opposite)
                game.keyboard.down(best);game.wait_for_timeout(450);game.keyboard.up(best)
            raise AssertionError(("could not approach",target,state()))
        # Keep runtime and video compact; movement on the straight road should be short.
        for item in data["game"]["items"]:
            approach((item["x"],item["z"]),1.55)
            game.keyboard.press("e")
            assert item["id"] in state()["collected"],state()
        npc=data["characters"][1];approach((npc["x"],npc["z"]),3.0)
        game.keyboard.press("e")
        assert state()["status"]=="won" and state()["score"]==110,state()
        game.screenshot(path=str(out/"game-won.png"))
        game.wait_for_timeout(1300)
        video=game.video
        context.close()
        video.save_as(str(out/"gameplay.webm"))
        assert not errors,errors
        (out/"verification.json").write_text(json.dumps({"quest":"won","score":110,"collected":3,"input":"actual keyboard","recording":"Chromium"},indent=2),encoding="utf-8")
        b.close()
finally:
    server.shutdown();server.server_close()
