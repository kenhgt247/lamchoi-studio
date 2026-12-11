// Original paper architecture and forest geometry for World Studio.
import * as P from 'papercraft/lib/paperkit-2d.js';
import {makeCard} from 'papercraft/lib/paperkit-3d.js';
import {boxHouse} from 'papercraft/examples/built-ground.js';
import {worldById} from '../../editor/worlds.mjs';
const D=P.draw2;
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const oval=(x,z,rx,rz)=>Array.from({length:48},(_,i)=>[x+Math.cos(i*Math.PI/24)*rx,z+Math.sin(i*Math.PI/24)*rz]);
const line=(g,X,Z,ppu,x,z,xx,zz,color,width=.08)=>{g.strokeStyle=color;g.lineWidth=width*ppu;g.beginPath();g.moveTo(X(x),Z(z));g.lineTo(X(xx),Z(zz));g.stroke()};
export function buildEnvironment(H,p){
 const W=p.world,theme=W.theme,style=worldById.get(theme),r=P.rng(p.seed),objects=[];
 const reserved=(x,z,rad=2)=>p.characters.some(c=>Math.hypot(c.x-x,c.z-z)<rad+1.8)||W.houses.some(h=>Math.abs(h.x-x)<h.w/2+rad&&Math.abs(h.z-z)<h.d/2+rad)||W.props.some(a=>Math.hypot(a.x-x,a.z-z)<rad+1.5);
 const put=(piece,x,z,opts={})=>{const n=H.popup(...piece,{x,z,...opts});objects.push(n);return n};
 const block=(node,x,z,height,yaw=0,solid=0)=>{const n=H.popup(null,null,{node,x,z,height,yaw,solid});objects.push(n);return n};
 const pond=W.pond,wet=(x,z)=>((x-pond.x)/pond.rx)**2+((z-pond.z)/pond.rz)**2<1.05;
 H.printGround(({g,ppu,X,Z,rnd,washes,torn,band})=>{
   washes(theme==='city'?['#aab3b1',W.ground,'#cdd0c8']:theme==='school'?['#b1b89c',W.ground,'#dbd8bd']:['#6d835e',W.ground,'#a4b18a']);
   if(theme==='city'){
    torn(rect(0,-2,11,76),'#d3cfc0');torn(rect(0,-2,7,76),W.path);
    for(let z=-38;z<35;z+=4)line(g,X,Z,ppu,0,z,0,z+1.7,'#e9dba5',.13);
    for(const x of [-3.3,3.3])line(g,X,Z,ppu,x,-40,x,36,'#e7e5d8',.12);
    for(let i=0;i<7;i++)torn(rect(-2.85+i*.95,-4,.52,2.2),'#e8e7d9');
    for(const x of [-4.6,4.6])for(let z=-38;z<36;z+=2)line(g,X,Z,ppu,x-.65,z,x+.65,z,'#9ca29b',.045);
   }else if(theme==='school'){
    torn(rect(0,-2,24,29),'#a7ae96');torn(rect(0,-2,22,27),W.path);
    torn(rect(0,7,12,9),'#8aaf8e');
    for(const z of [2.5,11.5])line(g,X,Z,ppu,-6,z,6,z,'#e8ead5',.10);
    for(const x of [-6,6])line(g,X,Z,ppu,x,2.5,x,11.5,'#e8ead5',.10);
    line(g,X,Z,ppu,0,2.5,0,11.5,'#e8ead5',.10);
    const circle=oval(0,7,1.8,1.8);for(let i=0;i<circle.length;i++)line(g,X,Z,ppu,...circle[i],...circle[(i+1)%circle.length],'#e8ead5',.07);
   }else{
    torn(oval(pond.x,pond.z,pond.rx+1,pond.rz+1),'#b7bfa0');torn(oval(pond.x,pond.z,pond.rx,pond.rz),W.water);torn(oval(pond.x,pond.z,pond.rx*.68,pond.rz*.68),'#3e777a');
    torn(band(z=>1.5*Math.sin(z*.13),()=>2),W.path);
    for(let i=0;i<500;i++){const x=-40+rnd()*80,z=-38+rnd()*73;if(wet(x,z)||Math.abs(x-1.5*Math.sin(z*.13))<2.4)continue;line(g,X,Z,ppu,x,z,x+.15,z-.28,i%2?'#698257':'#c0caa1',.05)}
   }
   for(const field of W.fields){torn(rect(field.x,field.z,field.w,field.d),W.rice)}
 });
 if(style.pond)H.walk.block(wet);
 function facade(w,h,wall,school){
  return P.drawnPiece((g,ink)=>{
   g.fillStyle=ink(wall);D.rect(g,-w/2,0,w,h,.025);
   g.fillStyle=ink(P.shade(wall,-.18));D.rect(g,-w/2,0,w,.24);D.rect(g,-w/2,h-.24,w,.24);
   const floors=Math.max(1,Math.floor(h/1.65)),cols=Math.max(2,Math.floor(w/1.25));
   for(let y=0;y<floors;y++){for(let j=0;j<cols;j++){const x=-w/2+(j+.5)*w/cols,yy=.70+y*(h-.8)/floors;
    if(y===0&&j===Math.floor(cols/2)){g.fillStyle=ink('#4b6464');D.rect(g,x-.28,.12,.56,1.05,.03);continue}
    g.fillStyle=ink('#b1b0a0');D.rect(g,x-.40,yy-.06,.8,.72,.04);
    g.fillStyle=ink(school?'#5c817b':'#516b7b');D.rect(g,x-.32,yy,.64,.58,.03);
    g.fillStyle=ink('#d9e1ce','print');D.rect(g,x-.025,yy,.05,.58);D.rect(g,x-.32,yy+.27,.64,.04);
   }
   if(y>0){g.fillStyle=ink(P.shade(wall,-.12),'print');D.rect(g,-w/2,.38+y*(h-.8)/floors,w,.07)}
   }
  },{w,h:h+.05,name:'building facade'})
 }
 function building(h,i){
  const T=H.THREE,school=theme==='school',height=school?h.wallH*1.4:h.wallH*2.2,wall=school?'#e1d0a3':['#d8c5a8','#b4c6c8','#c3b8ae'][i%3],g=new T.Group();
  const core=new T.Mesh(new T.BoxGeometry(h.w-.10,height-.06,h.d-.10),new T.MeshStandardMaterial({color:wall,roughness:.95}));core.position.y=(height-.06)/2;core.castShadow=true;core.receiveShadow=true;g.add(core);
  for(const [w,z,x,yaw] of [[h.w,h.d/2,0,0],[h.w,-h.d/2,0,Math.PI],[h.d,0,h.w/2,Math.PI/2],[h.d,0,-h.w/2,-Math.PI/2]]){
   const [pts,paint]=facade(w,height,wall,school);const m=makeCard(pts,{paint,paper:H.paper,thickness:.05,edgeWidth:.04,pxPerUnit:48,seed:800+i,back:'mirror',folds:[]});
   m.position.set(x,0,z);m.rotation.y=yaw;g.add(m)
  }
  const cap=new T.Mesh(new T.BoxGeometry(h.w+.25,.24,h.d+.25),new T.MeshStandardMaterial({color:h.roof,roughness:1}));cap.position.y=height+.08;cap.castShadow=true;g.add(cap);
  return block(g,h.x,h.z,height+.2,h.yaw,Math.min(h.w,h.d)/2)
 }
 for(let i=0;i<W.houses.length;i++){const h=W.houses[i];if(theme==='forest'){const n=boxHouse({...h,colors:{wall:'#bd9a70',roof:h.roof,window:'#f0cb83',door:'#665740',ink:W.ink},paper:H.paper,seed:90+i,print:H.cardOpts(h.x,h.z)});block(n,h.x,h.z,h.wallH+h.roofH,h.yaw,Math.min(h.w,h.d)/2)}else building(h,i)}
 const lamp=P.drawnPiece((g,ink)=>{g.fillStyle=ink('#626e67');D.rect(g,-.055,0,.11,4.0,.015);D.rect(g,-.30,3.85,.60,.13,.04);g.fillStyle=ink('#e7d7a0');D.rect(g,-.22,3.62,.44,.25,.05);},{w:.65,h:4.1,name:'street lamp'});
 const pine=P.drawnPiece((g,ink)=>{g.fillStyle=ink('#795a3c');D.rect(g,-.17,0,.34,5.2);for(const [y,w,h] of [[.8,3.3,3.6],[2.3,2.8,3.4],[3.8,2.1,3.0]]){g.fillStyle=ink('#486b50');D.poly(g,[[-w/2,y],[0,y+h],[w/2,y]]);g.fillStyle=ink('#789365');D.poly(g,[[0,y+h],[w*.34,y+.2],[0,y+.45]])}},{w:3.5,h:7,name:'pine'});
 const rock=P.drawnPiece((g,ink)=>{g.fillStyle=ink('#9da59b');D.poly(g,[[-1.05,0],[-1.0,.55],[-.42,1.0],[.5,.91],[1.08,.38],[.95,0]]);g.fillStyle=ink('#73817b');D.poly(g,[[-.42,1],[.5,.91],[1.08,.38],[.4,.18],[-.23,.35]]);},{w:2.2,h:1.08,name:'rock'});
 const flag=P.drawnPiece((g,ink)=>{g.fillStyle=ink('#748078');D.rect(g,-.07,0,.14,6);g.fillStyle=ink('#b94e3c');D.rect(g,0,4.2,2.25,1.48);g.fillStyle=ink('#e8c759');const pts=Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,rad=i%2?.18:.40;return[1.12+rad*Math.cos(a),4.94+rad*Math.sin(a)]});D.poly(g,pts)},{w:2.5,h:6.1,name:'school flag'});
 if(theme==='city'){
  const mat=H.printed(...lamp);
  for(const x of [-5.8,5.8])for(const z of [-23,-12,0,12])if(!reserved(x,z,.6))put(lamp,x,z,{materials:mat,solid:.12});
 }else if(theme==='school'){
  put(flag,-8,-2,{solid:.15});
  const goal=P.drawnPiece((g,ink)=>{g.fillStyle=ink('#e0e5d9');D.rect(g,-1.2,0,.12,1.6);D.rect(g,1.08,0,.12,1.6);D.rect(g,-1.2,1.48,2.4,.12);for(let i=0;i<9;i++)D.rect(g,-1.02+i*.25,0,.035,1.46);for(let i=1;i<6;i++)D.rect(g,-1.08,i*.24,2.16,.03)},{w:2.45,h:1.65,name:'goal'});
  put(goal,0,2.6,{solid:.2});put(goal,0,11.4,{solid:.2});
 }else{
  const mat=H.printed(...pine,{cross:true}),rockMat=H.printed(...rock,{cross:true});
  for(let z=-30;z<=17;z+=6)for(let x=-24;x<=24;x+=6){
   const xx=x+(r()-.5)*2,zz=z+(r()-.5)*2;if(Math.abs(xx)<5||wet(xx,zz)||reserved(xx,zz,2)||r()<.15)continue;
   put(pine,xx,zz,{cross:true,scale:.7+r()*.5,solid:.3,materials:mat,sway:.3})
  }
  for(const [x,z] of [[-6,2],[8,-6],[8,10],[-6,-12],[15,-18]])if(!reserved(x,z,1)&&!wet(x,z))put(rock,x,z,{cross:true,materials:rockMat,solid:.5});
 }
 return objects;
}
