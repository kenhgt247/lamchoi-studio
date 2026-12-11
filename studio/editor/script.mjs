import {validateProject} from './project.mjs';
import {validateMovie} from './multiscene.mjs';
import {worldById} from './worlds.mjs';
import {characterIds,propById} from './assets.mjs';
import {VOICES} from './voices.mjs';
export const SCRIPT_HANDOFF='lamchoi.script.handoff.v1';
const voices=new Set(VOICES.map(v=>v.id));
const defaultCast=[
 {id:'an',name:'An',model:'student',voice:'Hải Đăng',jacket:'#e5dccc',hat:'#d9b06b',trousers:'#40536b',scale:1.15},
 {id:'ba',name:'Bà',model:'elder',voice:'Ngọc Linh',jacket:'#a56a65',hat:'#c5a16c',trousers:'#53443e',scale:1.22}
];
const fail=(n,msg)=>{throw Error('Dòng '+n+': '+msg)};
const parts=(s)=>s.split('|').map(x=>x.trim());
const integer=(s,n,min,max)=>{if(!/^\d+$/.test(s)||Number(s)<min||Number(s)>max)fail(n,'Số phải trong khoảng '+min+'–'+max);return Number(s)};
const clone=structuredClone;
const slug=(s)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
function theme(s,n){const key=slug(s);const names={'lang que':'village','khu pho':'city','san truong':'school','rung nui':'forest'};const id=names[key]??key;if(!worldById.has(id))fail(n,'Bối cảnh: làng quê, khu phố, sân trường, rừng núi');return id}
function required(s,n,max=250){if(!s||s.length>max)fail(n,'Nội dung trống hoặc quá '+max+' ký tự');return s}
function castFrom(fields,n,cast){
 if(fields.length!==5)fail(n,'NHANVAT | an hoặc ba | Tên | mẫu nhân vật | giọng');
 const [,id,name,model,voice]=fields;const i=cast.findIndex(c=>c.id===id);
 if(i<0)fail(n,'Phiên bản này dùng hai vai an và ba');
 if(!characterIds.has(model)||!voices.has(voice))fail(n,'Mẫu nhân vật hoặc giọng không có trong thư viện');
 cast[i]={...cast[i],name:required(name,n,40),model,voice};
}
function sceneProject(templates,themeId,title,cast){
 if(!templates[themeId])throw Error('Thiếu mẫu '+themeId);
 const p=clone(templates[themeId]);p.title=title;p.world.theme=themeId;
 p.characters=cast.map((c,i)=>({...c,x:i?2:0,z:i?-2:3}));
 p.walk=[{at:0,x:0,z:3},{at:20,x:0,z:3}];
 p.lines=[];p.actions=[];p.game=null;
 p.shots=[{at:0,target:[0,2,-4],dist:48,azim:-8,pitch:42},{at:6,target:[0,1.6,-1],dist:30,azim:2,pitch:33},{at:14,target:[1,1.6,-2],dist:28,azim:12,pitch:31},{at:20,target:[0,2,-5],dist:44,azim:0,pitch:40}];
 return p;
}
function dialogueSchedule(rows,p){
 // Conservative planning only: actual local TTS duration is validated by film_pipeline.
 let at=1;
 for(let i=0;i<rows.length;i++){
  const r=rows[i],c=p.characters.find(c=>c.id===r.actor);
  const words=r.say.trim().split(/\s+/).length,estimate=Math.max(1.7,words*.46+.9+(r.say.match(/[,.!?;:]/g)?.length??0)*.15);
  const slot=Math.max(3,estimate+.6);
  if(at+slot>19.65)fail(r.n,'Lời thoại quá dài cho cảnh 20 giây; hãy tách sang cảnh mới');
  p.lines.push({id:'line-'+(i+1),speaker:c.id,gesture:r.gesture,at:Math.round(at*100)/100,say:r.say,show:c.name+': '+r.say});
  at+=slot;
 }
}
export function compileScript(source,templates){
 if(typeof source!=='string'||source.length>24000)throw Error('Kịch bản tối đa 24.000 ký tự');
 const lines=source.split(/\r?\n/).map((s,i)=>({s:s.trim(),n:i+1})).filter(x=>x.s&&!x.s.startsWith('#'));
 if(!lines.length)throw Error('Kịch bản trống');
 const first=parts(lines[0].s),kind=slug(first[0]);if(!['phim','game'].includes(kind)||first.length!==2)fail(lines[0].n,'Bắt đầu bằng PHIM | Tên hoặc GAME | Tên');
 const title=required(first[1],lines[0].n,80),cast=clone(defaultCast);
 if(kind==='phim'){
  const scenes=[];let current=null;
  for(const {s,n} of lines.slice(1)){
   const a=parts(s),cmd=slug(a[0]);
   if(cmd==='nhanvat'){if(current)fail(n,'Khai báo nhân vật trước cảnh đầu tiên');castFrom(a,n,cast);continue}
   if(cmd==='canh'){
    if(a.length!==3||scenes.length>=6)fail(n,'CANH | bối cảnh | tên cảnh (tối đa 6)');
    current={id:'scene-'+(scenes.length+1),title:required(a[2],n,80),theme:theme(a[1],n),rows:[],props:[],n};scenes.push(current);continue
   }
   if(!current)fail(n,'Cần khai báo CANH trước');
   if(cmd==='daocu'){
    if(a.length!==2||!propById.has(a[1])||current.props.length>=8)fail(n,'DAOCU | mã đạo cụ (tối đa 8/cảnh)');
    current.props.push(a[1]);continue
   }
   const m=s.match(/^(an|ba)(?:\s*\[(talk|wave|calm|none)\])?\s*:\s*(.+)$/i);
   if(!m)fail(n,'Dùng an: Lời thoại hoặc ba [wave]: Lời thoại');
   current.rows.push({actor:m[1].toLowerCase(),gesture:(m[2]||'talk').toLowerCase(),say:required(m[3],n,120),n})
  }
  if(!scenes.length)throw Error('Cần ít nhất một cảnh');
  const movie={format:'lamchoi-multiscene-v1',title,scenes:scenes.map((s,i)=>{
   const p=sceneProject(templates,s.theme,s.title,cast);dialogueSchedule(s.rows,p);
   // Place requested props away from the central actors; editor allows manual adjustment.
   const positions=[[-4,1],[4,1],[-5,-4],[5,-4],[-6,5],[6,5],[-4,-8],[4,-8]];
   p.world.props=s.props.map((type,j)=>({id:'prop-'+(j+1),type,x:positions[j][0],z:positions[j][1],scale:1,yaw:0,color:propById.get(type).color}));
   // Automatic basic staging, even without dialogue.
   p.actions=[{id:'entrance',actor:'an',type:'walk',at:0,length:3,x:0,z:0,yaw:0}];
   return {id:s.id,title:s.title,transition:i?'fade':'cut',project:p};
  })};
  const project=validateMovie(movie);
  return {kind:'film',project,summary:{scenes:project.scenes.length,duration:project.scenes.length*20,lines:project.scenes.reduce((n,s)=>n+s.project.lines.length,0)}};
 }
 let themeId='village',intro='Tìm đủ vật phẩm rồi gặp người giao nhiệm vụ.',success='Hoàn thành nhiệm vụ!',seconds=90,reward=50,items=[];
 const seen=new Set();
 for(const {s,n} of lines.slice(1)){
  const a=parts(s),cmd=slug(a[0]);
  if(cmd==='nhanvat'){castFrom(a,n,cast);continue}
  if(cmd==='vatpham'){
   if(a.length!==4||!['star','book','flower'].includes(a[1])||items.length>=12)fail(n,'VATPHAM | star/book/flower | tên | điểm (tối đa 12)');
   items.push({id:'item-'+(items.length+1),kind:a[1],name:required(a[2],n,40),points:integer(a[3],n,1,100)});continue
  }
  if(a.length!==2||seen.has(cmd))fail(n,'Dòng cấu hình không hợp lệ hoặc trùng');seen.add(cmd);
  if(cmd==='boicanh')themeId=theme(a[1],n);
  else if(cmd==='nhiemvu')intro=required(a[1],n);
  else if(cmd==='ketthuc')success=required(a[1],n);
  else if(cmd==='thoigian'){seconds=integer(a[1],n,0,600);if(seconds>0&&seconds<15)fail(n,'Thời gian 0 hoặc 15–600')}
  else if(cmd==='thuong')reward=integer(a[1],n,0,1000);
  else fail(n,'Lệnh không được hỗ trợ: '+a[0]);
 }
 if(!items.length)throw Error('Cần ít nhất một VATPHAM');
 const p=sceneProject(templates,themeId,title,cast);
 // Central corridor only; no automatic obstacle/pathfinding guarantee.
 p.characters[0].x=0;p.characters[0].z=15;p.characters[1].x=0;p.characters[1].z=-11;
 p.walk=[{at:0,x:0,z:15},{at:20,x:0,z:15}];
 p.game={title,intro,success,giver:'ba',seconds,reward,items:items.map((a,i)=>({...a,x:0,z:12-i*2}))};
 const project=validateProject(p);
 return {kind:'game',project,summary:{items:items.length,score:items.reduce((n,a)=>n+a.points,reward),seconds}};
}
