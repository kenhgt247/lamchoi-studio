import {validateStyle,validateAppearance} from './styles.mjs';
import {validateDirector} from './director.mjs';
import {validateSound} from './sound-design.mjs';
import {validateEmotions} from './emotions.mjs';
import {validateInteractions} from './interactions.mjs';
import {validateCinema} from './cinema.mjs';
import {validateGame} from './game.mjs';
import {worldById} from './worlds.mjs';
import {validateActions} from './actions.mjs';
import {characterIds,propById} from './assets.mjs';
import {VOICES} from './voices.mjs';
const voiceIds=new Set(VOICES.map(v=>v.id));
// Data contract shared by the editor and the actual 3D scene.
export const DRAFT_KEY="lamchoi.editor.preview.v1";
export const SAVE_KEY="lamchoi.editor.saved.v1";
const num=(v,min,max,n)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max)throw Error(n+" không hợp lệ");return v};
const str=(v,max,n)=>{if(typeof v!=="string"||!v.trim()||v.length>max)throw Error(n+" không hợp lệ");return v};
const color=(v,n)=>{if(typeof v!=="string"||!/^#[0-9a-f]{6}$/i.test(v))throw Error(n+" không hợp lệ");return v};
const arr=(v,min,max,n)=>{if(!Array.isArray(v)||v.length<min||v.length>max)throw Error(n+" không hợp lệ");return v};
const obj=(v,n)=>{if(!v||typeof v!=="object"||Array.isArray(v))throw Error(n+" không hợp lệ");return v};
const pos=(v,n)=>({x:num(v.x,-22,22,n+" X"),z:num(v.z,-25,17,n+" Z")});
export function validateProject(input){
 const p=obj(input,"Dự án"),w=obj(p.world,"Bối cảnh"),pond=obj(w.pond,"Ao sen");
 if(p.id!=="village"||p.duration!==20||p.fps!==30)throw Error("Phiên bản này hỗ trợ phân cảnh 20 giây / 30 fps.");
 const bounds={x0:-44,x1:44,z0:-40,z1:36};
 for(const k of Object.keys(bounds))if(w.bounds?.[k]!==bounds[k])throw Error("Không thay đổi giới hạn thế giới trong phiên bản này");
 const theme=w.theme??'village';if(!worldById.has(theme))throw Error('Bối cảnh không hợp lệ');
 const world={theme,bounds,ground:color(w.ground,"Nền"),path:color(w.path,"Đường"),water:color(w.water,"Nước"),rice:color(w.rice,"Lúa"),ink:color(w.ink,"Mực"),
 pond:{...pos(pond,"Ao"),rx:num(pond.rx,2,10,"Bán kính ao X"),rz:num(pond.rz,2,9,"Bán kính ao Z")},
 fields:arr(w.fields,0,5,"Ruộng").map((v,i)=>{obj(v,"Ruộng");return {...pos(v,"Ruộng "+i),w:num(v.w,3,16,"Rộng"),d:num(v.d,3,14,"Dài")}}),
 houses:arr(w.houses,0,6,"Nhà").map(v=>{obj(v,"Nhà");return {...pos(v,"Nhà"),w:num(v.w,3,8,"Rộng"),d:num(v.d,2.5,6,"Dài"),wallH:num(v.wallH,2,4.5,"Tường"),roofH:num(v.roofH,1,3,"Mái"),roof:color(v.roof,"Màu mái"),yaw:num(v.yaw,-Math.PI,Math.PI,"Góc nhà")}})};
 const propIds=new Set();
 world.props=arr(w.props??[],0,24,"Đạo cụ").map(v=>{obj(v,"Đạo cụ");const id=str(v.id,40,"ID đạo cụ");if(!/^[a-z0-9_-]+$/.test(id)||propIds.has(id)||!propById.has(v.type))throw Error("Đạo cụ sai hoặc trùng");propIds.add(id);return {id,type:v.type,...pos(v,"Đạo cụ"),scale:num(v.scale,.5,2,"Tỷ lệ"),yaw:num(v.yaw,-Math.PI,Math.PI,"Góc"),color:color(v.color,"Màu đạo cụ")}});
 const ids=new Set();
 const characters=arr(p.characters,2,4,"Nhân vật").map((v,i)=>{obj(v,"Nhân vật");const id=str(v.id,40,"ID");if(!/^[a-z0-9_-]+$/.test(id)||ids.has(id))throw Error("ID nhân vật trùng hoặc sai");ids.add(id);const voice=v.voice??(id==="ba"?"Ngọc Linh":"Hải Đăng");if(!voiceIds.has(voice))throw Error("Giọng không hợp lệ");const model=v.model??"gardener";if(!characterIds.has(model))throw Error("Mẫu nhân vật không hợp lệ");return {id,voice,model,appearance:validateAppearance(v.appearance,model),name:str(v.name,40,"Tên"),...pos(v,"Nhân vật"),jacket:color(v.jacket,"Áo"),hat:color(v.hat,"Mũ"),trousers:color(v.trousers,"Quần"),scale:num(v.scale,.7,1.5,"Tỷ lệ")}});
 if(characters[0].id!=="an"||characters[1].id!=="ba")throw Error("Giữ An và bà ở hai vị trí đầu");
 function keys(a,name,make){const v=arr(a,2,12,name).map(o=>{obj(o,name);return {at:num(o.at,0,20,"Thời gian"),...make(o)}});if(v[0].at!==0||v.at(-1).at!==20||v.some((o,i)=>i&&o.at<=v[i-1].at))throw Error(name+": thời gian phải tăng dần từ 0 đến 20");return v}
 const shots=keys(p.shots,"Camera",v=>({target:arr(v.target,3,3,"Điểm nhìn").map((x,i)=>num(x,i===1?0:-25,i===1?7:25,"Điểm nhìn")),dist:num(v.dist,12,80,"Khoảng cách"),azim:num(v.azim,-65,65,"Góc ngang"),pitch:num(v.pitch,15,65,"Góc cao")}));
 const walk=keys(p.walk,"Đường đi",v=>pos(v,"Đường đi"));
 if(walk[0].x!==characters[0].x||walk[0].z!==characters[0].z)throw Error("Điểm đi đầu tiên phải trùng vị trí An");
 const lineIds=new Set();
 const lines=arr(p.lines,0,12,"Lời thoại").map(v=>{obj(v,"Lời thoại");const id=str(v.id,40,"ID lời");if(!/^[A-Za-z0-9_-]+$/.test(id)||lineIds.has(id.toLowerCase())||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(id))throw Error("ID lời trùng hoặc sai");lineIds.add(id.toLowerCase());const speaker=v.speaker??(v.show?.startsWith("Bà:")?"ba":"an");if(!ids.has(speaker))throw Error("Nhân vật nói không tồn tại");const gesture=v.gesture??'talk';if(!['talk','wave','calm','none'].includes(gesture))throw Error('Cử chỉ không hợp lệ');return {id,speaker,gesture,at:num(v.at,0,19.99,"Thời gian thoại"),show:str(v.show,250,"Phụ đề"),say:str(v.say,250,"Lời đọc")}});
 if(lines.some((l,i)=>i&&l.at<=lines[i-1].at))throw Error("Lời thoại phải tăng dần thời gian");
 const actions=validateActions(p.actions??[],characters,p.duration);
 const game=validateGame(p.game??null,characters);
 const result={id:"village",title:str(p.title,80,"Tên dự án"),duration:20,fps:30,seed:num(p.seed,0,2147483647,"Seed"),world,characters,shots,walk,lines,actions,game,cinema:validateCinema(p.cinema)};
 const visualStyle=validateStyle(p.visualStyle);
 if(visualStyle==='cinematic')result.cinema.motion='rigged';
 const emotions=validateEmotions(p.emotions,characters);
 if(emotions.length&&result.cinema.motion==='classic')throw Error('Cảm xúc cần chế độ chuyển động Tự nhiên hoặc Khớp nâng cao');
 return {...result,interactions:validateInteractions(p.interactions??null,result),emotions,sound:validateSound(p.sound,lines),director:validateDirector(p.director),visualStyle};
}
export function readDraft(storage){const raw=storage.getItem(DRAFT_KEY);if(!raw||raw.length>100000)throw Error("Chưa có bản chỉnh sửa hợp lệ");return validateProject(JSON.parse(raw))}
export function moveItem(p,kind,i,x,z){const v=kind==="pond"?p.world.pond:kind==="characters"?p.characters[i]:p.world[kind][i];v.x=x;v.z=z;if(kind==="characters"&&i===0){p.walk[0].x=x;p.walk[0].z=z;}return p}
