// Shared art-direction profiles; style selection never changes dialogue or animation tracks.
export const STYLES=[
 {id:'original',name:'Nguyên bản',description:'Giữ nguyên hình ảnh dự án cũ.',palette:{wall:'#e5d5b7',wood:'#986f49',rug:'#719690',accent:'#c99561'}},
 {id:'cozy',name:'Papercraft Cozy',description:'Giấy cắt nhiều lớp, bìa thủ công, màu ấm.',palette:{wall:'#efe2c9',wood:'#b68c61',rug:'#769d96',accent:'#c88759'}},
 {id:'cinematic',name:'Animated Cinematic',description:'Nhân vật có thể tích 3D, vật liệu mờ, hình khối tròn.',palette:{wall:'#d1c8b5',wood:'#6c4837',rug:'#436e78',accent:'#a65e43'}}
];
export const styleById=new Map(STYLES.map(s=>[s.id,s]));
export const HAIR=[['short','Tóc ngắn'],['bob','Tóc ngang vai'],['bun','Tóc búi'],['swept','Mái lệch'],['long','Tóc dài']];
export const FACE=[['round','Tròn'],['oval','Trái xoan'],['square','Góc cạnh']];
export const ACCESSORY=[['none','Không'],['round','Kính tròn'],['square','Kính vuông']];
export const CLOTHES=[['plain','Trơn'],['stripe','Sọc'],['vest','Áo gile'],['collar','Cổ áo']];
const num=(v,a,b,n)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw Error(n+' không hợp lệ');return v};
const color=(v,n)=>{if(typeof v!=='string'||!/^#[a-f0-9]{6}$/i.test(v))throw Error(n+' không hợp lệ');return v.toLowerCase()};
const pick=(v,items,n)=>{if(!items.some(x=>x[0]===v))throw Error(n+' không hợp lệ');return v};
export function defaultAppearance(model){
 return {hair:model==='elder'?'bun':'short',face:model==='elder'?'oval':'round',skin:'#edc49e',hairColor:model==='elder'?'#beb9ae':'#392b23',eyes:1,headSize:1,accessory:model==='elder'?'round':'none',clothes:'collar'};
}
export function validateAppearance(v,model){
 if(v==null)return null;
 if(typeof v!=='object'||Array.isArray(v))throw Error('Ngoại hình không hợp lệ');
 const d={...defaultAppearance(model),...v};
 return{hair:pick(d.hair,HAIR,'Tóc'),face:pick(d.face,FACE,'Khuôn mặt'),skin:color(d.skin,'Màu da'),hairColor:color(d.hairColor,'Màu tóc'),eyes:num(d.eyes,.8,1.25,'Mắt'),headSize:num(d.headSize,.88,1.15,'Kích thước đầu'),accessory:pick(d.accessory,ACCESSORY,'Phụ kiện'),clothes:pick(d.clothes,CLOTHES,'Trang phục')};
}
export function validateStyle(v){
 const id=v??'original';if(!styleById.has(id))throw Error('Phong cách không hợp lệ');return id
}
export function applyStyle(p,id){
 const next=structuredClone(p);next.visualStyle=validateStyle(id);
 // Full 3D renderer shares the articulated skeleton, including IK.
 if(id==='cinematic')next.cinema.motion='rigged';
 return next;
}
