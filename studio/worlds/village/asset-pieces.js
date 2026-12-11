// Original paper silhouettes; all textures, thickness and lighting use the upstream paper kit.
import * as P from 'papercraft/lib/paperkit-2d.js';
import {propById} from '../../editor/assets.mjs';
const D=P.draw2;
export function propPiece(type,color){
 const spec=propById.get(type);if(!spec)throw Error("Unknown asset "+type);
 const brown='#765537',wood=color,shade=P.shade(color,-.20),light=P.shade(color,.18);
 const dims={...Object.fromEntries([...propById].filter(([,v])=>v.width).map(([k,v])=>[k,[v.width,v.height]])),bench:[2.9,1.4],fence:[3.8,1.8],lantern:[1.3,2.7],well:[2.5,2.4],banana:[4.4,4.7],flower:[1.7,1.4],cart:[3.4,1.6],stall:[3.5,3.4]}[type];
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
 }else if(type==="bridge"){

  poly(shade,[[-2.3,.15],[-1.3,.15],[-.55,.82],[.55,.82],[1.3,.15],[2.3,.15],[2.3,.38],[1.42,.38],[.64,1.05],[-.64,1.05],[-1.42,.38],[-2.3,.38]]);
  for(let i=0;i<9;i++){const x=-2.16+i*.54,y=.35+.58*Math.max(0,1-Math.abs(x)/1.7);rect(wood,x-.06,y,.12,.62,.02);rect(light,x-.09,y+.55,.18,.09,.02)}
  poly(wood,[[-2.3,.98],[-1.35,.98],[-.60,1.58],[.60,1.58],[1.35,.98],[2.3,.98],[2.3,.82],[1.35,.82],[.60,1.42],[-.60,1.42],[-1.35,.82],[-2.3,.82]]);
 }else if(type==="table"){
  for(const x of [-1.10,.93]){rect(shade,x,0,.17,1.28,.02);rect(wood,x+.04,.10,.07,.98)}
  rect(shade,-1.30,1.1,2.6,.19,.02);rect(wood,-1.43,1.29,2.86,.18,.04);rect(light,-1.39,1.40,2.78,.045);
 }else if(type==="crate"){
  for(let i=0;i<6;i++){const x=-.53+i*.2;ell(i%2?'#9cbd65':'#d69b45',x,.82+(i%2)*.12,.16,.15);rect('#657a46',x-.02,.92,.04,.08)}
  rect(wood,-.72,.05,1.44,.66,.06);for(const y of [.18,.38,.58])rect(shade,-.65,y,1.30,.045);for(const x of [-.68,.53])rect(light,x,.08,.14,.64,.02);
 }else if(type==="bicycle"){
  const wheel=(x)=>{ell('#414e49',x,.65,.63,.63);ell('#a9b4a0',x,.65,.49,.49);ell('#e4ddbf',x,.65,.44,.44);for(let j=0;j<8;j++){const a=j*Math.PI/4,xx=x+.43*Math.cos(a),yy=.65+.43*Math.sin(a);poly('#8b9990',[[x-.015,.65],[xx,yy],[x+.015,.65]])}ell('#58665e',x,.65,.095,.095)};
  wheel(-.86);wheel(.86);
  const beam=(a,b,c,d,col,w=.065)=>{let dx=c-a,dy=d-b,l=Math.hypot(dx,dy),nx=-dy/l*w,ny=dx/l*w;poly(col,[[a+nx,b+ny],[c+nx,d+ny],[c-nx,d-ny],[a-nx,b-ny]])};
  beam(-.86,.65,-.32,1.35,wood);beam(-.32,1.35,.29,.65,wood);beam(-.86,.65,.29,.65,wood);beam(-.32,1.35,.60,1.4,wood);beam(.29,.65,.60,1.4,wood);beam(.60,1.4,.86,.65,shade);beam(.6,1.4,.48,1.75,shade);rect('#564e40',-.56,1.41,.45,.12,.04);rect('#564e40',.32,1.74,.36,.09,.03);ell(shade,.29,.65,.14,.14);
 }else if(type==="bus"){
  rect(wood,-2.97,.47,5.94,2.35,.22);rect(shade,-2.97,.53,5.94,.28,.03);rect(light,-2.87,2.62,5.74,.12,.02);
  for(let i=0;i<5;i++){rect('#d9dfd2',-2.72+i*1.03,1.48,.88,.93,.06);rect('#65818a',-2.65+i*1.03,1.56,.74,.77,.04);rect('#bfd0c8',-2.60+i*1.03,2.19,.64,.07)}
  rect('#546d72',2.50,.82,.31,1.60,.03);rect('#f4dfaa',2.73,.95,.20,.28,.04);
  for(const x of [-1.90,1.85]){ell('#3d443e',x,.52,.48,.48);ell('#a3aaa1',x,.52,.25,.25);ell('#626d64',x,.52,.09,.09)}
 }else if(type==="bookcase"){
  rect(shade,-1.30,0,2.60,3.02,.06);rect(wood,-1.17,.12,2.34,2.80,.025);
  for(let j=0;j<4;j++){const y=.15+j*.70;rect(shade,-1.11,y,2.22,.61);for(let i=0;i<9;i++){const x=-1.06+i*.23;const c=['#a95c4c','#d3b76d','#648783','#c9ba94'][ (i+j)%4 ];rect(c,x,y+.08,.19,.31+(i%3)*.07,.018);rect('#e5d7b7',x+.025,y+.16,.14,.035)}rect(light,-1.19,y,2.38,.085)}
  rect(light,-1.31,2.94,2.62,.12,.02);
 }else if(type==="blackboard"){
  for(const x of [-1.55,1.40])rect(shade,x,0,.15,2.70,.02);rect('#b8915e',-1.86,.80,3.72,1.95,.08);rect(wood,-1.73,.94,3.46,1.68,.04);rect(light,-1.8,.79,3.60,.10);
  for(const y of [1.30,1.56,1.95]){rect('#d5debe',-1.47,y,1.52+(y===1.56?.58:0),.045,.015)}
  for(let i=0;i<5;i++)ell('#d5debe',.85+i*.12,1.84+.20*Math.sin(i),.035,.035);rect('#e9dfca',.77,.84,.24,.07,.02);
 }else if(type==="desk"){
  for(const x of [-.76,.63])rect(shade,x,0,.13,1.34,.02);rect(wood,-.87,.68,1.74,.61,.04);rect(light,-.98,1.27,1.96,.18,.04);rect(shade,-.79,.94,1.58,.06);
  rect('#c1b67c',-.39,1.45,.78,.055,.015);rect('#f1e7cb',-.34,1.50,.68,.055,.015);
 }else if(type==="mushroom"){
  for(const [x,h,w] of [[-.65,.9,.38],[0,1.45,.60],[.66,.75,.37]]){rect('#e0cba5',x-.105,0,.21,h*.75,.07);ell(shade,x,h*.72,w,.15);ell(wood,x,h*.85,w,h*.30);for(let j=0;j<4;j++)ell('#ead9ba',x-w*.55+j*w*.34,h*.91+(j%2)*.08,.065,.045)}
 }else if(type==="pine"){
  rect('#806144',-.17,0,.34,4.65,.03);
  for(const [y,w,h] of [[.62,3.3,2.9],[1.9,2.8,2.7],[3.23,2.15,2.42]]){poly(shade,[[-w/2,y],[0,y+h],[w/2,y]]);poly(wood,[[-w/2,y],[0,y+h],[0,y+.13]]);poly(light,[[0,y+h],[w*.31,y+.13],[0,y+.19]])}
 }else if(type==="arch"){
  for(const x of [-1.65,1.48]){rect(shade,x,0,.17,2.9,.03);rect(wood,x-.11,0,.39,.28,.04)}
  poly(wood,[[-1.86,2.76],[-1.1,3.36],[1.1,3.36],[1.86,2.76],[1.76,2.56],[1.05,3.08],[-1.05,3.08],[-1.76,2.56]]);
  for(let i=0;i<9;i++){const x=-1.55+i*.38,y=2.95+.25*Math.sin(i*Math.PI/8);ell('#65835b',x,y,.28,.17);ell('#d99586',x+.06,y+.12,.085,.075)}
 }else if(type==="windmill"){
  poly(wood,[[-.85,0],[.85,0],[.58,3.65],[-.58,3.65]]);poly(shade,[[0,4.2],[-.83,3.58],[.83,3.58]]);rect('#675e48',-.25,0,.5,1.04,.05);rect('#e6ca88',-.19,2.25,.38,.48,.03);
  for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx;poly('#896e4f',[[0+nx*.07,3.45+ny*.07],[dx*2.1+nx*.07,3.45+dy*2.1+ny*.07],[dx*2.1-nx*.07,3.45+dy*2.1-ny*.07],[-nx*.07,3.45-ny*.07]]);poly('#e2cda7',[[dx*.68,3.45+dy*.68],[dx*2.03,3.45+dy*2.03],[dx*2.03+nx*.38,3.45+dy*2.03+ny*.38],[dx*.68+nx*.28,3.45+dy*.68+ny*.28]])}
  ell(shade,0,3.45,.18,.18);
 }else if(type==="stall"){
  for(const x of [-1.30,1.14])rect(brown,x,0,.16,2.94);
  rect(wood,-1.4,.1,2.8,1.03,.04);rect(light,-1.48,1.13,2.96,.16);
  for(let i=0;i<6;i++)rect(i%2?wood:shade,-1.63+i*.55,2.43,.55,.48,.04);
  poly(shade,[[-1.72,2.91],[0,3.39],[1.72,2.91]]);
  for(let i=0;i<5;i++)ell(i%2?'#b87a40':'#8c9a50',-1.02+i*.5,1.40,.22,.14);
 }
 },{w:dims[0],h:dims[1],name:type});
}
