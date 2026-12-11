import {interactionAt} from '../../editor/interactions.mjs';
export function createInteractionEngine(H,data,chars,props){
 const T=H.THREE,actors=new Map(chars.map(c=>[c.c.id,c])),placed=new Map(props.map(p=>[p.id,p.placed])),V=()=>new T.Vector3();
 const vector=p=>new T.Vector3(p.x,p.y,p.z);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.92});
 const mesh=(g,geom,color,x,y,z)=>{const m=new T.Mesh(geom,mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
 const objects=new Map(data.items.map(i=>{
  const g=new T.Group();g.name='handheld-'+i.id;H.scene.add(g);
  if(i.kind==='book'){
   mesh(g,new T.BoxGeometry(.37,.28,.045),'#557a7f',0,0,0);
   mesh(g,new T.BoxGeometry(.33,.24,.036),'#efe3c7',.012,0,.025);
   mesh(g,new T.BoxGeometry(.37,.28,.018),'#557a7f',0,0,.05);
   mesh(g,new T.BoxGeometry(.047,.28,.074),'#375e65',-.17,0,.02);
  }else if(i.kind==='parcel'){
   mesh(g,new T.BoxGeometry(.32,.29,.26),'#b89865',0,0,0);
   mesh(g,new T.BoxGeometry(.045,.294,.264),'#98644d',0,0,0);
   mesh(g,new T.BoxGeometry(.324,.045,.264),'#98644d',0,0,0);
  }else{
   mesh(g,new T.CylinderGeometry(.018,.018,.28,8),'#5c8157',0,-.065,0);
   for(let i=0;i<5;i++){const a=i*Math.PI*2/5;mesh(g,new T.SphereGeometry(.065,10,8),'#cd8490',.078*Math.cos(a),.12+.078*Math.sin(a),0)}
   mesh(g,new T.SphereGeometry(.04,10,8),'#dbb35e',0,.12,.045);
  }
  return[i.id,g]
 }));
 // Add a shallow horizontal seat to the existing printed bench front.
 for(const id of new Set(data.seats.map(s=>s.bench))){
  const b=placed.get(id).group;
  mesh(b,new T.BoxGeometry(2.78,.12,.68),'#9f7044',0,.77,.13);
 }
 let snapshot={};
 function update(t){
  const frame=interactionAt(data,t),errors={},seatState={};
  for(const [id,s] of Object.entries(frame.seats)){
   const a=actors.get(id),b=placed.get(s.bench).group;
   b.updateWorldMatrix(true,false);
   const seat=b.localToWorld(new T.Vector3(0,.83,.13)),root=a.h.group;
   root.position.x+=(seat.x-root.position.x)*s.weight;
   root.position.z+=(seat.z-root.position.z)*s.weight;
   const yaw=b.rotation.y,d=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y));
   root.rotation.y+=d*s.weight;
   a.doll.userData.seat((seat.y-root.position.y)/a.c.scale,s.weight);
   seatState[id]={bench:s.bench,weight:s.weight,x:root.position.x,z:root.position.z,seatX:seat.x,seatZ:seat.z};
  }
  for(const [key,r] of Object.entries(frame.reaches)){
   errors[key]=actors.get(r.actor).doll.userData.reach(r.side,vector(r.point),r.weight);
  }
  const itemState={};
  for(const [id,s] of Object.entries(frame.items)){
   const g=objects.get(id);
   if(s.owner){
    const grip=actors.get(s.owner.actor).doll.userData.grip(s.owner.side);
    grip.getWorldPosition(g.position);grip.getWorldQuaternion(g.quaternion);
   }else{g.position.copy(vector(s.position));g.rotation.set(-Math.PI/2,0,0)}
   itemState[id]={owner:s.owner,position:{x:g.position.x,y:g.position.y,z:g.position.z},meshCount:g.children.length};
  }
  snapshot={items:itemState,reaches:errors,seats:seatState};
 }
 return{update,get state(){return snapshot}};
}
