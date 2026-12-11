// Structured interaction tracks, editable without changing other project fields.
const $=id=>document.getElementById(id);
export function connectInteractions({getProject,commit,status}){
 const dialog=$('interaction-dialog'),source=$('interaction-source');
 $('edit-interactions').onclick=()=>{
  try{const p=getProject();source.value=JSON.stringify(p.interactions??{items:[],events:[],seats:[]},null,2);$('interaction-enabled').checked=!!p.interactions;$('interaction-error').textContent='';$('interaction-actors').textContent='Nhân vật: '+p.characters.map(c=>c.id+' = '+c.name).join(' · ')+' | Ghế: '+(p.world.props.filter(x=>x.type==='bench').map(x=>x.id).join(', ')||'chưa có');dialog.showModal()}catch(e){status(e.message,true)}
 };
 $('interaction-apply').onclick=()=>{try{commit($('interaction-enabled').checked?JSON.parse(source.value):null);dialog.close()}catch(e){$('interaction-error').textContent=e.message}};
 $('interaction-close').onclick=()=>dialog.close();
}
