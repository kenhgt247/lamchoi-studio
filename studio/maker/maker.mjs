import {DRAFT_KEY} from '../editor/project.mjs';
import {WORLDS,worldById} from '../editor/worlds.mjs';
import {MAKER_KEY,MAKER_WORLDS,MODELS,TIMES,ITEM_KINDS,starterProject,check,setWorld,setCharacter,setQuest,setItemCount,setItemKind,scatterItems,moveThing,freeSpot,kindIcon,gameFiles,slugName} from './maker-core.mjs';
import {zipStore} from './zip.mjs';

const $=id=>document.getElementById(id);
const SVG="http://www.w3.org/2000/svg";
let template,project,seed=Date.now()%100000,previewToken=0,saveTimer=0;
const state={ready:false,lastZip:null,preview:null};
window.__maker=state;

function status(text,bad){const s=$("status");s.textContent=text;if(bad)s.dataset.bad="1";else delete s.dataset.bad}
function commit(next){project=next;state.project=project;clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem(MAKER_KEY,JSON.stringify(project))}catch(e){}},300);paint()}
function attempt(fn){try{commit(fn(project));status("Đã lưu bản làm trong trình duyệt")}catch(e){status(e.message,true);paint()}}

// ---- Form ----
function fillOptions(){
 $("worlds").innerHTML="";
 for(const id of MAKER_WORLDS){const w=worldById.get(id),b=document.createElement("button");b.type="button";b.className="world";b.setAttribute("role","radio");b.dataset.world=id;b.innerHTML=`<i style="background:linear-gradient(135deg,${w.ground},${w.path})"></i><b></b><small></small>`;b.querySelector("b").textContent=w.name;b.querySelector("small").textContent=w.description;b.onclick=()=>attempt(p=>setWorld(p,id));$("worlds").append(b)}
 for(const sel of [$("hero-model"),$("giver-model")])for(const m of MODELS)sel.append(new Option(m.name,m.id));
 for(const t of TIMES)$("seconds").append(new Option(t.name,t.seconds));
}
function paintForm(){
 const [hero,giver]=project.characters,g=project.game;
 for(const b of document.querySelectorAll(".world"))b.setAttribute("aria-checked",String(b.dataset.world===(project.world.theme??"village")));
 const set=(id,v)=>{const el=$(id);if(document.activeElement!==el)el.value=v};
 set("hero-name",hero.name);set("hero-model",hero.model);set("giver-name",giver.name);set("giver-model",giver.model);
 set("title",g.title);set("intro",g.intro);set("success",g.success);set("count",g.items.length);$("count-out").textContent=g.items.length;
 set("seconds",g.seconds);set("reward",g.reward);
}
function bindForm(){
 const on=(id,ev,fn)=>$(id).addEventListener(ev,fn);
 on("hero-name","change",e=>attempt(p=>setCharacter(p,0,{name:e.target.value.trim()||"An"})));
 on("giver-name","change",e=>attempt(p=>setCharacter(p,1,{name:e.target.value.trim()||"Bà"})));
 on("hero-model","change",e=>attempt(p=>setCharacter(p,0,{model:e.target.value})));
 on("giver-model","change",e=>attempt(p=>setCharacter(p,1,{model:e.target.value})));
 for(const k of ["title","intro","success"])on(k,"change",e=>attempt(p=>setQuest(p,{[k]:e.target.value.trim()})));
 on("count","input",e=>{$("count-out").textContent=e.target.value});
 on("count","change",e=>attempt(p=>setItemCount(p,Number(e.target.value),++seed)));
 on("seconds","change",e=>attempt(p=>setQuest(p,{seconds:Number(e.target.value)})));
 on("reward","change",e=>attempt(p=>setQuest(p,{reward:Math.max(0,Math.min(1000,Number(e.target.value)||0))})));
 on("scatter","click",()=>attempt(p=>scatterItems(p,++seed)));
 on("play","click",preview);
 on("download","click",download);
 on("save-file","click",()=>save(new Blob([JSON.stringify(project,null,1)],{type:"application/json"}),slugName(project.game.title)+".lamchoi-game.json"));
 on("open-file","change",async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{if(f.size>200000)throw Error("Tệp quá lớn");const p=check(JSON.parse(await f.text()));if(!p.game)throw Error("Tệp này chưa có nhiệm vụ game");commit(p);status("Đã mở bản làm")}catch(err){status("Không mở được: "+err.message,true)}});
 on("reset","click",()=>{if(confirm("Bỏ bản làm hiện tại và bắt đầu lại?"))commit(starterProject(template))});
}

// ---- Map ----
function el(tag,attrs,parent){const n=document.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent?.append(n);return n}
function paintMap(){
 const svg=$("map"),w=project.world,theme=worldById.get(w.theme??"village");svg.innerHTML="";
 el("rect",{x:-24,y:-27,width:48,height:46,fill:w.ground},svg);
 el("rect",{x:-20,y:-23,width:40,height:38,fill:"none",stroke:"#00000030","stroke-width":.2,"stroke-dasharray":"1 1"},svg);
 if((w.theme??"village")==="village"){for(const f of w.fields)el("rect",{x:f.x-f.w/2,y:f.z-f.d/2,width:f.w,height:f.d,fill:w.rice,opacity:.55,rx:.4},svg);
  el("path",{d:"M"+Array.from({length:23},(_,i)=>{const z=-27+i*2.1;return(1.25*Math.sin(z*.13)).toFixed(2)+" "+z.toFixed(2)}).join(" L"),stroke:w.path,"stroke-width":3.6,fill:"none",opacity:.9},svg)}
 if(theme?.pond)el("ellipse",{cx:w.pond.x,cy:w.pond.z,rx:w.pond.rx,ry:w.pond.rz,fill:w.water},svg);
 for(const h of w.houses){const g=el("g",{transform:`translate(${h.x} ${h.z}) rotate(${(-h.yaw*180/Math.PI).toFixed(1)})`},svg);el("rect",{x:-h.w/2,y:-h.d/2,width:h.w,height:h.d,fill:h.roof,rx:.3},g)}
 const things=[...project.characters.map(c=>({id:c.id,x:c.x,z:c.z,kind:"person",label:c.name,color:c.id==="an"?"#2f6f8f":"#8d554f"})),...project.game.items.map(i=>({id:i.id,x:i.x,z:i.z,kind:i.kind,label:"",color:"#fff3cf"}))];
 for(const t of things){
  const g=el("g",{class:"thing",transform:`translate(${t.x} ${t.z})`,"data-id":t.id,tabindex:0},svg);
  el("circle",{r:t.kind==="person"?1.5:1.25,fill:t.color,stroke:"#2b2418","stroke-width":.18},g);
  const tx=el("text",{y:t.kind==="person"?.55:.5,"text-anchor":"middle","font-size":t.kind==="person"?1.5:1.5,fill:t.kind==="person"?"#fff":"#000"},g);tx.textContent=t.kind==="person"?(t.label[0]||"?").toUpperCase():kindIcon(t.kind);
  if(t.kind==="person"){const lb=el("text",{y:-2,"text-anchor":"middle","font-size":1.3,fill:"#1d1a12","font-weight":700},g);lb.textContent=t.label}
  drag(g,t);
 }
 $("legend").textContent=ITEM_KINDS.map(k=>k.icon+" "+k.name+" "+k.points+" điểm").join(" · ");
}
function toWorld(svg,e){const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const p=pt.matrixTransform(svg.getScreenCTM().inverse());return{x:p.x,z:p.y}}
function drag(g,t){
 g.addEventListener("pointerdown",e=>{
  e.preventDefault();const svg=$("map"),start=toWorld(svg,e);let moved=false,last=null;g.setPointerCapture(e.pointerId);
  const move=ev=>{const p=toWorld(svg,ev);if(Math.hypot(p.x-start.x,p.z-start.z)>.6)moved=true;if(!moved)return;last=p;g.setAttribute("transform",`translate(${p.x} ${p.z})`);g.classList.toggle("bad",!freeSpot(project,p.x,p.z,t.id))};
  const up=()=>{g.removeEventListener("pointermove",move);g.removeEventListener("pointerup",up);g.removeEventListener("pointercancel",up);
   if(!moved){if(t.kind!=="person"){const i=ITEM_KINDS.findIndex(k=>k.kind===t.kind);attempt(p=>setItemKind(p,t.id,ITEM_KINDS[(i+1)%ITEM_KINDS.length].kind))}return}
   const next=last&&moveThing(project,t.id,last.x,last.z);if(next){commit(next);status("Đã đổi chỗ")}else{status("Chỗ đó bị vướng (ao, nhà, cây hoặc quá sát mép). Thử chỗ khác.",true);paint()}};
  g.addEventListener("pointermove",move);g.addEventListener("pointerup",up);g.addEventListener("pointercancel",up);
 });
}

// ---- Play and publish ----
function preview(){
 try{
  const p=check(project);sessionStorage.setItem(DRAFT_KEY,JSON.stringify(p));
  const token=++previewToken,frame=$("view");frame.parentElement.hidden=false;
  $("play-status").textContent="Đang dựng thế giới 3D…";state.preview="loading";
  frame.src="../worlds/village/index.html?editor=1&rev="+token;
  const t0=Date.now();
  const poll=()=>{if(token!==previewToken)return;let w;try{w=frame.contentWindow}catch(e){return}
   const err=w?.document?.getElementById("error");
   if(err&&err.style.display==="block"){$("play-status").textContent="Lỗi: "+err.textContent;state.preview="error";return}
   if(w?.__papercraft?.ready&&w.__lamchoi){$("play-status").textContent="Sẵn sàng. Bấm Bắt đầu trong game, rồi bấm vào cảnh để điều khiển.";state.preview="ready";frame.focus();return}
   if(Date.now()-t0>180000){$("play-status").textContent="Cảnh chưa dựng xong. Thử bấm Chơi thử lần nữa.";state.preview="timeout";return}
   setTimeout(poll,300)};
  setTimeout(poll,300);
  frame.scrollIntoView({behavior:"smooth",block:"center"});
 }catch(e){status(e.message,true)}
}
function save(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function download(){
 const btn=$("download"),out=$("download-status");btn.disabled=true;out.textContent="Đang đóng gói…";
 try{
  const base=new URL("../",location.href);
  const r=await fetch(new URL("maker/runtime.json",base));if(!r.ok)throw Error("Thiếu danh sách tệp của game");
  const runtime=await r.json();
  const read=async path=>{const res=await fetch(new URL(path,base));if(!res.ok)throw Error("Không đọc được "+path);return new Uint8Array(await res.arrayBuffer())};
  const files=await gameFiles(project,runtime,read),zip=zipStore(files),name=slugName(project.game.title)+".zip";
  state.lastZip={name,bytes:zip.length,files:files.map(f=>f.path)};
  save(new Blob([zip],{type:"application/zip"}),name);
  out.textContent=`Đã tạo ${name} (${(zip.length/1048576).toFixed(1)} MB). Làm theo 3 bước dưới để đăng.`;
 }catch(e){out.textContent="Lỗi: "+e.message}
 finally{btn.disabled=false}
}

function paint(){paintForm();paintMap()}

try{
 fillOptions();bindForm();
 const r=await fetch("../editor/game-showcase.json");if(!r.ok)throw Error("Không tải được mẫu game");
 template=await r.json();project=starterProject(template);
 try{const saved=localStorage.getItem(MAKER_KEY);if(saved){const p=check(JSON.parse(saved));if(p.game)project=p}}catch(e){status("Bản lưu cũ hỏng, dùng mẫu mới",true)}
 commit(project);state.ready=true;status("Sẵn sàng · chỉnh rồi bấm Chơi thử");
}catch(e){status(e.message,true)}
