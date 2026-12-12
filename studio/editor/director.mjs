// Rule-based, deterministic cinematography. No external inference.
import {actorPosition,interactionAt} from './interactions.mjs';
export const STYLES=[['dialogue','Hội thoại'],['story','Kể chuyện'],['flow','Êm dịu']];
export const PACES=[['calm','Chậm'],['normal','Vừa'],['quick','Nhanh']];
export const KINDS={wide:'Toàn cảnh',medium:'Trung cảnh',close:'Cận cảnh',pair:'Hai người',detail:'Chi tiết tương tác',reaction:'Phản ứng'};
const holds={calm:3.4,normal:2.3,quick:1.5};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const snap=x=>Math.round(x*30)/30;
export function validateDirector(v){
 if(v==null)return null;
 if(typeof v!=='object'||Array.isArray(v)||!STYLES.some(x=>x[0]===v.style)||!PACES.some(x=>x[0]===v.pace)||typeof v.reactions!=='boolean')throw Error('Thiết lập đạo diễn không hợp lệ');
 return{style:v.style,pace:v.pace,reactions:v.reactions};
}
function estimateEnd(p,l,i){
 const next=p.lines[i+1]?.at??p.duration;
 const rate=p.sound?.voices?.[l.id]?.rate??1;
 return Math.min(next-.35,l.at+clamp(l.say.trim().split(/\s+/).length*.38/rate+.4,1.1,4.5));
}
export function planDirector(p,cfg=p.director){
 if(!cfg)return [];
 const min=holds[cfg.pace]*(cfg.style==='flow'?1.3:1),all=p.characters.map(c=>c.id),c=[];
 const add=(at,kind,actors,reason,priority,extra={})=>{
  at=snap(clamp(at,min,p.duration-min));
  c.push({at,kind,actors,reason,priority,...extra});
 };
 const first={at:0,kind:'wide',actors:all,reason:'Mở cảnh',priority:10};
 p.lines.forEach((l,i)=>{
  const close=cfg.style==='dialogue'||(cfg.style==='story'&&i%2===1);
  add(l.at-.2,close?'close':'medium',[l.speaker],'Lời thoại: '+p.characters.find(x=>x.id===l.speaker).name,4);
  const end=estimateEnd(p,l,i),next=p.lines[i+1]?.at??p.duration;
  if(cfg.reactions&&next-end>min+.55){
   const listener=p.characters.find(x=>x.id!==l.speaker);
   if(listener)add(end+.18,'reaction',[listener.id],'Phản ứng của '+listener.name,2);
  }
 });
 for(const e of p.interactions?.events??[]){
  const actors=e.type==='give'?[e.actor,e.to]:[e.actor];
  add(e.at-.1,e.type==='give'?'pair':'detail',actors,e.type==='give'?'Trao vật':e.type==='pickup'?'Nhặt vật':'Đặt vật',6,{point:[e.x,e.y,e.z],event:e.id});
 }
 for(const s of p.interactions?.seats??[])add(s.at-.1,'medium',[s.actor],'Ngồi ghế',5);
 if(cfg.style!=='dialogue'){
  for(const a of p.actions)if(a.length>=min&&['walk','run','jump','work','sit'].includes(a.type))add(a.at,'medium',[a.actor],'Hành động: '+a.type,3);
 }
 add(p.duration-Math.max(2.8,min),'wide',all,'Kết cảnh',7);
 // Highest-priority story beats win when two starts conflict. Opening always retained.
 const chosen=[first];
 for(const x of c.sort((a,b)=>b.priority-a.priority||a.at-b.at||a.kind.localeCompare(b.kind))){
  if(chosen.every(y=>Math.abs(x.at-y.at)>=min-1e-7))chosen.push(x);
 }
 return chosen.sort((a,b)=>a.at-b.at).map((s,i,a)=>({...s,end:a[i+1]?.at??p.duration}));
}
export function shotAt(plan,t){
 if(!plan.length)return null;
 return plan.filter(s=>s.at<=t+1e-7).at(-1)??plan[0];
}
function subject(p,id,t){
 const c=p.characters.find(x=>x.id===id),pos=actorPosition(p,c,t);
 const seat=p.interactions?interactionAt(p.interactions,t).seats[id]:null;
 let x=pos.x,z=pos.z,y=2.25*c.scale;
 if(seat){const b=p.world.props.find(q=>q.id===seat.bench);const w=seat.weight;x+=(b.x+.13*b.scale*Math.sin(b.yaw)-x)*w;z+=(b.z+.13*b.scale*Math.cos(b.yaw)-z)*w;y+=(.83*b.scale+1.30*c.scale-y)*w}
 return{x,y,z,scale:c.scale};
}
export function directorCamera(p,plan,t){
 const s=shotAt(plan,t);if(!s)return null;
 const v=s.actors.map(id=>subject(p,id,t));
 const center=v.reduce((a,b)=>[a[0]+b.x/v.length,a[1]+b.y/v.length,a[2]+b.z/v.length],[0,0,0]);
 const span=Math.max(...v.map(q=>Math.hypot(q.x-center[0],q.z-center[2])),0),scale=Math.max(...v.map(q=>q.scale));
 const u=smooth((t-s.at)/Math.max(.1,s.end-s.at)),push=p.director.style==='flow'?0:1;
 let target=center,dist=14*scale,pitch=17,azim=0;
 const idx=p.characters.findIndex(c=>c.id===s.actors[0]);
 const side=idx%2===0?-1:1;
 switch(s.kind){
 case 'wide':target=[center[0],1.5*scale,center[2]];dist=30+span*2.8;pitch=32;azim=-8;break;
 case 'close':case 'reaction':dist=11.5*scale-push*.65*u;pitch=15;azim=side*7;break;
 case 'medium':target=[center[0],center[1]-.55*scale,center[2]];dist=17*scale+span*2;pitch=21;azim=side*6;break;
 case 'pair':target=[center[0],center[1]-.3*scale,center[2]];dist=17*scale+span*3;pitch=20;azim=0;break;
 case 'detail':target=s.point.map((a,i)=>.58*a+.42*center[i]);dist=12.5*scale;pitch=24;azim=side*5;break;
 }
 return{target:target.map((x,i)=>clamp(x,i===1?0:-25,i===1?7:25)),dist:clamp(dist,12,80),pitch,azim,kind:s.kind,at:s.at,actors:s.actors,reason:s.reason};
}
