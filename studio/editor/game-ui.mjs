import {defaultGame,validateGame} from './game.mjs';
const $=id=>document.getElementById(id);
export function connectGame({getProject,commit,status}){
 let draft=null;
 const dialog=$("game-dialog");
 function field(label,type,value,fn,attrs={}){
  const l=document.createElement("label"),i=document.createElement(type==="select"?"select":"input");l.textContent=label;
  if(type==="select"){for(const [id,name] of attrs.options){const o=document.createElement("option");o.value=id;o.textContent=name;i.append(o)}}
  else{i.type=type;for(const [k,v] of Object.entries(attrs))i.setAttribute(k,v)}
  i.value=value;i.onchange=()=>fn(type==="number"?i.valueAsNumber:i.value);l.append(i);return l;
 }
 function render(){
  const root=$("game-fields");root.replaceChildren();
  const enabled=$("game-enabled");enabled.checked=!!draft;
  if(!draft)return;
  const characters=getProject().characters;
  for(const [key,label,max] of [["title","Tên nhiệm vụ",80],["intro","Lời giao nhiệm vụ",250],["success","Lời hoàn thành",250]])root.append(field(label,"text",draft[key],v=>draft[key]=v,{maxlength:max}));
  root.append(field("Người giao nhiệm vụ","select",draft.giver,v=>draft.giver=v,{options:characters.filter(c=>c.id!=="an").map(c=>[c.id,c.name])}));
  root.append(field("Giới hạn thời gian (0 = không giới hạn)","number",draft.seconds,v=>draft.seconds=v,{min:0,max:600,step:1}));
  root.append(field("Điểm thưởng hoàn thành","number",draft.reward,v=>draft.reward=v,{min:0,max:1000,step:1}));
  const h=document.createElement("h3");h.textContent="Vật phẩm cần tìm";root.append(h);
  draft.items.forEach((a,i)=>{
   const box=document.createElement("div");box.className="quest-item";
   box.append(field("Tên","text",a.name,v=>a.name=v,{maxlength:40}),field("Loại","select",a.kind,v=>a.kind=v,{options:[["star","Ngôi sao"],["book","Cuốn sách"],["flower","Bông hoa"]]}));
   for(const [key,min,max] of [["x",-22,22],["z",-25,17],["points",1,100]])box.append(field(key==="points"?"Điểm":key.toUpperCase(),"number",a[key],v=>a[key]=v,{min,max,step:key==="points"?1:.1}));
   const b=document.createElement("button");b.textContent="Xóa";b.disabled=draft.items.length===1;b.onclick=()=>{draft.items.splice(i,1);render()};box.append(b);root.append(box)
  });
  const add=document.createElement("button");add.textContent="+ Vật phẩm";add.disabled=draft.items.length>=12;add.onclick=()=>{const c=characters[0];draft.items.push({id:"item-"+crypto.randomUUID().replaceAll("-",""),name:"Ngôi sao",kind:"star",x:c.x,z:c.z,points:10});render()};root.append(add)
 }
 $("edit-game").onclick=()=>{try{const p=getProject();draft=p.game?structuredClone(p.game):null;$("game-error").textContent="";render();dialog.showModal()}catch(e){status(e.message,true)}};
 $("game-enabled").onchange=()=>{draft=$("game-enabled").checked?defaultGame(getProject().characters):null;render()};
 $("game-apply").onclick=()=>{try{const p=getProject(),game=validateGame(draft,p.characters);commit(game);dialog.close()}catch(e){$("game-error").textContent=e.message}};
 $("game-close").onclick=()=>dialog.close();
}
