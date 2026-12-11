import http.client
import json
import tempfile
import threading
import unittest
from pathlib import Path
from local_studio import LocalServer,JobController

class LocalTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.server=LocalServer(("127.0.0.1",0),JobController(Path(self.tmp.name)/"jobs"),web=self.tmp.name)
        threading.Thread(target=self.server.serve_forever,daemon=True).start()
        self.port=self.server.server_port
    def tearDown(self):
        self.server.shutdown();self.server.server_close();self.tmp.cleanup()
    def req(self,method,path,headers=None,body=None):
        c=http.client.HTTPConnection("127.0.0.1",self.port,timeout=5)
        c.request(method,path,body=body,headers=headers or {})
        r=c.getresponse();data=r.read();status=r.status;c.close();return status,data
    def test_origin_and_token(self):
        code,data=self.req("GET","/studio-local/status");self.assertEqual(code,200)
        t=json.loads(data)["token"]
        for headers in ({},{"Origin":"http://evil.example","X-LC-Token":t},{"Origin":f"http://127.0.0.1:{self.port}","X-LC-Token":"bad"}):
            self.assertEqual(self.req("POST","/studio-local/film",headers,"{}")[0],403)
        self.assertEqual(self.req("GET","/studio-local/status",{"Host":"evil.example"})[0],403)
        self.assertEqual(self.req("POST","/studio-local/film",{"Origin":f"http://127.0.0.1:{self.port}","X-LC-Token":t,"Content-Type":"application/json"},"{}")[0],400)
    def test_unknown_asset(self):
        self.assertEqual(self.req("GET","/studio-local/jobs/"+"a"*32+"/lamchoi-film.mp4")[0],404)
    def test_range_and_whitelist(self):
        ctl=self.server.controller
        jid="b"*32;p=Path(self.tmp.name)/"result";p.mkdir()
        (p/"lamchoi-film.mp4").write_bytes(b"0123456789")
        (p/"private.txt").write_text("private")
        ctl.jobs[jid]={"id":jid,"kind":"film","state":"success","stage":"verify","logs":[],"result":p}
        base="/studio-local/jobs/"+jid+"/"
        self.assertEqual(self.req("GET",base+"lamchoi-film.mp4",{"Range":"bytes=2-4"}),(206,b"234"))
        self.assertEqual(self.req("GET",base+"private.txt")[0],404)

    def test_module_mime(self):
        p=Path(self.tmp.name)/'test.mjs'
        p.write_text('export const x=1;',encoding='utf-8')
        c=http.client.HTTPConnection('127.0.0.1',self.port,timeout=5)
        c.request('GET','/test.mjs')
        r=c.getresponse()
        self.assertEqual(r.status,200)
        self.assertIn('javascript',r.getheader('Content-Type'))
        r.read();c.close()
