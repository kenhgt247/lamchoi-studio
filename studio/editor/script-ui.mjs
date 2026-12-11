import {compileScript,SCRIPT_HANDOFF} from './script.mjs';
import {DRAFT_KEY} from './project.mjs';
import {connectExport} from './export.mjs';
import {CHARACTERS,PROPS} from './assets.mjs';
import {VOICES} from './voices.mjs';
const $=id=>document.getElementById(id);
let templates,result=null,revision=0;
function status(t){$('script-status').textContent=t}
function clear(){result=null;$('summary').textContent='';$('scenes').replaceChildren();$('script-preview').removeAttribute('src');for(const id of ['export-project','open-editor','film-export'])$(id).disabled=true}
function preview(p,film){
 sessionStorage.setItem(DRAFT_KEY,JSON.stringify(p));$('script-preview').src='../worlds/village/index.html?editor=1'+(film?'&film&aspect=9:16':'')+'&revision='+(++revision);
 status(film?'Xem trước 3D, chưa có giọng đọc.':'Bắt đầu và chơi bằng WASD / E trong khung 3D.');
}
function draw(){
 const {kind,project,summary}=result,film=kind==='film';
 $('summary').textContent=film?summary.scenes+' cảnh · '+summary.duration+'s · '+summary.lines+' lời thoại':summary.items+' vật phẩm · '+summary.score+' điểm';
 $('export-project').disabled=$('open-editor').disabled=false;$('film-export').disabled=!film;
 const row=$('scenes');row.replaceChildren();row.className='scene-choice';
 if(film){project.scenes.forEach((s,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+s.title;b.onclick=()=>preview(s.project,true);row.append(b)});preview(project.scenes[0].project,true)}
 else preview(project,false);
}
async function load(name){try{const r=await fetch('./script-'+name+'.txt');if(!r.ok)throw Error('Không tải được mẫu');$('script-source').value=await r.text();clear();$('compile-error').textContent='';status('Đã nạp mẫu. Nhấn Tạo dự án.')}catch(e){status(e.message)}}
$('film-template').onclick=()=>load('film');$('game-template').onclick=()=>load('game');
$('script-source').oninput=()=>{clear();status('Kịch bản đã đổi. Tạo lại dự án.')};
$('compile').onclick=()=>{clear();try{result=compileScript($('script-source').value,templates);$('compile-error').textContent='';draw()}catch(e){$('compile-error').textContent=e.message}};
$('export-project').onclick=()=>{if(!result)return;const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(result.project,null,2)],{type:'application/json'}));a.href=u;a.download=result.kind==='film'?'lamchoi-script-film.json':'lamchoi-script-game.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('open-editor').onclick=()=>{if(!result)return;sessionStorage.setItem(SCRIPT_HANDOFF,JSON.stringify(result));location.href=result.kind==='film'?'movie.html':'index.html'};
$('catalog').textContent='Nhân vật: '+CHARACTERS.map(c=>c.id+' = '+c.name).join(' · ')+' | Đạo cụ: '+PROPS.map(p=>p.id+' = '+p.name).join(' · ')+' | Giọng: '+VOICES.map(v=>v.id).join(', ');
connectExport({getProject:()=>{if(result?.kind!=='film')throw Error('Tạo dự án phim trước');return result.project},getLine:()=>{throw Error('Nghe thử trong World Editor')}});
try{const r=await fetch('./script-templates.json');if(!r.ok)throw Error('Thiếu thư viện bối cảnh');templates=await r.json();await load('film')}catch(e){$('compile').disabled=true;status(e.message)}
