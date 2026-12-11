// Làm Chơi's new plant shapes; prints and thickness use the MIT Papercraft kit.
import * as P from 'papercraft/lib/paperkit-2d.js';
const D=P.draw2;
export function rice(h=1.7, seed=1){
 const r=P.rng(seed);
 return P.drawnPiece((g,ink)=>{
   for(let i=0;i<5;i++){const x=(i-2)*.12*h, y=h*(.72+.25*r()), dx=(i-2)*.13*h;
     g.fillStyle=ink(i%2?'#677744':'#80934e'); D.poly(g,[[x-.035*h,0],[x+.04*h,0],[x+dx+.045*h,y],[x+dx,y]]);
     g.fillStyle=ink('#a6ae64'); D.poly(g,[[x,.24*h],[x-.31*h,.65*h],[x-.05*h,.55*h]]);
     g.fillStyle=ink('#c9a14e');for(let k=0;k<4;k++)D.ell(g,x+dx-.025*h+k*.018*h,y-k*.058*h,.065*h,.038*h);
   }
 },{w:h*1.15,h:h*1.1,name:'rice'});
}
export function lotus(h=1.45){
 return P.drawnPiece((g,ink)=>{
   g.fillStyle=ink('#63895c');D.rect(g,-.035*h,0,.07*h,.78*h);D.ell(g,-.29*h,.27*h,.31*h,.12*h);
   g.fillStyle=ink('#809e67');D.ell(g,.25*h,.39*h,.26*h,.12*h);
   g.fillStyle=ink('#b95770');for(let i=-2;i<=2;i++)D.ell(g,i*.11*h,.79*h+(.12-.04*Math.abs(i))*h,.115*h,.16*h);
   g.fillStyle=ink('#efb4b6');D.ell(g,0,.92*h,.11*h,.17*h);
   g.fillStyle=ink('#e4ba63');D.ell(g,0,.79*h,.075*h,.045*h);
 },{w:h*1.3,h:h*1.18,name:'lotus'});
}
export function bamboo(h=6){
 return P.drawnPiece((g,ink)=>{
  for(let i=0;i<3;i++){let x=(i-1)*.16*h,dx=(i-1)*.07*h;
   g.fillStyle=ink(i===1?'#77904e':'#526c43');D.poly(g,[[x-.027*h,0],[x+.027*h,0],[x+dx+.022*h,h*.96],[x+dx-.018*h,h*.96]]);
   for(let j=1;j<5;j++){let y=h*j*.18;g.fillStyle=ink('#c2b477','print');D.rect(g,x+dx*y/h-.03*h,y,.06*h,.018*h);let k=j%2?1:-1;g.fillStyle=ink(j%2?'#94a35f':'#647e47');D.poly(g,[[x+dx*y/h,y],[x+dx*y/h+k*.22*h,y+.09*h],[x+dx*y/h+k*.12*h,y+.12*h]]);}
  }
 },{w:h*.85,h:h*1.02,name:'bamboo'});
}
export function villageSign(){
 return P.drawnPiece((g,ink)=>{g.fillStyle=ink('#805b38');D.rect(g,-.06,0,.12,1.8);g.fillStyle=ink('#b47a43');D.rect(g,-.8,1.1,1.6,.62,.06);g.fillStyle=ink('#e8c998','print');D.rect(g,-.72,1.18,1.44,.46,.04);g.fillStyle=ink('#62432c','print');D.rect(g,-.56,1.35,1.12,.07,.015);},{w:1.7,h:1.8,name:'village sign'});
}
