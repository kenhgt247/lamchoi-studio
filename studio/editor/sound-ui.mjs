import {AMBIENCES,EFFECTS,DEFAULT_VOICE} from './sound-design.mjs';
const $=id=>document.getElementById(id);
export function connectSound({getProject,commit,status}){
 let draft=null,lines=[];
 const dlg=$('sound-dialog');
 function field(label,value,attrs,change,options=null){
  const l=document.createElement('label');l.textContent=label;const el=document.createElement(options?'select':'input');
  if(options){for(const [v,t] of options){const o=document.createElement('option');o.value=v;o.textContent=t;el.append(o)}}else{el.type='number';for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)}
  el.value=value;el.onchange=()=>change(options?el.value:el.valueAsNumber);l.append(el);return l
 }
 function numeric(label,value,min,max,step,change){return field(label,value,{min,max,step},change)}
 function draw(){
  const b=$('sound-background');b.replaceChildren(numeric('Nhạc nền',draft.music,0,1,.1,v=>draft.music=v),field('Môi trường',draft.ambience.kind,{},v=>draft.ambience.kind=v,AMBIENCES),numeric('Âm môi trường',draft.ambience.gain,0,1,.1,v=>draft.ambience.gain=v));
  const vr=$('sound-voices');vr.replaceChildren();
  for(const l of lines){
   const r=draft.voices[l.id]??{...DEFAULT_VOICE};
   const row=document.createElement('div');row.className='sound-row';
   const desc=document.createElement('span');desc.textContent=l.at.toFixed(1)+'s · '+l.show;row.append(desc);
   const set=(k,v)=>{r[k]=v;Object.defineProperty(draft.voices,l.id,{value:r,enumerable:true,configurable:true,writable:true})};
   row.append(numeric('Tốc độ',r.rate,.8,1.25,.05,v=>set('rate',v)),numeric('Cao độ',r.pitch,-3,3,.5,v=>set('pitch',v)),numeric('Âm lượng',r.gain,.5,1.5,.1,v=>set('gain',v)));vr.append(row)
  }
  const er=$('sound-effects');er.replaceChildren();
  draft.effects.forEach((e,i)=>{
   const row=document.createElement('div');row.className='sound-row';
   row.append(field('Hiệu ứng',e.kind,{},v=>e.kind=v,EFFECTS),numeric('Giây',e.at,0,19.8,.1,v=>e.at=v),numeric('Dài',e.length,.2,3,.1,v=>e.length=v),numeric('Âm lượng',e.gain,0,1,.1,v=>e.gain=v));
   const del=document.createElement('button');del.textContent='Xóa';del.onclick=()=>{draft.effects.splice(i,1);draw()};row.append(del);er.append(row)
  });$('sound-add').disabled=draft.effects.length>=24
 }
 $('edit-sound').onclick=()=>{try{const p=getProject();lines=p.lines;draft=structuredClone(p.sound??{music:1,ambience:{kind:'none',gain:0},voices:{},effects:[]});$('sound-enabled').checked=!!p.sound;$('sound-error').textContent='';draw();dlg.showModal()}catch(e){status(e.message,true)}};
 $('sound-add').onclick=()=>{draft.effects.push({id:'s-'+crypto.randomUUID().replaceAll('-',''),kind:'chime',at:Math.min(19,Number($('time').value)||0),length:.8,gain:.5});draw()};
 $('sound-apply').onclick=()=>{try{commit($('sound-enabled').checked?draft:null);dlg.close()}catch(e){$('sound-error').textContent=e.message}};
 $('sound-close').onclick=()=>dlg.close();
}
