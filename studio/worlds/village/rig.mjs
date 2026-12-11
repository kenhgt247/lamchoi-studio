// Local deterministic FK poses. Angles are radians; each joint has a separate pivot.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function gaitJoints(distance,gait){
 const phase=distance/1.2*Math.PI, v=clamp(gait,0,1.9);
 return [0,1].map(i=>{
  const p=phase+i*Math.PI;
  const swing=Math.max(0,Math.sin(p));
  return {knee:(.08+.68*swing)*v,ankle:-.24*swing*v,elbow:-.18*v-.25*v*Math.max(0,Math.cos(p)),wrist:.08*Math.sin(p)*v};
 });
}
export function clipJoints(a,base){
 const w=clamp(a.weight??0,0,1),u=clamp(a.u??0,0,1),t=a.elapsed??0;
 const pose=base.map(x=>({...x}));
 const set=(i,key,target,weight=w)=>pose[i][key]+= (target-pose[i][key])*weight;
 switch(a.type){
  case 'wave':set(0,'elbow',-.85);set(0,'wrist',.35*Math.sin(t*8));break;
  case 'bow':for(let i=0;i<2;i++){set(i,'knee',.14);set(i,'elbow',-.2)}break;
  case 'jump':{const flex=Math.sin(Math.PI*u);for(let i=0;i<2;i++){set(i,'knee',.9*flex,1);set(i,'ankle',-.25*flex,1);set(i,'elbow',-.45*flex,1)}break}
  case 'sit':for(let i=0;i<2;i++){set(i,'knee',1.48);set(i,'ankle',-.13);set(i,'elbow',-.65)}break;
  case 'work':for(let i=0;i<2;i++){set(i,'elbow',-.72-.24*Math.sin(t*5+i*Math.PI));set(i,'wrist',.17*Math.cos(t*5+i*Math.PI))}break;
 }
 return pose.map(p=>({knee:clamp(p.knee,0,1.6),ankle:clamp(p.ankle,-.65,.45),elbow:clamp(p.elbow,-1.75,0),wrist:clamp(p.wrist,-.6,.6)}));
}
export function speechJoints(base,speech){
 const w=clamp(speech.weight??0,0,1),t=speech.elapsed??0;
 return base.map((p,i)=>i===0?{...p,elbow:clamp(p.elbow-w*(speech.gesture==='wave'?.55:speech.gesture==='talk'?.25:0),-1.75,0),wrist:clamp(p.wrist+(speech.gesture==='wave'?.18*Math.sin(t*8)*w:0),-.6,.6)}:{...p});
}
// Joint pivots: hip .95 high; upper/lower links .45/.39; sole offset .13.
// Estimate vertical sole coordinate after rotations, without teleport or full IK.
export function soleY(hip,knee,ankle){return .95-.45*Math.cos(hip)-.39*Math.cos(hip+knee)-.13*Math.cos(hip+knee+ankle)}
