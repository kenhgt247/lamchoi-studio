// Original solid-mesh skin for the shared paper rig. No imported character models.
import {createGardener} from './character.js';
import {defaultAppearance} from '../../editor/styles.mjs';
export function createVolumeCharacter(H,costume){
 const T=H.THREE,a=costume.appearance??defaultAppearance(costume.model),g=createGardener(H,{...costume,appearance:a,rigged:true,natural:true});
 const body=g.getObjectByName('torso-rig'),head=g.getObjectByName('head-rig');
 // Hide only the flat body/limb/head art. Keep speech marks, grip pivots, bag and held watering can.
 const hide=/^(jacket|jacket side|face|head side|hat|hat side|thigh-\d|shin-\d|shoe-\d|shoe profile-\d|upper-arm-\d|forearm-\d|hand-\d)( profile)?$/;
 g.traverse(n=>{if(hide.test(n.name))n.visible=false});
 const materials=new Map(),sphere=new T.SphereGeometry(1,24,16);
 const mat=(color,rough=.82)=>{const k=color+rough;if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color,roughness:rough}));return materials.get(k)};
 const add=(parent,name,geo,color,x,y,z,sx=1,sy=1,sz=1,rough=.82)=>{
  const m=new T.Mesh(geo,mat(color,rough));m.name='volume-'+name;m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
 };
 const ball=(p,n,col,x,y,z,sx,sy,sz,rough)=>add(p,n,sphere,col,x,y,z,sx,sy,sz,rough);
 const box=(p,n,col,x,y,z,w,h,d)=>add(p,n,new T.BoxGeometry(w,h,d),col,x,y,z);
 const jacket=costume.jacket,trousers=costume.trousers,skin=a.skin,hair=a.hairColor;
 ball(body,'torso',jacket,0,1.40,-.13,.42,.67,.25);
 ball(body,'pelvis',trousers,0,.93,-.14,.32,.24,.23);
 ball(body,'neck',skin,0,1.99,-.16,.13,.17,.13);
 for(let i=0;i<2;i++){
  const s=i===0?-1:1;
  const hip=g.getObjectByName('hip-'+i),knee=g.getObjectByName('knee-'+i),ankle=g.getObjectByName('ankle-'+i),sh=g.getObjectByName('shoulder-'+i),el=g.getObjectByName('elbow-'+i),wr=g.getObjectByName('wrist-'+i);
  ball(hip,'thigh',trousers,0,-.225,-.015,.13,.30,.14);
  ball(knee,'shin',trousers,0,-.18,-.015,.105,.25,.11);
  ball(ankle,'shoe','#44332e',0,-.058,.065,.14,.10,.21);
  ball(sh,'sleeve',jacket,0,-.16,-.025,.12,.24,.13);
  ball(el,'forearm',jacket,0,-.14,-.025,.103,.20,.11);
  ball(wr,'hand',skin,0,-.065,.012,.095,.12,.085);
  ball(wr,'thumb',skin,-s*.071,-.028,.05,.035,.065,.034);
 }
 // Head front aligned with animated face ink; head is a solid ellipsoid with a protruding nose.
 const width=a.face==='oval'?.30:a.face==='square'?.355:.345;
 ball(head,'head',skin,0,.025,-.235,width,.385,.34,.70);
 ball(head,'chin',skin,0,-.18,-.19,width*.76,.165,.25,.73);
 ball(head,'nose',skin,0,-.035,.099,.055,.076,.064,.74);
 for(const s of [-1,1])ball(head,'ear',skin,s*width,.015,-.19,.07,.102,.075);
 ball(head,'hair-cap',hair,0,.215,-.26,width*1.04,.235,.34,.95);
 // Individually shaped locks, not a printed texture.
 for(let i=0;i<7;i++){
  const x=(i-3)*width*.25,drop=a.hair==='swept'?i*.022:Math.abs(i-3)*.006;
  const lock=ball(head,'hair-lock',hair,x,.23-drop,-.017,.083,.13+drop,.145,.95);lock.rotation.z=a.hair==='swept'?.3:-(i-3)*.06;
 }
 if(a.hair==='bun')ball(head,'bun',hair,.045,.39,-.35,.18,.17,.18,.96);
 if(a.hair==='bob'||a.hair==='long')for(const s of [-1,1]){
  const m=ball(head,'side-lock',hair,s*width*.9,-.06,-.20,.11,a.hair==='long'?.40:.24,.21,.96);m.rotation.z=-s*.06;
 }
 // Ink facial controls are retained but lifted onto the front of the solid geometry.
 for(const n of head.children)if(n.name==='face-detail'){n.position.z+=.055;}
 if(!costume.animatedFace){
  for(const x of [-.12,.12]){ball(head,'eye','#2a1608',x,.01,.132,.042*a.eyes,.047*a.eyes,.018,.48)}
  ball(head,'mouth','#854536',0,-.155,.112,.065,.014,.018);
 }
 if(a.clothes==='stripe'){
  for(let j=0;j<5;j++)box(body,'stripe','#e2d5b9',0,1.10+j*.13,.10,.52,.034,.025);
 }else if(a.clothes==='vest'){
  for(const s of [-1,1])ball(body,'vest','#594f4a',s*.17,1.42,.045,.17,.45,.11);
 }else if(a.clothes==='collar'){
  for(const s of [-1,1]){const m=box(body,'collar','#f1e5cc',s*.10,1.84,.095,.19,.20,.04);m.rotation.z=s*.45;}
 }
 g.userData.visualStyle='cinematic';
 return g
}
