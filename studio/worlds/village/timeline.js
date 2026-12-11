export function sample(keys,t){
 if(!keys.length)throw Error('Missing keyframes');
 if(t<=keys[0].at)return {...keys[0]};
 for(let i=1;i<keys.length;i++)if(t<=keys[i].at){
   const a=keys[i-1],b=keys[i],u=Math.max(0,Math.min(1,(t-a.at)/(b.at-a.at))),k=u*u*(3-2*u);
   const o={};for(const key of Object.keys(a)){if(key==='at')continue;const v=a[key],w=b[key];o[key]=Array.isArray(v)?v.map((x,j)=>x+(w[j]-x)*k):typeof v==='number'?v+(w-v)*k:v;}return o;
 }
 return {...keys.at(-1)};
}
