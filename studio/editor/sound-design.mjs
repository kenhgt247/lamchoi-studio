// Local audio post-processing. No remote TTS or sound-effect API.
export const AMBIENCES=[['none','Không'],['breeze','Gió nhẹ'],['rain','Mưa'],['birds','Chim vườn']];
export const EFFECTS=[['chime','Chuông nhẹ'],['step','Bước chân'],['knock','Gõ cửa'],['rustle','Lá xào xạc']];
const num=(v,lo,hi,n)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error(n+' không hợp lệ');return v};
const obj=(v,n)=>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error(n+' không hợp lệ');return v};
export const DEFAULT_VOICE={rate:1,pitch:0,gain:1};
export function validateSound(input,lines){
 if(input==null)return null;
 const s=obj(input,'Âm thanh'),ids=new Set(lines.map(l=>l.id));
 const music=num(s.music??1,0,1,'Nhạc nền');
 const a=obj(s.ambience??{kind:'none',gain:0},'Âm môi trường');
 if(!AMBIENCES.some(x=>x[0]===a.kind))throw Error('Âm môi trường không hợp lệ');
 const ambience={kind:a.kind,gain:num(a.gain,0,1,'Âm môi trường')};
 const v=obj(s.voices??{},'Thiết lập lời thoại'),voices={};
 for(const [id,r] of Object.entries(v)){
  if(!ids.has(id))throw Error('Lời thoại không tồn tại: '+id);
  obj(r,'Thiết lập giọng');
  Object.defineProperty(voices,id,{enumerable:true,configurable:true,writable:true,value:{rate:num(r.rate,.8,1.25,'Tốc độ'),pitch:num(r.pitch,-3,3,'Cao độ'),gain:num(r.gain,.5,1.5,'Âm lượng thoại')}});
 }
 if(!Array.isArray(s.effects??[])||(s.effects??[]).length>24)throw Error('Tối đa 24 hiệu ứng/cảnh');
 const seen=new Set();
 const effects=(s.effects??[]).map(e=>{
  obj(e,'Hiệu ứng');if(typeof e.id!=='string'||!/^[a-z0-9_-]{1,40}$/.test(e.id)||seen.has(e.id)||!EFFECTS.some(x=>x[0]===e.kind))throw Error('Hiệu ứng không hợp lệ');
  seen.add(e.id);
  const at=num(e.at,0,19.8,'Thời điểm'),length=num(e.length,.2,Math.min(3,20-at)+1e-8,'Thời lượng');
  return{id:e.id,kind:e.kind,at,length,gain:num(e.gain,0,1,'Âm lượng hiệu ứng')};
 }).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
 return{music,ambience,voices,effects};
}
