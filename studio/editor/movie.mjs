import {SCRIPT_HANDOFF} from './script.mjs';
import {validateMovie,moveScene,SAVE} from './multiscene.mjs';
import {validateProject,DRAFT_KEY} from './project.mjs';
import {connectExport} from './export.mjs';
const $=id=>document.getElementById(id),copy=x=>JSON.parse(JSON.stringify(x));
let movie,base,index=0,revision=0;
const current=()=>movie.scenes[index];
function status(t){$("status").textContent=t}
function safe(fn){try{fn()}catch(e){status(e.message)}}
function commit(m,next=index){movie=validateMovie(m);index=Math.min(Math.max(0,next),movie.scenes.length-1);draw();status("Bản nháp đã thay đổi")}
function button(text,fn,cls=""){const b=document.createElement("button");b.textContent=text;b.className=cls;b.onclick=fn;return b}
function download(data,name){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function select(i){index=i;draw();$("preview-status").textContent="Đã chọn cảnh · nhấn Xem 3D"}
function change(fn){safe(()=>{const m=copy(movie);fn(m.scenes[index],m);commit(m)})}
function draw(){
 $("movie-title").value=movie.title;$("duration").textContent=movie.scenes.length*20+" giây";
 $("scene-heading").textContent="Cảnh "+(index+1)+" · "+current().title;
 $("scene-title").value=current().title;$("transition").value=current().transition;$("transition").disabled=index===0;
 $("up").disabled=index===0;$("down").disabled=index===movie.scenes.length-1;$("remove").disabled=movie.scenes.length===1;
 $("add").disabled=$("add-file").disabled=$("duplicate").disabled=movie.scenes.length===6;
 const list=$("scene-list"),track=$("movie-track");list.replaceChildren();track.replaceChildren();
 movie.scenes.forEach((s,i)=>{const b=button((i+1)+". "+s.title,()=>select(i),"scene-card"+(i===index?" active":""));const small=document.createElement("small");small.textContent=(i*20)+"–"+((i+1)*20)+"s · "+(s.transition==="fade"?"Mờ qua đen":"Cắt");b.append(small);list.append(b);track.append(button((i*20)+"s · "+s.title,()=>select(i),i===index?"active":""))});
 const root=$("dialogues");root.replaceChildren();current().project.lines.forEach((l,i)=>{
 const d=document.createElement("div");d.className="dialogue";const cap=document.createElement("small");cap.textContent=l.at+"s · "+current().project.characters.find(c=>c.id===l.speaker).name;d.append(cap);
 const say=document.createElement("textarea");say.value=l.say;say.maxLength=250;say.setAttribute("aria-label","Lời thoại "+(i+1));say.onchange=()=>change(s=>{const x=s.project.lines[i];x.say=say.value;x.show=s.project.characters.find(c=>c.id===x.speaker).name+": "+say.value});d.append(say);const gesture=document.createElement("select");gesture.setAttribute("aria-label","Cử chỉ lời thoại "+(i+1));for(const [id,name] of [["talk","Nói chuyện"],["wave","Vẫy tay"],["calm","Nhẹ nhàng"],["none","Không cử chỉ tay"]]){const o=document.createElement("option");o.value=id;o.textContent=name;gesture.append(o)}gesture.value=l.gesture;gesture.onchange=()=>change(s=>s.project.lines[i].gesture=gesture.value);d.append(gesture);root.append(d)
 });
}
function addScene(p){safe(()=>{const m=copy(movie);m.scenes.push({id:"scene-"+crypto.randomUUID().replaceAll("-",""),title:p.title,transition:"fade",project:p});commit(m,m.scenes.length-1)})}
async function file(input,fn){try{const f=input.files[0];if(!f)return;if(f.size>100000)throw Error("Tệp quá lớn");fn(JSON.parse(await f.text()))}catch(e){status(e.message)}finally{input.value=""}}
$("movie-title").onchange=()=>change((s,m)=>m.title=$("movie-title").value);
$("scene-title").onchange=()=>change(s=>s.title=$("scene-title").value);
$("transition").onchange=()=>change(s=>s.transition=$("transition").value);
$("up").onclick=()=>safe(()=>commit(moveScene(copy(movie),index,-1),index-1));
$("down").onclick=()=>safe(()=>commit(moveScene(copy(movie),index,1),index+1));
$("duplicate").onclick=()=>addScene(copy(current().project));
$("add").onclick=()=>addScene(copy(base.scenes[0].project));
$("remove").onclick=()=>safe(()=>{if(movie.scenes.length===1||!confirm("Xóa cảnh đã chọn khỏi phim?"))return;const m=copy(movie);m.scenes.splice(index,1);commit(m,index)});
$("save").onclick=()=>safe(()=>{localStorage.setItem(SAVE,JSON.stringify(validateMovie(movie)));status("Đã lưu trên máy")});
$("load").onclick=()=>$("movie-file").click();$("movie-file").onchange=()=>file($("movie-file"),m=>commit(m,0));
$("add-file").onclick=()=>$("scene-file").click();$("scene-file").onchange=()=>file($("scene-file"),p=>addScene(validateProject(p)));
$("replace-scene").onclick=()=>$("replace-file").click();$("replace-file").onchange=()=>file($("replace-file"),p=>change(s=>s.project=validateProject(p)));
$("export-json").onclick=()=>safe(()=>download(validateMovie(movie),"lamchoi-movie.json"));
$("export-scene").onclick=()=>safe(()=>download(validateProject(current().project),"lamchoi-scene.json"));
$("preview").onclick=()=>safe(()=>{sessionStorage.setItem(DRAFT_KEY,JSON.stringify(validateProject(current().project)));$("scene-preview").src="../worlds/village/index.html?editor=1&film&aspect=9:16&revision="+(++revision);$("preview-status").textContent="Xem 3D cảnh "+(index+1)+" · khẩu hình ước tính, chưa có âm thanh"});
try{const res=await fetch("./multiscene-sample.json");if(!res.ok)throw Error("Không tải được phim mẫu");base=validateMovie(await res.json());movie=copy(base);try{const saved=localStorage.getItem(SAVE);if(saved)movie=validateMovie(JSON.parse(saved))}catch(e){status("Bản lưu không hợp lệ; dùng mẫu gốc")}const handoff=sessionStorage.getItem(SCRIPT_HANDOFF);if(handoff){sessionStorage.removeItem(SCRIPT_HANDOFF);try{const h=JSON.parse(handoff);if(h.kind==="film")movie=validateMovie(h.project)}catch(e){status(e.message)}}draw();status("Sẵn sàng · "+movie.scenes.length+" cảnh")}catch(e){status(e.message)}
connectExport({getProject:()=>validateMovie(movie),getLine:()=>{throw Error("Nghe thử lời trong World Editor")}});
