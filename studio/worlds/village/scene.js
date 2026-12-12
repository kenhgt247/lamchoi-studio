// Original layout, props and story for Làm Chơi, using upstream Papercraft.
import * as P from 'papercraft/lib/paperkit-2d.js';
import * as EX from 'papercraft/examples/countryside.js';
import {boxHouse} from 'papercraft/examples/built-ground.js';
import {createLife} from 'papercraft/lib/paper-life.js';
import {polarCameraPos} from 'papercraft/lib/paper-motion.js';
import {renderScoreOffline} from 'papercraft/lib/paper-music.js';
import {createHarness} from './harness.js';
import {createVolumeCharacter} from './character-volume.js';
import {buildReadingRoom} from './reading-room.js';
import {createGardener} from './character.js';
import {propPiece} from './asset-pieces.js';
import {propById} from '../../editor/assets.mjs';
import {rice,lotus,bamboo,villageSign} from './pieces.js';
import {defaultAppearance} from '../../editor/styles.mjs';
import {planDirector,directorCamera} from '../../editor/director.mjs';
import {sample} from './timeline.js';
import {emotionAt} from '../../editor/emotions.mjs';
import {createInteractionEngine} from './interaction-engine.js';
import {mountQuest} from './quest.js';
import {buildEnvironment} from './environments.js';
import {lightingById,lensById,easedHeading,expression} from '../../editor/cinema.mjs';
import {actionAt} from '../../editor/actions.mjs';
import {validateSpeech,speechAt,previewSpeech,blinkAt} from './speech.mjs';
import {readDraft,validateProject} from '../../editor/project.mjs';
const query=new URLSearchParams(location.search);const response=await fetch(query.has('export')?'./render-project.json':'./project.json');if(!response.ok)throw Error('Không đọc được dữ liệu dự án');
const Q=query, payload=await response.json(), project=Q.has('editor')?readDraft(sessionStorage):validateProject(payload), W=project.world, film=Q.has('film'), capture=Q.has('capture');
const directorPlan=film?planDirector(project):[];let directorState=null;
const speechTracks=film?(Q.has('export')?validateSpeech(payload.speech,project):previewSpeech(project)):[];
const animationState={},actionState={};
const scriptedActors=new Set(project.actions.map(a=>a.actor));
const look=lightingById.get(project.cinema.lighting),lens=lensById.get(project.cinema.lens),rigged=(film&&project.cinema.motion==='rigged')||project.visualStyle==='cinematic',natural=film&&project.cinema.motion!=='classic';
const H=createHarness({ground:W.ground,bounds:W.bounds,view:{pitch:48,dist:54,target:[0,1.5,0],fov:lens.fov},subject:[0,0],focus:[0,1.7,0],play:!film,walkArea:{x0:-22,x1:22,z0:-25,z1:17},camBox:{x0:-3,x1:3,z0:-8,z1:3},light:look.light,lens:{focusBand:lens.focusBand,maxBlur:lens.maxBlur,haze:look.haze,hazeAmount:look.hazeAmount},roam:film});
const r=P.rng(project.seed), pond=W.pond, inPond=(x,z)=>((x-pond.x)/pond.rx)**2+((z-pond.z)/pond.rz)**2<1.06;
const pathX=z=>1.25*Math.sin(z*.13);
const oval=(x,z,rx,rz)=>Array.from({length:48},(_,i)=>{let a=i*Math.PI/24;return[x+Math.cos(a)*rx,z+Math.sin(a)*rz]});
const worldObjects=[];
const place=(piece,x,z,o={})=>H.popup(...piece,{x,z,...o});
if(W.theme==='reading'){worldObjects.push(...buildReadingRoom(H,project));}
else if(W.theme==='village'){
H.printGround(({g,ppu,X,Z,rnd,washes,torn,band})=>{
 washes(['#9eae76','#d1d3a4','#b8c58d']);
 for(const f of W.fields){
  torn([[f.x-f.w/2,f.z-f.d/2],[f.x+f.w/2,f.z-f.d/2],[f.x+f.w/2,f.z+f.d/2],[f.x-f.w/2,f.z+f.d/2]],'#a7a45d');
  for(let i=-f.w/2+.4;i<f.w/2;i+=.65){g.strokeStyle=i%2?'#a9a564':'#737f48';g.lineWidth=.1*ppu;g.beginPath();g.moveTo(X(f.x+i),Z(f.z-f.d/2+.3));g.lineTo(X(f.x+i+.2),Z(f.z+f.d/2-.3));g.stroke();}
 }
 torn(oval(pond.x,pond.z,pond.rx+1,pond.rz+1),'#e4d8b1');torn(oval(pond.x,pond.z,pond.rx,pond.rz),W.water);torn(oval(pond.x-.3,pond.z-.3,pond.rx*.72,pond.rz*.72),'#4b8e88');
 for(let i=0;i<110;i++){let x=pond.x+(rnd()-.5)*pond.rx*1.7,z=pond.z+(rnd()-.5)*pond.rz*1.7;if(!inPond(x,z))continue;g.strokeStyle=i%3?'#a7cabe':'#367870';g.lineWidth=.06*ppu;g.beginPath();g.moveTo(X(x),Z(z));g.lineTo(X(x+.35+rnd()*.6),Z(z));g.stroke();}
 torn(band(pathX,()=>2.25),'#c9ab77');torn(band(pathX,()=>1.95),W.path);
 for(let i=0;i<900;i++){let x=W.bounds.x0+rnd()*(W.bounds.x1-W.bounds.x0),z=W.bounds.z0+rnd()*(W.bounds.z1-W.bounds.z0);if(inPond(x,z)||Math.abs(x-pathX(z))<2.3)continue;g.strokeStyle=i%2?'#8c9e62':'#e0ddab';g.lineWidth=.055*ppu;g.beginPath();g.moveTo(X(x),Z(z));g.lineTo(X(x+.09),Z(z-.25));g.stroke();}
});
H.walk.block(inPond);
const reserved=(x,z)=>inPond(x,z)||Math.abs(x-pathX(z))<3.5||W.houses.some(h=>Math.hypot(x-h.x,z-h.z)<5)||project.characters.some(c=>Math.hypot(x-c.x,z-c.z)<2.5);
for(let i=0;i<W.houses.length;i++){const h=W.houses[i];const n=boxHouse({...h,colors:{wall:'#e6cf9c',roof:h.roof,window:'#ffd27f',door:'#4f776b',ink:W.ink},paper:H.paper,seed:90+i,print:H.cardOpts(h.x,h.z)});H.popup(null,null,{node:n,height:h.wallH+h.roofH,x:h.x,z:h.z,yaw:h.yaw,solid:3.3});}
const riceArt=[rice(1.55,1),rice(1.7,2),rice(1.45,3)];
// Share preprinted textures across rice rows rather than repaint every stalk.
const riceMaterials=riceArt.map(p=>H.printed(...p));
for(const f of W.fields)for(let z=f.z-f.d/2+1;z<f.z+f.d/2;z+=2)for(let x=f.x-f.w/2+1;x<f.x+f.w/2;x+=2.0){
 if(reserved(x,z))continue;let k=Math.floor(r()*3);place(riceArt[k],x+(r()-.5)*.4,z,{scale:.85+r()*.22,sway:.4,materials:riceMaterials[k]});
}
const lotusArt=lotus(),lotusMat=H.printed(...lotusArt);
for(let i=0;i<18;i++){const a=i*Math.PI*2/18;place(lotusArt,pond.x+Math.cos(a)*pond.rx*.76,pond.z+Math.sin(a)*pond.rz*.76,{scale:.7+r()*.4,sway:.25,materials:lotusMat});}
const bambooArt=bamboo(),bambooMat=H.printed(...bambooArt,{cross:true});
for(const [x,z] of [[-19,-15],[-22,-10],[-9,-24],[-5,-26],[15,-25],[19,-22],[-20,7],[21,11]])place(bambooArt,x,z,{cross:true,scale:.8+r()*.25,sway:.6,materials:bambooMat});
for(const [x,z] of [[-10,-10],[7,-10],[-22,-20],[20,-16],[-21,0],[21,2],[-9,11],[13,12],[-18,-27],[2,-30]]){
 const h=5+r()*2;place([EX.shape.tree(r,{w:h*.88,h,lobes:8,canopy:.76,trunk:.25}),EX.paintTree({leaf:'#688b4f',trunk:'#785537',ink:W.ink},{trunkTop:.24})],x,z,{cross:true,sway:.5,solid:.45});
}
for(let z=-29;z<=15;z+=3.8)for(let x=-24;x<=24;x+=4.4){
 const xx=x+(r()-.5)*1.5,zz=z+(r()-.5)*1.4;
 if(reserved(xx,zz)||W.fields.some(f=>Math.abs(xx-f.x)<f.w/2+.5&&Math.abs(zz-f.z)<f.d/2+.5)||r()<.2)continue;
 const w=1.4+r()*1.1;place([P.shape.mound(r,{w,h:w*.52,lobes:5,depth:.16}),EX.paintBush({leaf:r()<.5?'#849d58':'#668b67'},{bands:1,flowers:r()<.35})],xx,zz,{scale:.7+r()*.4,sway:.25});
}
place(villageSign(),2.8,6,{solid:.25});place(EX.critter.hen(1.4),4,-10,{sway:.1});place(EX.critter.duck(1.4),pond.x+1,pond.z+1,{sway:.15});
}else worldObjects.push(...buildEnvironment(H,project));
const propMaterials=new Map(), placedProps=[];
for(const p of W.props){
 const spec=propById.get(p.type),key=p.type+':'+p.color;
 let cached=propMaterials.get(key);
 if(!cached){const piece=propPiece(p.type,p.color);cached={piece,materials:H.printed(...piece,{cross:spec.cross})};propMaterials.set(key,cached)}
 const placed=place(cached.piece,p.x,p.z,{scale:p.scale,yaw:p.yaw,cross:spec.cross,solid:spec.solid*p.scale,sway:p.type==='banana'||p.type==='flower'?.18:0,materials:cached.materials});
 placedProps.push({id:p.id,type:p.type,placed});
}
const chars=project.characters.map(c=>{const appearance=c.appearance??(project.visualStyle==='cozy'?defaultAppearance(c.model):null);const factory=project.visualStyle==='cinematic'?createVolumeCharacter:createGardener;const doll=factory(H,{...c,appearance,visualStyle:project.visualStyle,animatedFace:film,natural,rigged,acting:film&&project.emotions.some(e=>e.actor===c.id)});return {c,doll,h:H.popup(null,null,{node:doll,height:3.1,x:c.x,z:c.z,scale:c.scale,sway:.15})};});
const interaction=film&&project.interactions?createInteractionEngine(H,project.interactions,chars,placedProps):null;
const [an,ba]=chars;ba.h.group.rotation.y=-.4;
if(!film)H.setHero(an.h,{stride:an.doll.userData.stride});
const life=createLife({scene:H.scene,camera:H.camera,heroHeight:H.heroHeight,seed:77});
if(W.theme!=='reading')life.flock({size:4,height:3.8,colors:['#f6e9ce','#e9e3ce']});if(W.theme==='village'||W.theme==='forest')life.flyers({count:5,colors:['#e9cb78','#f0d7b5'],anchors:[[pond.x,pond.z]],roam:1.8});life.reset(H.target);
H.onRestart(()=>life.reset(H.target));
H.onStep((t,dt)=>life.update(dt,H.target));
const hud=document.getElementById('hud'), message=document.getElementById('message'),talk=document.getElementById('talk');let greeted=false;
function nearby(){return Math.hypot(an.h.group.position.x-ba.h.group.position.x,an.h.group.position.z-ba.h.group.position.z)<3.7;}
function greet(){if(nearby()){greeted=true;message.textContent='Bà: Về nhà là vui rồi!';talk.hidden=true;}}
const quest=!film&&project.game?mountQuest(H,project.game,an.h,chars.find(x=>x.c.id===project.game.giver).h,place,capture):null;
if(quest)hud.hidden=true;
talk.onclick=greet;
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='e'&&!film&&!quest)greet();});
if(capture)hud.remove();
if(film){
 H.setCameraController((time,dt,{camera,target,setFocus,lights,fitShadow,shadowAt})=>{const s=directorPlan.length?directorCamera(project,directorPlan,time):sample(project.shots,time);directorState=directorPlan.length?{...s}:null;const pos=polarCameraPos({target:s.target,azim:s.azim*Math.PI/180,pitchDeg:s.pitch,dist:s.dist,time:0,drift:0});target.set(...s.target);camera.position.set(...pos);camera.lookAt(target);setFocus(...s.target);if(target.distanceTo(shadowAt)>2){shadowAt.copy(target);fitShadow(lights,shadowAt);}});
 H.onStep((t,dt)=>{const a=sample(project.walk,t),b=sample(project.walk,Math.max(0,t-.05));const moving=Math.hypot(a.x-b.x,a.z-b.z)>.001;if(!scriptedActors.has(an.c.id)){an.h.group.position.x=a.x;an.h.group.position.z=a.z;an.h.group.rotation.y=moving?Math.atan2(a.x-b.x,a.z-b.z):(t<3?Math.PI:1.05);an.doll.userData.stride(Math.hypot(a.x-project.walk[0].x,a.z-project.walk[0].z),moving?1:0);}if(!capture){const l=project.lines.filter(l=>l.at<=t).at(-1);message.textContent=l&&t-l.at<2.6?l.show:'Đường về làng';}});
 H.onStep((t)=>{
  chars.forEach(({c,doll,h},i)=>{
   const speech=speechAt(speechTracks,c.id,t);
   const action=actionAt(project.actions,c,t);
   if(action){h.group.position.x=action.x;h.group.position.z=action.z;h.group.rotation.y=natural?easedHeading(project.actions,c,action,t,actionAt):action.yaw;doll.userData.stride(action.walked,action.gait);}
   else if(i!==0){h.group.position.x=c.x;h.group.position.z=c.z;doll.userData.stride(0,0);}
   animationState[c.id]={...doll.userData.animateFace(speech,blinkAt(t,i)),active:speech.active,gesture:speech.gesture};
   // Stationary speakers gently face the camera so facial animation can be seen.
   const a=sample(project.walk,t),b=sample(project.walk,Math.max(0,t-.05));
   const walking=i===0&&Math.hypot(a.x-b.x,a.z-b.z)>.001;
   if(action){actionState[c.id]={...action,...doll.userData.actionPose(action)};}
   if(natural){const e=expression(t,i,speech,action);animationState[c.id].expression=doll.userData.expressive(e);}
   const emotion=emotionAt(project.emotions,c.id,t);
   if(emotion){const face=doll.userData.actFace(emotion,speech,blinkAt(t,i));animationState[c.id].emotion={...emotion,...face,...doll.userData.actBody(emotion,action)};}
   if(rigged)animationState[c.id].rig=doll.userData.rigState();
   if(!action&&i!==0)h.group.rotation.y=i===1?-.4:0;
   if(!action&&!walking&&speech.weight>0){
    const p=h.group.position,yaw=h.group.rotation.y,wanted=Math.atan2(H.camera.position.x-p.x,H.camera.position.z-p.z);
    const delta=Math.atan2(Math.sin(wanted-yaw),Math.cos(wanted-yaw));
    h.group.rotation.y=yaw+delta*speech.weight*.85;
   }
  });
 });
 if(interaction)H.onStep(t=>{interaction.update(t);for(const {c,doll} of chars)if(doll.userData.rigState)animationState[c.id].rig=doll.userData.rigState()});
 H.setMusicRenderer((seconds,sampleRate,from)=>renderScoreOffline({bpm:78,bars:[{chord:[48,55,60],melody:[[0,72],[1,74],[2,76],[3,79]]},{chord:[45,52,60],melody:[[0,76],[2,72],[3,69]]},{chord:[53,57,60],melody:[[0,72],[1,69],[2,67]]},{chord:[43,55,62],melody:[[0,74],[2,72]]}],gain:.7},seconds,{sampleRate,from}));
}else H.onStep(()=>{if(capture||quest)return;if(!greeted){const near=nearby();message.textContent=near?'Đã gặp bà! Nhấn E để chào.':'WASD / mũi tên · Đi theo đường làng để gặp bà';talk.hidden=!near;}});
H.start();
window.__lamchoi={project,get style(){return {id:project.visualStyle,models:chars.map(({c,doll})=>({id:c.id,appearance:c.appearance,solidMeshes:(()=>{let n=0;doll.traverse(m=>{if(m.isMesh&&m.name.startsWith('volume-'))n++});return n})()}))}},get director(){return {plan:directorPlan,shot:directorState}},get interactions(){return interaction?.state??null},get cinema(){return {...project.cinema,fov:H.camera.fov,aspect:H.camera.aspect,frameFov:H.frame.fovY,frameMagnification:H.frame.mag}},get quest(){return quest?{...quest.snapshot(),player:quest.player}:null},get environment(){return {theme:W.theme,objects:worldObjects.length,meshCount:worldObjects.reduce((n,o)=>{o.group.traverse(m=>{if(m.isMesh)n++});return n},0)}},mode:film?'film':'game',get greeted(){return greeted;},greet,characters:chars.map(x=>x.c.id),get assets(){return {props:placedProps.map(p=>({id:p.id,type:p.type,meshCount:(()=>{let n=0;p.placed.group.traverse(o=>{if(o.isMesh)n++});return n})()})),models:chars.map(x=>({id:x.c.id,model:x.doll.userData.model}))}},get animation(){return JSON.parse(JSON.stringify(animationState))},get actions(){return JSON.parse(JSON.stringify(actionState))},speechSource:Q.has('export')?'wav':'estimated'};
