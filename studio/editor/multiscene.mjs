import {validateProject} from './project.mjs';
export const FORMAT="lamchoi-multiscene-v1";
export const SAVE="lamchoi.multiscene.v1";
const title=(v)=>{if(typeof v!=="string"||!v.trim()||v.length>80)throw Error("Tên phải dài 1–80 ký tự");return v.trim()};
export function validateMovie(m){
 if(!m||m.format!==FORMAT||!Array.isArray(m.scenes)||m.scenes.length<1||m.scenes.length>6)throw Error("Cần 1–6 phân cảnh hợp lệ");
 const ids=new Set(),cast=new Map();
 const scenes=m.scenes.map((s,i)=>{
  if(!s||typeof s.id!=="string"||!/^[a-z0-9_-]{1,40}$/.test(s.id)||ids.has(s.id))throw Error("ID phân cảnh trùng hoặc sai");
  ids.add(s.id);
  if(!["cut","fade"].includes(s.transition))throw Error("Kiểu chuyển cảnh không hợp lệ");
  const project=validateProject(s.project);
  for(const c of project.characters){
   const appearance=JSON.stringify([c.name,c.voice,c.model,c.jacket,c.hat,c.trousers,c.scale,c.appearance]);
   if(cast.has(c.id)&&cast.get(c.id)!==appearance)throw Error("Nhân vật "+c.name+" không nhất quán về tên, giọng hoặc trang phục giữa các cảnh");
   cast.set(c.id,appearance);
  }
  return {id:s.id,title:title(s.title),transition:i===0?"cut":s.transition,project};
 });
 return {format:FORMAT,title:title(m.title),scenes};
}
export function moveScene(m,i,delta){
 const j=i+delta;
 if(i<0||i>=m.scenes.length||j<0||j>=m.scenes.length)return m;
 [m.scenes[i],m.scenes[j]]=[m.scenes[j],m.scenes[i]];
 return m;
}
