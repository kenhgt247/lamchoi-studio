"""Game Maker end to end in Chromium: make a game, play it, export the ZIP,
then run the exported ZIP on its own (as Làm Chơi would serve it) on a phone-sized
touch screen and walk with the on-screen buttons."""
import functools
import http.server
import json
import tempfile
import threading
import zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output/maker"
OUT.mkdir(parents=True, exist_ok=True)


def serve(directory):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(directory))
    handler.extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json"}
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_port}"


studio, studio_url = serve(ROOT / "build/web")
errors = []
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        context = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True)
        page = context.new_page()
        page.on("pageerror", lambda e: errors.append("maker: " + str(e)))
        page.goto(studio_url + "/maker/")
        page.wait_for_function("window.__maker?.ready === true")
        page.locator('.world[data-world="city"]').click()
        page.wait_for_function("window.__maker.project.world.theme === 'city'")
        page.fill("#hero-name", "Tí")
        page.press("#hero-name", "Tab")
        page.evaluate("const r=document.querySelector('#count');r.value='5';r.dispatchEvent(new Event('change'))")
        page.wait_for_function("window.__maker.project.game.items.length === 5")
        page.fill("#title", "Tìm sao ở khu phố")
        page.press("#title", "Tab")
        page.wait_for_function("window.__maker.project.game.title === 'Tìm sao ở khu phố'")
        assert page.locator("#map .thing").count() == 7
        page.screenshot(path=str(OUT / "maker-form.png"), full_page=True)

        page.locator("#play").click()
        page.wait_for_function("window.__maker.preview === 'ready' || window.__maker.preview === 'error'", timeout=180000)
        assert page.evaluate("window.__maker.preview") == "ready", page.locator("#play-status").text_content()
        data = page.evaluate("document.querySelector('#view').contentWindow.__lamchoi.project")
        assert data["world"]["theme"] == "city" and len(data["game"]["items"]) == 5 and data["characters"][0]["name"] == "Tí"
        page.locator(".viewwrap").screenshot(path=str(OUT / "maker-preview.png"), timeout=120000)

        with page.expect_download() as info:
            page.locator("#download").click()
        download = info.value
        archive = OUT / download.suggested_filename
        download.save_as(archive)
        assert archive.name == "tim-sao-o-khu-pho.zip", archive.name
        with zipfile.ZipFile(archive) as z:
            assert z.testzip() is None
            names = set(z.namelist())
            for needed in ["index.html", "project.json", "README.txt", "worlds/village/scene.js", "maker/touch.js", "vendor/three/three.module.js", "vendor/three/three.core.js", "lib/paperkit-3d.js", "LICENSE-PAPERCRAFT.txt"]:
                assert needed in names, needed
            assert not any(n.startswith("films/") or n.startswith("gallery/") for n in names)
            played = tempfile.mkdtemp(prefix="lamchoi-game-")
            z.extractall(played)
        size = archive.stat().st_size
        assert size < 20 * 1024 * 1024, size  # Làm Chơi upload limit

        # The exported game on its own server, on a phone.
        game_server, game_url = serve(played)
        # Scale 1 keeps the software renderer on this test machine fast enough; a real phone draws on its GPU.
        phone = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, is_mobile=True, has_touch=True)
        game = phone.new_page()
        game.on("pageerror", lambda e: errors.append("game: " + str(e)))
        game.goto(game_url + "/")
        game.wait_for_function("window.__papercraft?.ready && window.__lamchoi?.quest", timeout=180000)
        assert game.title() == "Tìm sao ở khu phố"
        assert game.locator("#lc-pad").is_visible() and game.locator("#lc-act").is_visible()
        game.locator("#quest-start").tap()
        game.wait_for_function("window.__lamchoi.quest.status === 'playing'")

        def where():
            return game.evaluate("window.__lamchoi.quest.player")

        def far(a, b):
            return ((a["x"] - b["x"]) ** 2 + (a["z"] - b["z"]) ** 2) ** 0.5

        def settle():
            # Frames are slow on this test machine; wait until he stands still after a release.
            last = where()
            for _ in range(30):
                game.wait_for_timeout(500)
                now = where()
                if far(last, now) < 0.01:
                    return now
                last = now
            raise AssertionError("player kept walking after the button was released")

        # Hold the on-screen arrows the way a thumb would, until he has walked a little.
        # Frames are slow here, so hold time is generous; it stops as soon as he has moved.
        moved, used = 0.0, None
        for code in ["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"]:
            box = game.locator(f'#lc-pad button[data-code="{code}"]').bounding_box()
            before = where()
            game.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            game.mouse.down()
            for _ in range(40):
                game.wait_for_timeout(500)
                if far(before, where()) > 1.0:
                    break
            game.mouse.up()
            step = far(before, settle())
            if step > moved:
                moved, used = step, code
            if moved > 1.0:
                break
        print({"touchMoved": round(moved, 3), "button": used})
        assert moved > 1.0, f"on-screen buttons moved the player only {moved}"
        game.locator("#lc-act").tap()
        game.screenshot(path=str(OUT / "game-phone.png"), timeout=120000)
        report = {"zipBytes": size, "files": len(names), "touchMoved": round(moved, 2), "button": used, "items": len(data["game"]["items"])}
        (OUT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
        print(report)
        game_server.shutdown()
        browser.close()
finally:
    studio.shutdown()
assert not errors, errors
print("Game Maker OK")
