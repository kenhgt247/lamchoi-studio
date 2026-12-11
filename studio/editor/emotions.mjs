// Deterministic emotion keyframes. Face acting is independent of speech envelope.
export const EMOTIONS=[
 {id:'neutral',name:'Bình thường',eye:1,brow:0,browTilt:0,smile:0,jaw:0,head:0,roll:0,lean:0,shoulder:0},
 {id:'happy',name:'Vui vẻ',eye:.72,brow:.012,browTilt:.10,smile:1,jaw:.08,head:-.045,roll:.045,lean:-.02,shoulder:.12},
 {id:'sad',name:'Buồn',eye:.72,brow:.022,browTilt:-.42,smile:-.85,jaw:0,head:.14,roll:-.04,lean:.09,shoulder:-.10},
 {id:'surprise',name:'Ngạc nhiên',eye:1.38,brow:.055,browTilt:0,smile:0,jaw:.5,head:-.13,roll:0,lean:-.10,shoulder:.24},
 {id:'fear',name:'Sợ hãi',eye:1.25,brow:.042,browTilt:-.36,smile:-.42,jaw:.25,head:-.06,roll:-.035,lean:-.07,shoulder:.18},
 {id:'angry',name:'Tức giận',eye:.61,brow:-.017,browTilt:.48,smile:-.65,jaw:.05,head:.09,roll:0,lean:.09,shoulder:.14},
 {id:'thoughtful',name:'Suy tư',eye:.88,brow:.014,browTilt:-.12,smile:-.12,jaw:0,head:.06,roll:.10,lean:.025,shoulder:0}
];
const byId=new Map(EMOTIONS.map(e=>[e.id,e])),neutral=EMOTIONS[0],keys=['eye','brow','browTilt','smile','jaw','head','roll','lean','shoulder'];
const num=(v,lo,hi,n)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error(n+' không hợp lệ');return v};
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export function validateEmotions(value,characters){
 if(value==null)return [];
 if(!Array.isArray(value)||value.length>32)throw Error('Tối đa 32 mốc cảm xúc/cảnh');
 const actors=new Set(characters.map(c=>c.id)),ids=new Set();
 const rows=value.map(r=>{
  if(!r||typeof r.id!=='string'||!/^[a-z0-9_-]{1,40}$/.test(r.id)||ids.has(r.id)||!actors.has(r.actor)||!byId.has(r.emotion))throw Error('ID, nhân vật hoặc cảm xúc không hợp lệ');
  ids.add(r.id);return {id:r.id,actor:r.actor,at:num(r.at,0,20,'Thời điểm'),emotion:r.emotion,intensity:num(r.intensity,0,1,'Cường độ'),gaze:num(r.gaze??0,-1,1,'Ánh mắt')};
 }).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
 for(const c of characters){const a=rows.filter(r=>r.actor===c.id);if(a.some((r,i)=>i&&r.at-a[i-1].at<.1-1e-8))throw Error('Hai mốc cùng nhân vật phải cách ít nhất 0,1 giây')}
 return rows
}
function pose(r){
 const e=byId.get(r.emotion),o={gaze:r.gaze};
 for(const k of keys)o[k]=neutral[k]+(e[k]-neutral[k])*r.intensity;
 return o
}
export function emotionAt(track,actor,t){
 const a=track.filter(x=>x.actor===actor);
 if(!a.length)return null;
 const first={at:0,emotion:'neutral',intensity:0,gaze:0};
 let lo=first,hi=null;
 for(const r of a){if(r.at<=t)lo=r;else{hi=r;break}}
 if(!hi)return {...pose(lo),from:lo.emotion,to:lo.emotion,blend:1};
 const u=ease((t-lo.at)/(hi.at-lo.at)),p=pose(lo),q=pose(hi),o={};
 for(const k of [...keys,'gaze'])o[k]=p[k]+(q[k]-p[k])*u;
 return {...o,from:lo.emotion,to:hi.emotion,blend:u}
}
