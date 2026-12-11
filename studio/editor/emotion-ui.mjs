import {EMOTIONS} from './emotions.mjs';
const $=id=>document.getElementById(id);
export function connectEmotions({getProject,commit,status}){
 let rows=[],actors=[];
 const dialog=$('emotion-dialog'),root=$('emotion-rows');
 function field(name,type,value,attrs,onchange){
  const l=document.createElement('label');l.textContent=name;
  const el=document.createElement(type==='select'?'select':'input');
  if(type==='select'){for(const [v,t] of attrs){const o=document.createElement('option');o.value=v;o.textContent=t;el.append(o)}}
  else{el.type='number';for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)}
  el.value=value;el.onchange=()=>onchange(type==='select'?el.value:el.valueAsNumber);l.append(el);return l
 }
 function draw(){
  root.replaceChildren();
  rows.forEach((r,i)=>{
   const row=document.createElement('div');row.className='emotion-row';
   row.append(field('Nhân vật','select',r.actor,actors.map(c=>[c.id,c.name]),v=>r.actor=v),
    field('Giây','number',r.at,{min:0,max:20,step:.1},v=>r.at=v),
    field('Cảm xúc','select',r.emotion,EMOTIONS.map(e=>[e.id,e.name]),v=>r.emotion=v),
    field('Cường độ','number',r.intensity,{min:0,max:1,step:.1},v=>r.intensity=v),
    field('Ánh mắt','number',r.gaze,{min:-1,max:1,step:.1},v=>r.gaze=v));
   const del=document.createElement('button');del.textContent='Xóa';del.onclick=()=>{rows.splice(i,1);draw()};row.append(del);root.append(row)
  });
  $('emotion-add').disabled=rows.length>=32;
 }
 $('edit-emotions').onclick=()=>{try{const p=getProject();actors=p.characters;rows=structuredClone(p.emotions);$('emotion-error').textContent='';draw();dialog.showModal()}catch(e){status(e.message,true)}};
 $('emotion-add').onclick=()=>{const actor=actors[0].id;const used=new Set(rows.filter(r=>r.actor===actor).map(r=>r.at));let at=Number($('time').value)||0;while(used.has(at)&&at<20)at=Math.min(20,Math.round((at+.1)*10)/10);rows.push({id:'e-'+crypto.randomUUID().replaceAll('-',''),actor,at,emotion:'happy',intensity:1,gaze:0});draw()};
 $('emotion-apply').onclick=()=>{try{commit(rows);dialog.close()}catch(e){$('emotion-error').textContent=e.message}};
 $('emotion-close').onclick=()=>dialog.close();
}
