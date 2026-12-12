import {STYLES,PACES,KINDS,planDirector} from './director.mjs';
const $=id=>document.getElementById(id);
export function connectDirector({getProject,commit,status}){
 let p=null;
 function options(el,rows){el.replaceChildren();for(const [v,n] of rows){const o=document.createElement('option');o.value=v;o.textContent=n;el.append(o)}}
 options($('director-style'),STYLES);options($('director-pace'),PACES);
 const dlg=$('director-dialog');
 const cfg=()=>$('director-enabled').checked?{style:$('director-style').value,pace:$('director-pace').value,reactions:$('director-reactions').checked}:null;
 function draw(){
  const root=$('director-plan');root.replaceChildren();
  const settings=cfg();
  if(!settings){root.textContent='Dùng các mốc camera thủ công đã lưu.';return}
  for(const s of planDirector(p,settings)){
   const row=document.createElement('div');row.className='director-row';
   const t=document.createElement('b');t.textContent=s.at.toFixed(1)+'–'+s.end.toFixed(1)+'s';
   const name=document.createElement('span');name.textContent=KINDS[s.kind]+' · '+s.reason;
   row.append(t,name);root.append(row)
  }
 }
 $('edit-director').onclick=()=>{try{p=getProject();const d=p.director??{style:'story',pace:'normal',reactions:true};$('director-enabled').checked=!!p.director;$('director-style').value=d.style;$('director-pace').value=d.pace;$('director-reactions').checked=d.reactions;$('director-error').textContent='';draw();dlg.showModal()}catch(e){status(e.message,true)}};
 for(const id of ['director-enabled','director-style','director-pace','director-reactions'])$(id).onchange=draw;
 $('director-close').onclick=()=>dlg.close();
 $('director-apply').onclick=()=>{try{commit(cfg());dlg.close()}catch(e){$('director-error').textContent=e.message}};
}
