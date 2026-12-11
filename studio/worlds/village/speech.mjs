// Deterministic audio-driven jaw motion, independent of render frame rate.
export const GESTURES=["talk","wave","calm","none"];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function validateSpeech(tracks,project){
 if(!Array.isArray(tracks)||tracks.length!==project.lines.length)throw Error("Speech tracks do not match project");
 return tracks.map((s,i)=>{
  const l=project.lines[i];
  if(!s||s.id!==l.id||s.speaker!==l.speaker||s.at!==l.at||s.gesture!==l.gesture||!GESTURES.includes(s.gesture)||s.fps!==30||!Number.isFinite(s.duration)||s.duration<=0||s.at+s.duration>project.duration||!Array.isArray(s.mouth)||s.mouth.length!==Math.ceil(s.duration*30-1e-8)||s.mouth.some(v=>!Number.isFinite(v)||v<0||v>1))throw Error("Invalid speech animation "+l.id);
  return s;
 });
}
export function speechAt(tracks,id,t){
 const s=tracks.find(l=>l.speaker===id&&t>=l.at&&t<l.at+l.duration);
 if(!s)return {active:false,mouth:0,weight:0,gesture:"none",elapsed:0};
 const dt=t-s.at,index=dt*s.fps,j=Math.floor(index),a=s.mouth[j]??0,b=s.mouth[j+1]??0,weight=ease(dt/.18)*ease((s.duration-dt)/.18);
 return {active:true,mouth:(a+(b-a)*(index-j))*weight,weight,gesture:s.gesture,elapsed:dt};
}
export function previewSpeech(project){
 // Silent timeline preview uses a labeled timing estimate, not claimed audio sync.
 return project.lines.map((l,i)=>{const duration=Math.min(2.4,Math.max(.01,(project.lines[i+1]?.at??project.duration)-l.at-.35));return {id:l.id,speaker:l.speaker,at:l.at,gesture:l.gesture??"talk",fps:30,duration,mouth:Array.from({length:Math.ceil(duration*30)},(_,j)=>.4+.3*Math.sin(j*.9)**2)}});
}
export function blinkAt(t,index=0){
 const period=4.2+index*.31,x=((t+index*.83+1.1)%period+period)%period;
 return x<.14?Math.sin(Math.PI*x/.14)**2:0;
}
