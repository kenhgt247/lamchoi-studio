import {SCRIPT_HANDOFF} from './script.mjs';
import {STYLES,HAIR,FACE,ACCESSORY,CLOTHES,defaultAppearance,applyStyle} from './styles.mjs';
import {connectDirector} from './director-ui.mjs';
import {connectSound} from './sound-ui.mjs';
import {connectEmotions} from './emotion-ui.mjs';
import {connectInteractions} from './interaction-ui.mjs';
import {connectGame} from './game-ui.mjs';
import {WORLDS,worldById,applyWorld} from './worlds.mjs';
import {ACTIONS,actionById} from './actions.mjs';
import {LIGHTING,LENSES} from './cinema.mjs';
import {CHARACTERS,PROPS,propById} from './assets.mjs';
import {connectExport} from './export.mjs';
import {VOICES} from './voices.mjs';
import {validateProject,DRAFT_KEY,SAVE_KEY,moveItem} from './project.mjs';
const $=id=>document.getElementById(id),NS="http://www.w3.org/2000/svg",clone=v=>JSON.parse(JSON.stringify(v));
let original,project,selected={kind:"houses",i:0},mode="game",previewToken=0,drag=null,rendered=false;
function status(text,error=false){$("status").textContent=text;$("status").classList.toggle("error",error)}
function notify(){status("Bản nháp đã thay đổi · nhấn Cập nhật 3D");}
function valid(){return validateProject(project)}
function btn(label,fn,cls=""){const b=document.createElement("button");b.textContent=label;b.className=cls;b.onclick=fn;return b}
function input(label,type,value,fn,options={}){const l=document.createElement("label"),i=document.createElement("input");l.textContent=label;i.type=type;i.value=value;for(const [k,v] of Object.entries(options))i.setAttribute(k,v);i.addEventListener("change",()=>{const v=type==="number"?i.valueAsNumber:i.value;if(type==="number"&&(!Number.isFinite(v)||!i.validity.valid)){status(label+" không hợp lệ",true);i.value=value;return}fn(v);});l.append(i);return l}
function choice(label,value,options,fn){const l=document.createElement("label"),s=document.createElement("select");l.textContent=label;for(const [id,name] of options){const o=document.createElement("option");o.value=id;o.textContent=name;s.append(o)}s.value=value;s.onchange=()=>fn(s.value);l.append(s);return l}
const edit=(o,k,v)=>{o[k]=v;notify();drawMap();drawObjects();drawTracks()};
function list(k){return k==="characters"?project.characters:k==="pond"?[project.world.pond]:k==="shots"||k==="walk"||k==="lines"||k==="actions"?project[k]:project.world[k]}
function title(k,i){return k==="houses"?(project.world.theme==="city"?"Tòa nhà ":project.world.theme==="school"?"Dãy lớp ": "Nhà ")+(i+1):k==="fields"?(project.world.theme==="village"?"Ruộng ":"Thảm cỏ ")+(i+1):k==="pond"?"Ao sen":k==="props"?propById.get(project.world.props[i].type).name+" "+(i+1):k==="characters"?project.characters[i].name:k==="shots"?"Camera "+(i+1):k==="walk"?"Điểm đi "+(i+1):k==="actions"?actionById.get(project.actions[i].type).name+" · "+project.characters.find(c=>c.id===project.actions[i].actor).name:"Lời thoại "+(i+1)}
function select(kind,i){selected={kind,i};drawObjects();drawMap();drawProperties();drawTracks()}
function visibleKind(k){return k!=="pond"||worldById.get(project.world.theme).pond}
function drawObjects(){const o=$("objects");o.replaceChildren();for(const k of ["houses","fields","pond","props","characters"].filter(visibleKind))list(k).forEach((v,i)=>{const b=btn(title(k,i),()=>select(k,i),"object"+(selected.kind===k&&selected.i===i?" active":""));b.dataset.kind=k;b.dataset.index=i;o.append(b)})}
function svg(tag,attrs){const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);return n}
function drawMap(){const m=$("map");m.replaceChildren();for(let x=-40;x<=40;x+=10)m.append(svg("path",{d:"M "+x+" -40 V 36",stroke:"#7e946e","stroke-width":.13,opacity:.6}));for(let z=-40;z<=36;z+=10)m.append(svg("path",{d:"M -44 "+z+" H 44",stroke:"#7e946e","stroke-width":.13,opacity:.6}));m.append(svg("path",{d:Array.from({length:77},(_,i)=>(i?"L":"M")+" "+(project.world.theme==="city"||project.world.theme==="school"?0:1.25*Math.sin((i-40)*.13))+" "+(i-40)).join(" "),stroke:project.world.path,"stroke-width":4,fill:"none"}));
 for(const k of ["fields","pond","houses","props","characters"].filter(visibleKind))list(k).forEach((v,i)=>{const active=selected.kind===k&&selected.i===i,g=svg("g",{"data-kind":k,"data-index":i,tabindex:0,role:"button","aria-label":title(k,i),cursor:"grab"});const style={stroke:active?"#fff4d2":"#3d5140","stroke-width":active?.6:.28};
 if(k==="pond")g.append(svg("ellipse",{cx:v.x,cy:v.z,rx:v.rx,ry:v.rz,fill:project.world.water,...style}));
 else if(k==="props")g.append(svg("rect",{x:v.x-v.scale,y:v.z-v.scale,width:v.scale*2,height:v.scale*2,rx:.3,fill:v.color,...style}));
 else if(k==="characters")g.append(svg("circle",{cx:v.x,cy:v.z,r:1.6*v.scale,fill:v.jacket,...style}));
 else{g.append(svg("rect",{x:v.x-v.w/2,y:v.z-v.d/2,width:v.w,height:v.d,rx:.35,fill:k==="houses"?v.roof:project.world.rice,...style}));if(k==="houses")g.setAttribute("transform","rotate("+v.yaw*180/Math.PI+" "+v.x+" "+v.z+")");}
 const t=svg("text",{x:v.x,y:v.z-2.4,"font-size":1.65,"text-anchor":"middle",fill:"#243526","pointer-events":"none","paint-order":"stroke",stroke:"#e0e3bb","stroke-width":.35});t.textContent=title(k,i);g.append(t);m.append(g);});
 const route=svg("polyline",{points:project.walk.map(v=>v.x+","+v.z).join(" "),fill:"none",stroke:"#f4e6bb","stroke-width":.4,"stroke-dasharray":"1 .6","pointer-events":"none"});m.append(route);
}
function drawPalette(){const root=$("palette");root.replaceChildren();root.append(choice("Ánh sáng",project.cinema.lighting,LIGHTING.map(v=>[v.id,v.name]),v=>edit(project.cinema,"lighting",v)),choice("Ống kính",project.cinema.lens,LENSES.map(v=>[v.id,v.name]),v=>edit(project.cinema,"lens",v)),choice("Chuyển động phim",project.cinema.motion,[["classic","Nguyên bản"],["natural","Tự nhiên · đầu và thân"],["rigged","Khớp nâng cao · tay và chân"]],v=>edit(project.cinema,"motion",v)));for(const [k,t]of [["ground","Nền"],["path","Đường"],["water","Ao"]])root.append(input(t,"color",project.world[k],v=>edit(project.world,k,v)))}
function updateAction(id,patch){
 try{const draft=clone(project),a=draft.actions.find(a=>a.id===id);Object.assign(a,patch);
 if(actionById.get(a.type).moving){const c=draft.characters.find(c=>c.id===a.actor);a.x??=c.x;a.z??=c.z}
 const p=validateProject(draft);project=p;selected={kind:"actions",i:p.actions.findIndex(a=>a.id===id)};redraw();notify();
 }catch(e){drawProperties();status(e.message,true)}
}
function drawProperties(){const {kind:k,i}=selected,o=list(k)[i],root=$("properties");root.replaceChildren();$("delete").hidden=true;if(!o){$("selected").textContent="Chọn vật thể";return}$("selected").textContent=title(k,i);const add=(name,key,min,max,step=.1)=>root.append(input(name,"number",o[key],v=>{if(k==="characters"&&i===0&&(key==="x"||key==="z"))moveItem(project,k,i,key==="x"?v:o.x,key==="z"?v:o.z);else o[key]=v;notify();drawMap();drawTracks()},{min,max,step}));
 const text=(name,key,max)=>root.append(input(name,"text",o[key],v=>{edit(o,key,v);$("selected").textContent=title(k,i)},{maxlength:max}));
 const col=(name,key)=>root.append(input(name,"color",o[key],v=>edit(o,key,v)));
 if(["houses","fields","pond","props","characters","walk"].includes(k)){add("X · ngang","x",-22,22);add("Z · dọc","z",-25,17)}
 if(k==="houses"){add("Rộng","w",3,8);add("Dài","d",2.5,6);add("Cao tường","wallH",2,4.5);add("Cao mái","roofH",1,3);add("Xoay (radian)","yaw",-3.14,3.14,.01);col("Màu mái","roof")}
 if(k==="fields"){add("Rộng","w",3,16);add("Dài","d",3,14)}
 if(k==="pond"){add("Bán kính ngang","rx",2,10);add("Bán kính dọc","rz",2,9)}
 if(k==="props"){root.append(choice("Mẫu đạo cụ",o.type,PROPS.map(v=>[v.id,v.name]),v=>{edit(o,"type",v);drawProperties()}));add("Tỷ lệ","scale",.5,2,.01);add("Xoay (radian)","yaw",-3.14,3.14,.01);col("Màu","color")}
 if(k==="characters"){root.append(choice("Mẫu nhân vật",o.model,CHARACTERS.map(v=>[v.id,v.name]),v=>edit(o,"model",v)));text("Tên","name",40);add("Tỷ lệ","scale",.7,1.5,.01);col("Áo","jacket");col("Mũ","hat");col("Quần","trousers");root.append(choice("Giọng nói",o.voice,VOICES.map(v=>[v.id,v.id+" — "+v.description]),v=>edit(o,"voice",v)));const a=o.appearance??defaultAppearance(o.model);const change=(k,v)=>{o.appearance={...a,[k]:v};notify();drawProperties()};root.append(choice("Kiểu tóc",a.hair,HAIR,v=>change("hair",v)),choice("Khuôn mặt",a.face,FACE,v=>change("face",v)),input("Màu da","color",a.skin,v=>change("skin",v)),input("Màu tóc","color",a.hairColor,v=>change("hairColor",v)),input("Cỡ mắt","number",a.eyes,v=>change("eyes",v),{min:.8,max:1.25,step:.05}),input("Cỡ đầu","number",a.headSize,v=>change("headSize",v),{min:.88,max:1.15,step:.01}),choice("Kính",a.accessory,ACCESSORY,v=>change("accessory",v)),choice("Trang phục",a.clothes,CLOTHES,v=>change("clothes",v)),btn("Trở về ngoại hình gốc",()=>{o.appearance=null;drawProperties();notify()}))}
 if(k==="shots"||k==="walk"||k==="lines"){if(k==="lines"||(i>0&&i<list(k).length-1))add("Thời điểm (s)","at",0,k==="lines"?19.99:20,.01)}
 if(k==="shots"){for(const [j,n]of ["Điểm nhìn X","Điểm nhìn Y","Điểm nhìn Z"].entries())root.append(input(n,"number",o.target[j],v=>{o.target[j]=v;notify()},{min:j===1?0:-25,max:j===1?7:25,step:.1}));add("Khoảng cách","dist",12,80);add("Góc ngang (°)","azim",-65,65);add("Góc cao (°)","pitch",15,65)}
 if(k==="lines"){root.append(choice("Nhân vật nói",o.speaker,project.characters.map(c=>[c.id,c.name+" · "+c.voice]),v=>edit(o,"speaker",v)));root.append(choice("Cử chỉ",o.gesture,[["talk","Nói chuyện"],["wave","Vẫy tay"],["calm","Nhẹ nhàng"],["none","Không cử chỉ tay"]],v=>edit(o,"gesture",v)));text("Phụ đề","show",250);text("Lời đọc","say",250)}
 if(k==="actions"){
  const change=(key,value)=>updateAction(o.id,{[key]:value});
  root.append(choice("Nhân vật",o.actor,project.characters.map(c=>[c.id,c.name]),v=>change("actor",v)));
  root.append(choice("Hành động",o.type,ACTIONS.map(a=>[a.id,a.name]),v=>change("type",v)));
  for(const [label,key,min,max] of [["Bắt đầu (s)","at",0,19.7],["Thời lượng (s)","length",.3,20],["Hướng nhìn (độ)","yaw",-180,180],...(actionById.get(o.type).moving?[["Đích X","x",-22,22],["Đích Z","z",-25,17]]:[])]){
   root.append(input(label,"number",o[key],v=>change(key,v),{min,max,step:.1}));
  }
  const note=document.createElement("small");note.textContent="Nhân vật có hành động sẽ dùng dải riêng thay cho đường đi cũ; không tự né vật cản.";root.append(note);
 }
 if(k==="walk"&&i===0){for(const n of root.querySelectorAll("input"))n.disabled=true;}
 $("delete").hidden=!(k==="houses"||k==="fields"||k==="props"||k==="lines"||k==="actions"||(k==="characters"&&i>=2)||(["shots","walk"].includes(k)&&i>0&&i<list(k).length-1));
}
function drawTracks(){const root=$("tracks");root.replaceChildren();for(const [k,label]of [["shots","Camera"],["walk","Đi bộ"],["lines","Thoại"]]){const row=document.createElement("div");row.className="track";const l=document.createElement("span");l.textContent=label;const tr=document.createElement("div");tr.style.setProperty("--time",($("time").value/20*100)+"%");list(k).forEach((v,i)=>{const b=btn(v.at.toFixed(1),()=>select(k,i),"key"+(selected.kind===k&&selected.i===i?" active":""));b.style.left=(3+v.at/20*94)+"%";b.title=title(k,i);tr.append(b)});row.append(l,tr);root.append(row)}
 for(const c of project.characters){
 const row=document.createElement("div");row.className="track action-track";
 const label=document.createElement("span");label.textContent=c.name;label.title="Hành động · "+c.name;
 const tr=document.createElement("div");tr.style.setProperty("--time",($("time").value/20*100)+"%");
 project.actions.forEach((a,i)=>{if(a.actor!==c.id)return;
 const b=btn(actionById.get(a.type).name,()=>select("actions",i),"action-clip"+(selected.kind==="actions"&&selected.i===i?" active":""));
 b.style.left=(a.at/20*100)+"%";b.style.width=(a.length/20*100)+"%";b.title=title("actions",i)+" · "+a.at.toFixed(1)+"–"+(a.at+a.length).toFixed(1)+"s";tr.append(b)
 });row.append(label,tr);root.append(row)
 }
}
function redraw(){$("visual-style").value=project.visualStyle??"original";$("style-description").textContent=STYLES.find(s=>s.id===(project.visualStyle??"original")).description;$("title").value=project.title;$("world-theme").value=project.world.theme;$("world-description").textContent=worldById.get(project.world.theme).description;drawObjects();drawMap();drawPalette();drawProperties();drawTracks()}
function addAction(){
 try{const c=selected.kind==="characters"?project.characters[selected.i]:selected.kind==="actions"?project.characters.find(c=>c.id===project.actions[selected.i].actor):project.characters[0];
 const at=Math.min(19.7,Number($("time").value)),length=Math.min(2,20-at),id="act_"+crypto.randomUUID().replaceAll("-","");
 const draft=clone(project);draft.actions.push({id,actor:c.id,type:"wave",at,length,yaw:0});project=validateProject(draft);
 selected={kind:"actions",i:project.actions.findIndex(a=>a.id===id)};redraw();notify();
 }catch(e){status(e.message,true)}
}
function add(k){try{const a=list(k),limit={houses:6,fields:5,props:24,characters:4,shots:12,walk:12,lines:12}[k];if(a.length>=limit)throw Error("Đã đạt giới hạn đối tượng");let v;
 if(k==="houses")v={x:10,z:9,w:5,d:4,wallH:3,roofH:2,roof:"#a64f37",yaw:0};
 else if(k==="fields")v={x:12,z:13,w:8,d:6};
 else if(k==="props"){const a=propById.get($("asset-type").value);v={id:"prop_"+Date.now(),type:a.id,x:5,z:5,scale:1,yaw:0,color:a.color};}
 else if(k==="characters")v={model:"gardener",id:"npc_"+Date.now(),name:"Người dân",x:4,z:7,jacket:"#657c53",hat:"#c8a467",trousers:"#4e5040",scale:1,voice:"Hải Đăng"};
 else{const at=Number($("time").value);if(at<=0||at>=20||a.some(x=>Math.abs(x.at-at)<.01))throw Error("Chọn thời điểm khác giữa 0 và 20 giây");v=k==="shots"?{at,target:[0,1.5,0],dist:45,azim:0,pitch:45}:k==="walk"?{at,x:0,z:0}:{id:"line_"+Date.now(),at,speaker:"an",gesture:"talk",show:"Lời thoại mới",say:"Lời thoại mới"};}
 a.push(v);if(["shots","walk","lines"].includes(k))a.sort((a,b)=>a.at-b.at);notify();select(k,a.indexOf(v));
 }catch(e){status(e.message,true)}}
function coords(e){const m=$("map"),p=m.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(m.getScreenCTM().inverse());return {x:Math.max(-22,Math.min(22,Math.round(q.x*10)/10)),z:Math.max(-25,Math.min(17,Math.round(q.y*10)/10))}}
$("map").addEventListener("pointerdown",e=>{const g=e.target.closest("[data-kind]");if(!g)return;const k=g.dataset.kind,i=Number(g.dataset.index);select(k,i);const p=coords(e),o=list(k)[i];drag={k,i,dx:o.x-p.x,dz:o.z-p.z};$("map").setPointerCapture(e.pointerId)});
$("map").addEventListener("pointermove",e=>{if(!drag)return;const p=coords(e);const x=Math.max(-22,Math.min(22,Math.round((p.x+drag.dx)*10)/10)),z=Math.max(-25,Math.min(17,Math.round((p.z+drag.dz)*10)/10));moveItem(project,drag.k,drag.i,x,z);drawMap();notify()});
for(const event of ["pointerup","pointercancel","lostpointercapture"])$("map").addEventListener(event,()=>{if(drag){drag=null;drawProperties()}});
$("map").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){const g=e.target.closest("[data-kind]");if(g){e.preventDefault();select(g.dataset.kind,Number(g.dataset.index))}}});
async function updatePreview(){try{const p=valid();sessionStorage.setItem(DRAFT_KEY,JSON.stringify(p));rendered=false;const token=++previewToken,frame=$("view");$("view-status").textContent="Đang dựng cảnh 3D…";frame.src="../worlds/village/index.html?editor=1"+(mode==="film"?"&film&capture&aspect=9:16":"")+"&revision="+token;const start=Date.now();const poll=()=>{if(token!==previewToken)return;const w=frame.contentWindow;try{if(w?.__lamchoi&&w.__papercraft?.ready&&new URL(w.location.href).searchParams.get("revision")===String(token)){rendered=true;$("view-status").textContent=mode==="film"?"Cảnh phim sẵn sàng · khẩu hình ước tính khi xem trước":"Game sẵn sàng · nhấn vào cảnh để điều khiển";status("Đã dựng bản nháp 3D");return}const err=w?.document.getElementById("error");if(err&&err.style.display==="block")throw Error(err.textContent)}catch(e){$("view-status").textContent="Lỗi: "+e.message;status(e.message,true);return}if(Date.now()-start>180000){$("view-status").textContent="Cảnh chưa sẵn sàng. Thử cập nhật lại.";return}setTimeout(poll,300)};setTimeout(poll,300)}catch(e){status(e.message,true)}}
for(const s of STYLES){const o=document.createElement('option');o.value=s.id;o.textContent=s.name;$('visual-style').append(o)}
$('visual-style').onchange=()=>{try{project=validateProject(applyStyle(project,$('visual-style').value));redraw();notify()}catch(e){status(e.message,true);redraw()}};
for(const w of WORLDS){const o=document.createElement("option");o.value=w.id;o.textContent=w.name;$("world-theme").append(o)}
$("world-theme").onchange=()=>{try{project=validateProject(applyWorld(project,$("world-theme").value));if(!visibleKind(selected.kind))selected={kind:"characters",i:0};redraw();notify()}catch(e){$("world-theme").value=project.world.theme;status(e.message,true)}};
$("preview").onclick=updatePreview;
$("add-action").onclick=addAction;
for(const k of ["game","film"])$(k).onclick=()=>{mode=k;rendered=false;$("game").classList.toggle("active",k==="game");$("film").classList.toggle("active",k==="film");$("view-status").textContent="Nhấn Cập nhật 3D cho chế độ "+k};
$("seek").onclick=()=>{try{if(mode!=="film"||!rendered)throw Error("Chọn Phim và cập nhật cảnh 3D trước");const h=$("view").contentWindow.__papercraft,t=Number($("time").value);h.restart();h.step(t);$("view-status").textContent="Khung hình tại "+t.toFixed(1)+" giây";status("Đã xem khung hình")}catch(e){status(e.message,true)}};
$("time").oninput=()=>{$("time-label").value=Number($("time").value).toFixed(1)+" s";drawTracks()};
$("title").onchange=()=>{project.title=$("title").value;notify()};
$("delete").onclick=()=>{if($("delete").hidden)return;if(selected.kind==="characters"&&(project.lines.some(l=>l.speaker===project.characters[selected.i].id)||project.actions.some(a=>a.actor===project.characters[selected.i].id)||project.game?.giver===project.characters[selected.i].id||project.emotions.some(e=>e.actor===project.characters[selected.i].id))){status("Đổi nhân vật của lời thoại, hành động hoặc nhiệm vụ trước khi xóa",true);return;}if(selected.kind==='lines'&&project.sound){delete project.sound.voices[project.lines[selected.i].id];}list(selected.kind).splice(selected.i,1);selected={kind:"pond",i:0};redraw();notify()};
function filterAssets(){const root=$("asset-type"),before=root.value,q=$("asset-search").value.trim().toLocaleLowerCase("vi");root.replaceChildren();for(const p of PROPS.filter(p=>(p.name+" "+p.category+" "+p.id).toLocaleLowerCase("vi").includes(q))){const o=document.createElement("option");o.value=p.id;o.textContent=p.category+" · "+p.name;root.append(o)}if([...root.options].some(o=>o.value===before))root.value=before;document.querySelector("[data-add=props]").disabled=!root.options.length;$("asset-count").textContent=root.options.length+"/"+PROPS.length+" tài nguyên"}
$("asset-search").oninput=filterAssets;filterAssets();
for(const b of document.querySelectorAll("[data-add]"))b.onclick=()=>add(b.dataset.add);
for(const [id,k]of [["add-shot","shots"],["add-walk","walk"],["add-line","lines"]])$(id).onclick=()=>add(k);
$("save").onclick=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(valid()));status("Đã lưu bản nháp trên trình duyệt này")}catch(e){status(e.message,true)}};
$("export").onclick=()=>{try{const a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(valid(),null,2)],{type:"application/json"}));a.href=url;a.download="lamchoi-village.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status("Đã xuất dự án JSON")}catch(e){status(e.message,true)}};
$("import").onclick=()=>$("file").click();
$("file").onchange=async()=>{try{const file=$("file").files[0];if(!file)return;if(file.size>100000)throw Error("Tệp dự án quá lớn");project=validateProject(JSON.parse(await file.text()));selected={kind:"pond",i:0};redraw();notify()}catch(e){status(e.message,true)}finally{$("file").value=""}};
$("reset").onclick=()=>{if(!confirm("Đưa bản nháp về mẫu gốc? Tệp đã xuất không bị ảnh hưởng."))return;project=clone(original);selected={kind:"houses",i:0};redraw();notify()};
try{const res=await fetch("../worlds/village/project.json");if(!res.ok)throw Error("Không tải được mẫu");original=validateProject(await res.json());project=clone(original);try{const saved=localStorage.getItem(SAVE_KEY);if(saved)project=validateProject(JSON.parse(saved))}catch(e){status("Bản lưu không hợp lệ; dùng mẫu gốc",true)}const handoff=sessionStorage.getItem(SCRIPT_HANDOFF);if(handoff){sessionStorage.removeItem(SCRIPT_HANDOFF);try{const h=JSON.parse(handoff);if(h.kind==="game")project=validateProject(h.project)}catch(e){status(e.message,true)}}redraw();status("Sẵn sàng · chỉnh sửa rồi cập nhật 3D");}catch(e){status(e.message,true)}

connectDirector({getProject:()=>valid(),commit:director=>{project=validateProject({...project,director});redraw();notify()},status});
connectSound({getProject:()=>valid(),commit:sound=>{project=validateProject({...project,sound});redraw();notify()},status});
connectEmotions({getProject:()=>valid(),commit:emotions=>{const cinema={...project.cinema,motion:emotions.length&&project.cinema.motion==='classic'?'natural':project.cinema.motion};project=validateProject({...project,cinema,emotions});redraw();notify()},status});
connectInteractions({getProject:()=>valid(),commit:interactions=>{project=validateProject({...project,interactions});redraw();notify()},status});
connectGame({getProject:()=>valid(),commit:game=>{project=validateProject({...project,game});redraw();notify()},status});
connectExport({getProject:()=>valid(),getLine:()=>{if(selected.kind!=="lines")throw Error("Chọn một lời thoại trên timeline trước khi nghe thử");const l=project.lines[selected.i],c=project.characters.find(c=>c.id===l.speaker);return {voice:c.voice,say:l.say}}});
