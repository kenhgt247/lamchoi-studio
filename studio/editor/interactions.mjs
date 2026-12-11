import {actionAt} from './actions.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const num=(v,min,max,n)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error(n+' không hợp lệ');return v};
const text=(v,n)=>{if(typeof v!=='string'||!v.trim()||v.length>80)throw Error(n+' không hợp lệ');return v};
const id=v=>typeof v==='string'&&/^[a-z0-9_-]{1,40}$/.test(v);
function point(o){return {x:num(o.x,-22,22,'X'),y:num(o.y,.08,3.6,'Độ cao'),z:num(o.z,-25,17,'Z')}}
export function actorPosition(p,c,t){
 const a=actionAt(p.actions,c,t);if(a)return a;
 if(c.id==='an'){
  const i=p.walk.findIndex(k=>k.at>=t);
  if(i<=0)return p.walk[i<0?p.walk.length-1:0];
  const a=p.walk[i-1],b=p.walk[i],u=ease((t-a.at)/(b.at-a.at));
  return{x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u};
 }return c;
}
export function validateInteractions(input,p){
 if(input==null)return null;
 if(p.cinema.motion!=='rigged')throw Error('Tương tác cần bật Khớp nâng cao');
 if(typeof input!=='object'||Array.isArray(input)||!Array.isArray(input.items)||!Array.isArray(input.events)||!Array.isArray(input.seats)||input.items.length>4||input.events.length>16||input.seats.length>4)throw Error('Tối đa 4 vật, 16 tương tác, 4 lượt ngồi');
 const ids=new Set(),actors=new Map(p.characters.map(c=>[c.id,c])),props=new Map(p.world.props.map(x=>[x.id,x]));
 const unique=(v)=>{if(!id(v)||ids.has(v))throw Error('ID tương tác trùng hoặc sai');ids.add(v);return v};
 const items=input.items.map(o=>{if(!o||!['book','parcel','flower'].includes(o.kind))throw Error('Mẫu vật cầm tay không hợp lệ');return{id:unique(o.id),name:text(o.name,'Tên vật'),kind:o.kind,...point(o)}});
 const objects=new Map(items.map(i=>[i.id,i]));
 const hand=(actor,side)=>{if(!actors.has(actor)||!['left','right'].includes(side))throw Error('Nhân vật hoặc tay không hợp lệ');if(actors.get(actor).model==='gardener'&&side==='right')throw Error('Tay phải người làm vườn đang giữ bình tưới');return{actor,side}};
 const span=o=>{const at=num(o.at,0,19,'Bắt đầu'),length=num(o.length,.8,Math.min(4,20-at),'Thời lượng');return {at,length}};
 const events=input.events.map(o=>{
  if(!o||!objects.has(o.item)||!['pickup','give','drop'].includes(o.type))throw Error('Tương tác hoặc vật không hợp lệ');
  const e={id:unique(o.id),item:o.item,type:o.type,...span(o),...hand(o.actor,o.side),...point(o)};
  if(o.type==='give'){if(o.to===o.actor)throw Error('Không trao cho chính mình');const h=hand(o.to,o.toSide);e.to=h.actor;e.toSide=h.side}
  return e;
 }).sort((a,b)=>a.at-b.at);
 const seats=input.seats.map(o=>{
  if(!o||!actors.has(o.actor)||props.get(o.bench)?.type!=='bench')throw Error('Chọn nhân vật và ghế băng hợp lệ');
  const at=num(o.at,0,18,'Bắt đầu'),length=num(o.length,2,20-at,'Thời lượng ngồi');
  return{id:unique(o.id),actor:o.actor,bench:o.bench,at,length};
 }).sort((a,b)=>a.at-b.at);
 if(events.some((e,i)=>i>0&&e.at<events[i-1].at+events[i-1].length-1e-7))throw Error('Đợt này mỗi thời điểm chỉ hỗ trợ một tương tác vật cầm tay');
 const intervals=new Map(),owners=new Map(),locations=new Map(items.map(i=>[i.id,i])),itemEnd=new Map();
 function reserve(actor,side,start,end){
  const k=actor+':'+side,v=intervals.get(k)??[];
  if(v.some(a=>start<a.end-1e-7&&end>a.start+1e-7))throw Error('Tương tác chồng thời gian: '+actor);
  v.push({start,end});intervals.set(k,v)
 }
 function stationary(actor,start,end){
  const c=actors.get(actor);
  if(p.actions.some(a=>a.actor===actor&&a.at<end-1e-7&&a.at+a.length>start+1e-7))throw Error('Không chồng clip hành động với tương tác của '+c.name);
  const a=actorPosition(p,c,start),b=actorPosition(p,c,end),m=actorPosition(p,c,(start+end)/2);
  if(Math.hypot(a.x-b.x,a.z-b.z)>.05||Math.hypot(a.x-m.x,a.z-m.z)>.05)throw Error('Nhân vật phải đứng yên khi tương tác');
  return a;
 }
 function reachable(actor,e){const c=actors.get(actor),pos=stationary(actor,e.at,e.at+e.length);
  if(Math.hypot(pos.x-e.x,pos.z-e.z)>1.35*c.scale||Math.abs(1.98*c.scale-e.y)>.86*c.scale)throw Error('Điểm tiếp xúc quá xa '+c.name);
 }
 for(const e of events){
  const end=e.at+e.length,owner=owners.get(e.item),contact=e.at+e.length*.5,loc=locations.get(e.item);
  if(e.at<(itemEnd.get(e.item)??0)-1e-7)throw Error('Hai tương tác cùng vật bị chồng');
  itemEnd.set(e.item,end);
  reserve(e.actor,e.side,e.at,end);reachable(e.actor,e);
  if(e.type==='pickup'){
   if(owner||!loc||Math.hypot(loc.x-e.x,loc.y-e.y,loc.z-e.z)>.01)throw Error('Nhặt vật từ đúng vị trí đặt');
   if([...owners.values()].some(h=>h.actor===e.actor&&h.side===e.side))throw Error('Tay đã giữ vật khác');
   owners.set(e.item,{actor:e.actor,side:e.side});locations.delete(e.item)
  }else{
   if(owner?.actor!==e.actor||owner.side!==e.side)throw Error('Vật chưa ở đúng tay người chuyển');
   if(e.type==='give'){
    reserve(e.to,e.toSide,e.at,end);reachable(e.to,e);
    if([...owners.values()].some(h=>h.actor===e.to&&h.side===e.toSide))throw Error('Tay nhận đang bận');
    owners.set(e.item,{actor:e.to,side:e.toSide})
   }else{owners.delete(e.item);locations.set(e.item,e)}
  }
 }
 for(const s of seats){
  const end=s.at+s.length,pos=stationary(s.actor,s.at,end),b=props.get(s.bench);
  if(Math.hypot(pos.x-b.x,pos.z-b.z)>1.4)throw Error('Đưa nhân vật tới sát ghế trước khi ngồi');
  if(seats.some(o=>o!==s&&o.bench===s.bench&&s.at<o.at+o.length&&end>o.at))throw Error('Ghế đã được sử dụng');
  reserve(s.actor,'left',s.at,end);reserve(s.actor,'right',s.at,end);
 }
 return {items,events,seats}
}
export function interactionAt(data,t){
 const items=Object.fromEntries(data.items.map(i=>[i.id,{owner:null,position:{x:i.x,y:i.y,z:i.z}}])),reaches={},seats={};
 for(const e of data.events){
  if(t<e.at)continue;
  const u=(t-e.at)/e.length,point={x:e.x,y:e.y,z:e.z},item=items[e.item];
  if(u>=.5){
   if(e.type==='pickup')item.owner={actor:e.actor,side:e.side};
   else if(e.type==='give')item.owner={actor:e.to,side:e.toSide};
   else{item.owner=null;item.position=point}
  }
  if(u>=0&&u<1){
   const weight=ease(Math.min(u*2,(1-u)*2));
   reaches[e.actor+':'+e.side]={actor:e.actor,side:e.side,point,weight};
   if(e.type==='give')reaches[e.to+':'+e.toSide]={actor:e.to,side:e.toSide,point,weight};
  }
 }
 for(const s of data.seats){
  const u=(t-s.at)/s.length;if(u<0||u>=1)continue;
  const w=ease(Math.min((t-s.at)/.65,(s.at+s.length-t)/.65));
  seats[s.actor]={bench:s.bench,weight:w};
 }
 return{items,reaches,seats}
}
