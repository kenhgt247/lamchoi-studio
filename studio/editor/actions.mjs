// Deterministic clip evaluation shared by the editor and film renderer.
// The legacy hero walk remains active only when that actor has no action clips.
export const ACTIONS=[
 {id:"walk",name:"Đi bộ",moving:true},
 {id:"run",name:"Chạy",moving:true},
 {id:"wave",name:"Vẫy tay"},
 {id:"bow",name:"Cúi chào"},
 {id:"jump",name:"Nhảy"},
 {id:"sit",name:"Ngồi dưới đất"},
 {id:"work",name:"Làm việc"}
];
export const actionById=new Map(ACTIONS.map(a=>[a.id,a]));
const num=(v,lo,hi,label)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<lo||v>hi)throw Error(label+" không hợp lệ");return v};
const clamp=v=>Math.min(1,Math.max(0,v));
const smooth=v=>{const u=clamp(v);return u*u*(3-2*u)};
export function validateActions(input,characters,duration=20){
 if(!Array.isArray(input)||input.length>32)throw Error("Tối đa 32 hành động trong cảnh");
 const ids=new Set(),actors=new Map(characters.map(c=>[c.id,c]));
 const actions=input.map(a=>{
  if(!a||typeof a.id!=="string"||!/^[a-z0-9_-]{1,40}$/.test(a.id)||ids.has(a.id)||!actors.has(a.actor)||!actionById.has(a.type))throw Error("Hành động, ID hoặc nhân vật không hợp lệ");
  ids.add(a.id);
  const at=num(a.at,0,duration-.3,"Bắt đầu"),length=num(a.length,.3,duration-at+1e-8,"Thời lượng");
  const yaw=num(a.yaw??0,-180,180,"Góc nhìn");
  const r={id:a.id,actor:a.actor,type:a.type,at,length,yaw};
  if(actionById.get(a.type).moving){r.x=num(a.x,-22,22,"Đích X");r.z=num(a.z,-25,17,"Đích Z")}
  return r;
 }).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
 for(const c of characters){
  let end=0,x=c.x,z=c.z;
  for(const a of actions.filter(a=>a.actor===c.id)){
   if(a.at<end-1e-8)throw Error("Hai hành động của "+c.name+" bị chồng thời gian");
   end=a.at+a.length;
   if(actionById.get(a.type).moving){
    const d=Math.hypot(a.x-x,a.z-z);
    // Smooth interpolation peaks at 1.5x average speed.
    if(d*1.5/a.length>(a.type==="run"?10:5))throw Error("Đích quá xa hoặc thời lượng quá ngắn: "+c.name);
    x=a.x;z=a.z;
   }
  }
 }
 return actions;
}
export function actionAt(actions,c,t){
 const clips=actions.filter(a=>a.actor===c.id);
 if(!clips.length)return null;
 let x=c.x,z=c.z,yaw=c.id==="ba"?-.4:0,walked=0;
 for(const a of clips){
  if(t<a.at)return {type:"idle",x,z,yaw,walked,gait:0,weight:0,u:0};
  const moving=actionById.get(a.type).moving,dx=moving?a.x-x:0,dz=moving?a.z-z:0,d=Math.hypot(dx,dz);
  const direction=moving&&d>1e-8?Math.atan2(dx,dz):a.yaw*Math.PI/180;
  if(t<a.at+a.length){
   const u=clamp((t-a.at)/a.length),k=smooth(u);
   const blend=Math.min(.25,a.length/3);
   const weight=smooth((t-a.at)/blend)*smooth((a.at+a.length-t)/blend);
   const gait=moving&&d>1e-8?Math.min(a.type==="run"?1.9:1.15,(d/a.length)*.65)*weight:0;
   return {type:a.type,x:x+dx*k,z:z+dz*k,yaw:direction,walked:walked+d*k,gait,weight,u,elapsed:t-a.at};
  }
  if(moving){x=a.x;z=a.z;walked+=d}
  yaw=direction;
 }
 return {type:"idle",x,z,yaw,walked,gait:0,weight:0,u:0};
}
