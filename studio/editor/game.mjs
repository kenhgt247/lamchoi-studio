// Data-driven, deterministic quest state. No code evaluation or network requests.
const text=(s,max,n)=>{if(typeof s!=="string"||!s.trim()||s.length>max)throw Error(n+" không hợp lệ");return s.trim()};
const num=(v,min,max,n)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max)throw Error(n+" không hợp lệ");return v};
export function validateGame(g,characters){
 if(g==null)return null;
 if(typeof g!=="object"||Array.isArray(g)||!Array.isArray(g.items)||g.items.length<1||g.items.length>12)throw Error("Game cần 1–12 vật phẩm");
 const giver=characters.find(c=>c.id===g.giver&&c.id!=="an");if(!giver)throw Error("Chọn nhân vật giao nhiệm vụ khác An");
 const ids=new Set();
 const items=g.items.map(a=>{
  if(!a||typeof a.id!=="string"||!/^[a-z0-9_-]{1,40}$/.test(a.id)||ids.has(a.id))throw Error("ID vật phẩm không hợp lệ");
  ids.add(a.id);
  if(!["star","book","flower"].includes(a.kind))throw Error("Loại vật phẩm không hợp lệ");
  const points=num(a.points,1,100,"Điểm");if(!Number.isInteger(points))throw Error("Điểm phải là số nguyên");
  return {id:a.id,name:text(a.name,40,"Tên vật phẩm"),kind:a.kind,x:num(a.x,-22,22,"X"),z:num(a.z,-25,17,"Z"),points};
 });
 const seconds=num(g.seconds,0,600,"Thời gian");if(!Number.isInteger(seconds)||seconds>0&&seconds<15)throw Error("Thời gian phải bằng 0 hoặc từ 15–600 giây");
 const reward=num(g.reward,0,1000,"Thưởng");if(!Number.isInteger(reward))throw Error("Thưởng phải là số nguyên");
 return {title:text(g.title,80,"Tên nhiệm vụ"),intro:text(g.intro,250,"Lời giao nhiệm vụ"),success:text(g.success,250,"Lời hoàn thành"),giver:giver.id,seconds,reward,items};
}
export function defaultGame(characters){
 const c=characters[0],n=characters[1];
 const z=Math.max(-23,Math.min(15,c.z));
 return {title:"Tìm quà cho bà",intro:"Tìm đủ vật phẩm rồi trở lại gặp bà nhé!",success:"Giỏi lắm! Cháu đã hoàn thành nhiệm vụ.",giver:n.id,seconds:90,reward:50,items:[{id:"item-1",name:"Ngôi sao",kind:"star",x:c.x,z:z-2,points:10},{id:"item-2",name:"Cuốn sách",kind:"book",x:Math.max(-21,Math.min(21,c.x+2)),z:z-4,points:20},{id:"item-3",name:"Bông hoa",kind:"flower",x:Math.max(-21,Math.min(21,c.x-2)),z:z-6,points:30}]};
}
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
export function createQuest(game){
 let started=null,status="ready",score=0,collected=new Set(),message=game.intro,now=0;
 function snapshot(){return {status,score,collected:[...collected],total:game.items.length,remaining:game.seconds?Math.max(0,Math.ceil(game.seconds-(started===null?0:now-started))):null,message}}
 function tick(t){if(!Number.isFinite(t))return snapshot();now=Math.max(now,t);if(status==="playing"&&game.seconds&&now-started>=game.seconds){status="lost";message="Hết giờ! Chơi lại để thử lần nữa."}return snapshot()}
 function start(t=0){tick(t);if(status==="ready"){started=now;status="playing";message=game.intro}return snapshot()}
 function interact(player,npc,t=now){
  tick(t);if(status!=="playing")return snapshot();
  const item=game.items.filter(a=>!collected.has(a.id)&&dist(player,a)<=1.7).sort((a,b)=>dist(player,a)-dist(player,b))[0];
  if(item){collected.add(item.id);score+=item.points;message="Đã nhặt "+item.name+" · +"+item.points+" điểm";if(collected.size===game.items.length)message+=". Hãy gặp người giao nhiệm vụ!";return snapshot()}
  if(dist(player,npc)<=3.2){
   if(collected.size===game.items.length){status="won";score+=game.reward;message=game.success}
   else message=game.intro+" ("+collected.size+"/"+game.items.length+")";
  }else message="Tiến gần vật phẩm hoặc nhân vật rồi nhấn E.";
  return snapshot()
 }
 function reset(){started=null;now=0;status="ready";score=0;collected=new Set();message=game.intro;return snapshot()}
 function nearby(player,npc){return game.items.some(a=>!collected.has(a.id)&&dist(player,a)<=1.7)||dist(player,npc)<=3.2}
 return {snapshot,tick,start,interact,reset,nearby};
}
