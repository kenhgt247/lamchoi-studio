import * as P from 'papercraft/lib/paperkit-2d.js';
import {createQuest} from '../../editor/game.mjs';
const D=P.draw2;
function token(kind){
 return P.drawnPiece((g,ink)=>{
  g.fillStyle=ink('#f7e2a2');D.ell(g,0,.82,.55,.55);
  if(kind==="star"){g.fillStyle=ink('#d5a03a');D.poly(g,Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?.22:.46;return[r*Math.cos(a),.82+r*Math.sin(a)]}))}
  else if(kind==="book"){g.fillStyle=ink('#4f7c83');D.rect(g,-.32,.48,.64,.69,.045);g.fillStyle=ink('#e9e3cd');D.rect(g,-.25,.54,.50,.56,.02);g.fillStyle=ink('#8d6551');D.rect(g,-.02,.54,.04,.56)}
  else{for(let i=0;i<5;i++){const a=i*Math.PI*2/5;g.fillStyle=ink('#c76b7d');D.ell(g,.22*Math.cos(a),.82+.22*Math.sin(a),.16,.15)}g.fillStyle=ink('#d5a03a');D.ell(g,0,.82,.12,.12)}
 },{w:1.2,h:1.4,name:'quest '+kind});
}
export function mountQuest(H,game,hero,npc,place,capture){
 const quest=createQuest(game),meshes=game.items.map(a=>({id:a.id,node:place(token(a.kind),a.x,a.z,{cross:true,sway:.25})}));
 const hud=document.getElementById('quest-hud'),title=document.getElementById('quest-title'),score=document.getElementById('quest-score'),timer=document.getElementById('quest-timer'),message=document.getElementById('quest-message'),start=document.getElementById('quest-start'),interact=document.getElementById('quest-interact'),reset=document.getElementById('quest-reset');
 let clock=0;
 const position=()=>hero.group.position, target=()=>npc.group.position;
 function paint(){
  const s=quest.snapshot();
  for(const m of meshes)m.node.group.visible=!s.collected.includes(m.id);
  if(capture)return;
  title.textContent=game.title;score.textContent=s.collected.length+"/"+s.total+" · "+s.score+" điểm";
  timer.textContent=s.remaining===null?"Không giới hạn":s.remaining+" giây";
  message.textContent=s.message;start.hidden=s.status!=="ready";interact.hidden=s.status!=="playing";interact.disabled=!quest.nearby(position(),target());reset.hidden=s.status==="ready";
  hud.dataset.state=s.status;
 }
 function use(){quest.interact(position(),target(),clock);paint()}
 function restart(){quest.reset();hero.group.position.set(hero.group.position.x,hero.group.position.y,hero.group.position.z);paint()}
 start.onclick=()=>{quest.start(clock);paint()};
 interact.onclick=use;reset.onclick=()=>{H.restart?.();restart()};
 addEventListener('keydown',e=>{if(e.key.toLowerCase()==="e"&&!e.repeat){e.preventDefault();use()}});
 H.onRestart(()=>{clock=0;quest.reset();paint()});
 H.onStep((t,dt)=>{clock=t;quest.tick(t);paint()});
 if(!capture)hud.hidden=false;paint();
 return {snapshot:quest.snapshot,interact:use,get player(){const p=position();return{x:p.x,z:p.z}}};
}
