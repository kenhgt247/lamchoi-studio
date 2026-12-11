import functools,http.server,threading,math
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
out=ROOT/"output";out.mkdir(exist_ok=True)
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT/"build/web"))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=b.new_page(viewport={"width":1440,"height":950})
        errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("console",lambda m:print("BROWSER:",m.text,flush=True) if m.type=="error" else None)
        page.goto(f"http://127.0.0.1:{server.server_port}/editor/")
        page.wait_for_function("document.querySelector('#title').value.length>0")
        page.locator("#file").set_input_files(str(ROOT/"studio/editor/emotion-showcase.json"))
        page.wait_for_function("document.querySelector('#title').value==='Một ngày nhiều cảm xúc'")
        page.locator("#edit-emotions").click()
        assert page.locator(".emotion-row").count()==15
        page.locator("#emotion-apply").click()
        page.locator("#film").click();page.locator("#preview").click()
        page.wait_for_function("document.querySelector('#view').contentWindow.__papercraft?.ready && document.querySelector('#view').contentWindow.__lamchoi?.project.emotions.length===15",timeout=180000)
        def state(t):
            return page.evaluate("""t=>{const w=document.querySelector('#view').contentWindow;w.__papercraft.restart();w.__papercraft.step(t);return w.__lamchoi.animation}""",t)
        results={}
        for name,t in (("happy",3),("surprise",4.5),("fear",6.5),("angry",8.5),("sad",10),("thoughtful",13)):
            r=state(t)["an"]["emotion"]
            assert r["from"]==name or (r["to"]==name and r["blend"]>.999),r
            assert all(math.isfinite(r[k]) for k in ("eyeHeight","browHeight","smile","jaw","headPitch")),r
            results[name]=r
            page.locator("#view").screenshot(path=str(out/("emotion-"+name+".png")))
        assert results["happy"]["smile"]>.9
        assert results["surprise"]["jaw"]>.35
        assert results["angry"]["browTilt"]>.3
        assert results["sad"]["smile"]<-.7
        assert results["happy"]["gaze"]>0 and results["fear"]["gaze"]<0
        assert state(3)["an"]["emotion"]==results["happy"]
        assert not errors,errors
        b.close()
finally:
    server.shutdown();server.server_close()
