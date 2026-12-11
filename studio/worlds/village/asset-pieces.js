// Original paper silhouettes; all textures, thickness and lighting use the upstream paper kit.
import * as P from 'papercraft/lib/paperkit-2d.js';
import {propById} from '../../editor/assets.mjs';
const D=P.draw2;
export function propPiece(type,color){
 const spec=propById.get(type);if(!spec)throw Error("Unknown asset "+type);
 const brown='#765537',wood=color,shade=P.shade(color,-.20),light=P.shade(color,.18);
 const dims={bench:[2.9,1.4],fence:[3.8,1.8],lantern:[1.3,2.7],well:[2.5,2.4],banana:[4.4,4.7],flower:[1.7,1.4],cart:[3.4,1.6],stall:[3.5,3.4]}[type];
 return P.drawnPiece((g,ink)=>{
 const rect=(c,x,y,w,h,r=0)=>{g.fillStyle=ink(c);D.rect(g,x,y,w,h,r)};
 const ell=(c,x,y,rx,ry)=>{g.fillStyle=ink(c);D.ell(g,x,y,rx,ry)};
 const poly=(c,pts)=>{g.fillStyle=ink(c);D.poly(g,pts)};
 if(type==="bench"){
  for(const x of [-1.05,.88])rect(brown,x,0,.18,.83,.02);
  rect(wood,-1.4,.67,2.8,.2,.04);
  for(const x of [-1.1,1.0])rect(shade,x,.7,.12,.65);
  rect(wood,-1.35,.98,2.7,.22,.04);rect(light,-1.35,1.22,2.7,.15,.03);
 }else if(type==="fence"){
  for(const y of [.35,1.13])rect(brown,-1.8,y,3.6,.16,.02);
  for(let i=0;i<7;i++){const x=-1.77+i*.55;poly(wood,[[x,0],[x+.23,0],[x+.23,1.58],[x+.12,1.79],[x,1.58]]);rect(shade,x+.02,.39,.19,.055);rect(shade,x+.02,1.18,.19,.055)}
 }else if(type==="lantern"){
  rect(brown,-.065,0,.13,2.67,.02);rect('#9b7046',-.4,2.5,.8,.12,.02);
  ell(wood,.21,1.92,.43,.47);ell(light,.21,1.92,.28,.44);rect(shade,-.02,2.36,.46,.11,.02);rect(shade,.04,1.43,.34,.10,.02);
  for(let i=0;i<4;i++)rect('#d7ae65',.09+i*.07,1.13,.022,.30);
 }else if(type==="well"){
  rect(brown,-.91,.36,.15,1.73);rect(brown,.76,.36,.15,1.73);
  ell(shade,0,.51,1.15,.26);rect(wood,-1.15,0,2.3,.54,.10);ell(light,0,.54,1.15,.24);ell('#4e6b65',0,.55,.9,.15);
  for(let i=0;i<5;i++)rect(shade,-1.04+i*.44,.13,.035,.31);
  poly('#a15f41',[[-1.24,1.99],[0,2.39],[1.24,1.99],[1.04,1.89],[-1.04,1.89]]);
  rect(brown,-.53,1.42,1.06,.11);rect('#9c7950',-.025,.73,.05,.72);
 }else if(type==="banana"){
  poly('#88934e',[[-.18,0],[.20,0],[.11,3.55],[-.08,3.55]]);
  for(const [dx,dy] of [[-2,3.9],[-1.62,2.8],[-.85,4.55],[.86,4.62],[1.98,3.98],[1.7,2.85]]){
   const sign=Math.sign(dx);poly(wood,[[0,3.45],[dx*.45,dy+.12],[dx,dy],[dx*.80,dy-.42],[dx*.27,3.30]]);poly(light,[[0,3.45],[dx,dy],[dx*.95,dy-.07],[dx*.22,3.39]]);
  }
 }else if(type==="flower"){
  for(let i=0;i<5;i++){const x=(i-2)*.27,y=.78+(i%3)*.16;rect('#617c46',x-.028,0,.056,y);ell('#72954e',x-.13,.37,.18,.09);for(let j=0;j<5;j++){const a=j*Math.PI*2/5;ell(wood,x+Math.cos(a)*.12,y+Math.sin(a)*.12,.13,.11)}ell('#e5be61',x,y,.09,.09)}
 }else if(type==="cart"){
  rect(brown,-1.35,.65,2.1,.15);rect(wood,-1.4,.78,2.15,.55,.04);
  for(let i=0;i<4;i++)rect(shade,-1.30,.84+i*.11,1.93,.035);
  for(const x of [-.93,.43]){ell('#63472f',x,.39,.39,.39);ell(light,x,.39,.29,.29);ell(brown,x,.39,.08,.08);for(let j=0;j<4;j++)poly(brown,[[x-.025,.39],[x+.28*Math.cos(j*Math.PI/2),.39+.28*Math.sin(j*Math.PI/2)],[x+.025,.42]])}
  poly(brown,[[.65,.8],[1.65,1.02],[1.65,1.13],[.65,.91]]);
 }else if(type==="stall"){
  for(const x of [-1.30,1.14])rect(brown,x,0,.16,2.94);
  rect(wood,-1.4,.1,2.8,1.03,.04);rect(light,-1.48,1.13,2.96,.16);
  for(let i=0;i<6;i++)rect(i%2?wood:shade,-1.63+i*.55,2.43,.55,.48,.04);
  poly(shade,[[-1.72,2.91],[0,3.39],[1.72,2.91]]);
  for(let i=0;i<5;i++)ell(i%2?'#b87a40':'#8c9a50',-1.02+i*.5,1.40,.22,.14);
 }
 },{w:dims[0],h:dims[1],name:type});
}
