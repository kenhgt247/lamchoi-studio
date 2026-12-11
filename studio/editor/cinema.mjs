// Opt-in art direction; old scenes retain their exact previous settings.
export const LIGHTING=[
 {id:'classic',name:'Nguyên bản',light:{key:'#ffe3b1',fill:'#e0e6cf',leak:'#7b8045',ground:'#a9a979',shadowExtent:38},haze:'#d6dec0',hazeAmount:.23},
 {id:'golden',name:'Nắng chiều vàng',light:{key:'#ffd099',fill:'#c9d8e1',leak:'#b18b55',ground:'#ad9770',shadowExtent:38},haze:'#e5c7a1',hazeAmount:.16},
 {id:'overcast',name:'Trời dịu',light:{key:'#f4eee2',fill:'#d7e3eb',leak:'#8d9e91',ground:'#a7b1a3',shadowExtent:38},haze:'#d5dedb',hazeAmount:.13},
 {id:'dusk',name:'Chạng vạng xanh',light:{key:'#d8c4e6',fill:'#a4bdde',leak:'#7e829d',ground:'#858f9c',shadowExtent:38},haze:'#b7c8db',hazeAmount:.18}
];
export const LENSES=[
 {id:'standard',name:'Tiêu chuẩn',fov:29,focusBand:.44,maxBlur:12},
 {id:'portrait',name:'Chân dung điện ảnh',fov:32,focusBand:.26,maxBlur:16},
 {id:'wide',name:'Góc rộng',fov:39,focusBand:.65,maxBlur:8}
];
export const lightingById=new Map(LIGHTING.map(v=>[v.id,v]));
export const lensById=new Map(LENSES.map(v=>[v.id,v]));
export function validateCinema(value){
 const v=value??{};if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Thiết lập điện ảnh không hợp lệ');
 const lighting=v.lighting??'classic',lens=v.lens??'standard',motion=v.motion??'classic';
 if(!lightingById.has(lighting)||!lensById.has(lens)||!['classic','natural','rigged'].includes(motion))throw Error('Thiết lập điện ảnh không hợp lệ');
 return {lighting,lens,motion}
}
const clamp=v=>Math.min(1,Math.max(0,v));
const smooth=v=>{const u=clamp(v);return u*u*(3-2*u)};
export function easedHeading(actions,c,action,t,evaluate){
 if(!action)return null;
 const clip=actions.find(a=>a.actor===c.id&&a.at<=t&&t<a.at+a.length);
 if(!clip)return action.yaw;
 const prior=evaluate(actions,c,clip.at-.00001),from=prior?.yaw??0;
 const delta=Math.atan2(Math.sin(action.yaw-from),Math.cos(action.yaw-from));
 return from+delta*smooth((t-clip.at)/Math.min(.45,clip.length*.45))
}
export function expression(t,i,speech,action){
 const w=speech.weight??0,open=speech.mouth??0,phase=t*1.85+i*1.63,still=action&&action.gait>.25?0:1;
 return {headPitch:.025*Math.sin(phase*.8)+w*(.055*Math.sin(t*5.2)+.035*open),headRoll:.035*Math.sin(phase*.55)+w*.025*Math.sin(t*3.4),headYaw:.055*Math.sin(phase*.43),breath:.018*(1+Math.sin(phase))*still,lean:.014*Math.sin(phase*.65)*still}
}
