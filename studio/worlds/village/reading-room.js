// An original open-front reading room; identical furniture layout for both renderers.
import {styleById} from '../../editor/styles.mjs';
export function buildReadingRoom(H,p){
 const T=H.THREE,style=styleById.get(p.visualStyle),cozy=p.visualStyle!=='cinematic',P=style.palette;
 const room=new T.Group();room.name='reading-room';H.scene.add(room);
 const mats=new Map();
 function material(color,grain=false){
  const key=color+grain;
  if(!mats.has(key)){
   let map=null;
   if(grain&&cozy){const cv=document.createElement('canvas');cv.width=cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,128,128);let n=13;for(let i=0;i<2000;i++){n=(n*16807)%2147483647;const x=n%128;n=(n*16807)%2147483647;const y=n%128;ctx.fillStyle=i%2?'rgba(255,255,255,.07)':'rgba(58,37,18,.045)';ctx.fillRect(x,y,1+(i%4),1)}map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;}
   mats.set(key,new T.MeshStandardMaterial({color:map?'#ffffff':color,map,roughness:cozy?1:.78}));
  }return mats.get(key);
 }
 function mesh(n,geo,col,x,y,z,grain=true){const m=new T.Mesh(geo,material(col,grain));m.name=n;m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;room.add(m);return m}
 const box=(n,c,x,y,z,w,h,d)=>mesh(n,new T.BoxGeometry(w,h,d),c,x,y,z);
 function oval(n,c,x,y,z,w,h,d){const m=mesh(n,new T.SphereGeometry(1,20,14),c,x,y,z);m.scale.set(w,h,d);return m}
 H.printGround(({washes})=>washes([P.wall,p.world.ground,P.wood]));
 box('floor',P.wood,0,-.07,-.4,21,.12,14.4);
 for(let i=0;i<22;i++)box('floor-plank',i%2?P.wood:'#ad8664',-10.0+i*.94,-.005,-.4,.925,.018,14.35);
 box('back-wall',P.wall,0,4,-7.25,21,8,.22);
 box('side-wall',P.wall,-10.5,3.6,-2.8,.22,7.2,9);
 box('baseboard',P.wood,0,.20,-7.08,21,.4,.12);
 box('rug',P.rug,0,.024,0,8.5,.035,4.8);
 for(const z of [-2.23,2.23]){box('rug-border','#d7c6a7',0,.052,z,8.35,.015,.12);if(cozy)for(let i=0;i<30;i++)box('rug-fringe','#d9c4a3',-4.2+i*.28,.027,z*1.09,.07,.015,.26)}
 // Window inset is a painted view, framed by solid wooden mullions.
 box('window-frame',P.wood,-5.8,4.55,-7.05,4.4,3.45,.20);
 box('window-sky','#9cbec0',-5.8,4.55,-6.91,4.05,3.12,.065);
 oval('window-hill','#74936f',-6.8,3.55,-6.84,1.05,.48,.06);
 oval('window-hill','#89a584',-5.0,3.55,-6.84,1.0,.42,.06);
 box('window-cross',P.wood,-5.8,4.55,-6.78,.11,3.12,.13);
 box('window-cross',P.wood,-5.8,4.55,-6.78,4.05,.11,.13);
 box('sill',P.wood,-5.8,2.94,-6.75,4.5,.16,.5);
 // Bookcase with individually shaped books, spine bands, and small ceramics.
 const bx=3.8,bz=-6.32;
 box('shelf-back',P.wood,bx,2.7,bz,4.2,5.4,.20);
 for(const x of [bx-2.1,bx+2.1])box('shelf-side',P.wood,x,2.7,bz+.45,.18,5.4,1);
 for(let j=0;j<5;j++)box('shelf',P.wood,bx,.15+j*1.26,bz+.45,4.3,.18,1.05);
 const cols=['#bd765d','#77959a','#c7ab66','#596d63','#d8c7a5','#8f676a'];
 for(let row=0;row<4;row++)for(let i=0;i<10;i++){
  const h=.63+((i*7+row*3)%5)*.075,x=bx-1.72+i*.38,y=.26+row*1.26+h/2,z=bz+.69;
  box('book',cols[(i+row)%cols.length],x,y,z,.31,h,.48);
  box('book-band','#e1d5b6',x,y+h*.29,z+.252,.24,.045,.015);
 }
 // Upholstered armchair, low side table, lamp and plant in the back of the room.
 const ax=-4.0,az=-3.8;
 if(cozy){
  box('chair-seat',P.accent,ax,.85,az,2.35,.42,1.9);box('chair-back',P.accent,ax,2.06,az-.84,2.35,2.45,.40);
  for(const s of [-1,1])box('chair-arm',P.accent,ax+s*1.13,1.32,az,.35,1.02,1.95);
 }else{
  oval('chair-seat',P.accent,ax,.88,az,1.25,.27,1.04);oval('chair-back',P.accent,ax,2.02,az-.84,1.22,1.33,.38);
  for(const s of [-1,1])oval('chair-arm',P.accent,ax+s*1.08,1.36,az,.32,.40,1.02);
 }
 for(const x of [ax-.85,ax+.85])for(const z of [az-.68,az+.68])box('chair-leg',P.wood,x,.33,z,.20,.66,.20);
 box('side-table',P.wood,-7.3,1.23,-3.8,1.65,.18,1.65);
 for(const x of [-7.93,-6.67])for(const z of [-4.43,-3.17])box('table-leg',P.wood,x,.59,z,.16,1.18,.16);
 mesh('lamp-stem',new T.CylinderGeometry(.055,.075,1.18,16),P.wood,-7.3,1.94,-3.8);
 mesh('lamp-shade',new T.CylinderGeometry(.32,.62,.67,cozy?12:32),'#e7bd78',-7.3,2.64,-3.8);
 const lamp=new T.PointLight('#ffd19c',7,7,2);lamp.position.set(-7.3,2.35,-3.8);room.add(lamp);
 mesh('plant-pot',new T.CylinderGeometry(.55,.4,.73,cozy?12:28),'#ad7853',7.5,.37,-3.9);
 for(let i=0;i<8;i++){const a=i*Math.PI/4,m=oval('plant-leaf','#6c967e',7.5+Math.cos(a)*.35,1.14+(i%3)*.22,-3.9+Math.sin(a)*.35,.17,.55,.055);m.rotation.z=-Math.cos(a)*.65;m.rotation.x=Math.sin(a)*.65;}
 box('picture-frame',P.wood,0,4.85,-7.04,1.65,1.75,.14);
 box('picture','#d5b686',0,4.85,-6.95,1.36,1.46,.06);
 oval('picture-sun','#bf785b',.26,5.13,-6.90,.28,.28,.03);
 oval('picture-hill','#64877d',-.25,4.49,-6.89,.48,.26,.03);
 return [{group:room}]
}
