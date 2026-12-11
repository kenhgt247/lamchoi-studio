import {validateProject} from './editor/project.mjs';
import {validateMovie} from './editor/multiscene.mjs';
import {SCRIPT_HANDOFF} from './editor/script.mjs';
const s=document.getElementById("service"),status=document.getElementById("sample-status");
try{const r=await fetch("/studio-local/status",{cache:"no-store"});const p=await r.json();if(!r.ok||p.service!=="lamchoi-local-v1")throw Error();s.textContent="Máy chủ cục bộ sẵn sàng";s.dataset.ready="true"}catch(e){s.textContent="Chế độ xem thử · chưa kết nối xuất phim"}
for(const b of document.querySelectorAll("[data-project]"))b.onclick=async()=>{
 const buttons=[...document.querySelectorAll("[data-project]")];buttons.forEach(b=>b.disabled=true);
 try{const r=await fetch("editor/"+b.dataset.project);if(!r.ok)throw Error("Không tải được mẫu");const p=await r.json(),kind=b.dataset.kind;
 const project=kind==="film"?validateMovie(p):validateProject(p);
 sessionStorage.setItem(SCRIPT_HANDOFF,JSON.stringify({kind:kind==="film"?"film":"game",project}));
 location.href=kind==="film"?"editor/movie.html":"editor/index.html";
 }catch(e){status.textContent=e.message;buttons.forEach(b=>b.disabled=false)}
};
