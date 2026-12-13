// Làm Chơi Game Maker: data-only logic shared by the browser page and Node tests.
// Builds a normal World Editor project, so the game runs on the same village engine.
import {validateProject} from '../editor/project.mjs';
import {applyWorld,worldById} from '../editor/worlds.mjs';
import {CHARACTERS} from '../editor/assets.mjs';

export const MAKER_KEY="lamchoi.maker.v1";
export const MAKER_WORLDS=["village","city","school","forest"];
export const MODELS=CHARACTERS.map(c=>({id:c.id,name:c.name}));
export const ITEM_KINDS=[
 {kind:"star",name:"Ngôi sao",points:10,icon:"⭐"},
 {kind:"book",name:"Cuốn sách",points:20,icon:"📘"},
 {kind:"flower",name:"Bông hoa",points:15,icon:"🌸"}
];
export const TIMES=[{seconds:0,name:"Không giới hạn"},{seconds:60,name:"60 giây"},{seconds:90,name:"90 giây"},{seconds:120,name:"2 phút"},{seconds:180,name:"3 phút"}];
// Area the player can walk in, kept a little inside the editor limits.
export const AREA={x0:-20,x1:20,z0:-23,z1:15};
// Fixed solid scenery in the village world (trees and bamboo), see worlds/village/scene.js.
const VILLAGE_SOLIDS=[[-10,-10],[7,-10],[-22,-20],[20,-16],[-21,0],[21,2],[-9,11],[13,12],[-19,-15],[-22,-10],[-20,7],[21,11],[2.8,6]];
const kindInfo=new Map(ITEM_KINDS.map(k=>[k.kind,k]));
const round=v=>Math.round(v*10)/10;

export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}

const inPond=(p,x,z,margin=1.4)=>{const o=p.world.pond;return((x-o.x)/(o.rx+margin))**2+((z-o.z)/(o.rz+margin))**2<1};
const hasPond=p=>worldById.get(p.world.theme??"village")?.pond===true;

/** Is (x,z) a spot the player can reach for an item or a character? `skip` ignores one thing (the one being moved). */
export function freeSpot(p,x,z,skip=null){
 if(!(x>=AREA.x0&&x<=AREA.x1&&z>=AREA.z0&&z<=AREA.z1))return false;
 if(hasPond(p)&&inPond(p,x,z))return false;
 if(p.world.houses.some(h=>Math.hypot(x-h.x,z-h.z)<Math.max(h.w,h.d)/2+2.2))return false;
 if((p.world.theme??"village")==="village"&&VILLAGE_SOLIDS.some(([a,b])=>Math.hypot(x-a,z-b)<1.6))return false;
 if(p.characters.some(c=>c.id!==skip&&Math.hypot(x-c.x,z-c.z)<2.4))return false;
 if(p.game?.items.some(i=>i.id!==skip&&Math.hypot(x-i.x,z-i.z)<2.4))return false;
 return true;
}

function newItem(index){const k=ITEM_KINDS[index%ITEM_KINDS.length];return{id:"item-"+(index+1),name:k.name,kind:k.kind,x:0,z:0,points:k.points}}

/** Spread the items over free spots, the same way for the same seed. */
export function scatterItems(project,seed){
 const p=structuredClone(project),r=rng(seed);
 const items=p.game.items;p.game.items=[];
 for(const item of items){
  let spot=null;
  for(let i=0;i<400&&!spot;i++){const x=round(AREA.x0+r()*(AREA.x1-AREA.x0)),z=round(AREA.z0+r()*(AREA.z1-AREA.z0));if(freeSpot(p,x,z))spot={x,z}}
  if(!spot)throw Error("Không còn chỗ trống để đặt vật phẩm");
  p.game.items.push({...item,...spot});
 }
 return p;
}

/** Turn the World Editor sample into a fresh Game Maker project. */
export function starterProject(template){
 const p=structuredClone(template);
 p.title="Ba món quà cho bà";p.lines=[];p.actions=[];
 delete p.emotions;delete p.interactions;delete p.director;delete p.sound;
 p.visualStyle="original";
 const hero=p.characters[0];p.walk=[{at:0,x:hero.x,z:hero.z},{at:20,x:hero.x,z:hero.z}];
 return scatterItems(check(p),7);
}

export function check(p){return validateProject(p)}

export function setWorld(project,id){if(!MAKER_WORLDS.includes(id))throw Error("Bối cảnh không hợp lệ");return check(applyWorld(project,id))}

export function setCharacter(project,index,{name,model}){
 const p=structuredClone(project),c=p.characters[index];
 if(name!==undefined)c.name=String(name).slice(0,40);
 if(model!==undefined){c.model=model;delete c.appearance}
 return check(p);
}

export function setQuest(project,fields){
 const p=structuredClone(project),g=p.game;
 for(const k of ["title","intro","success"])if(fields[k]!==undefined)g[k]=String(fields[k]);
 if(fields.title!==undefined)p.title=String(fields.title).slice(0,80)||"Game của tôi";
 if(fields.seconds!==undefined)g.seconds=Number(fields.seconds);
 if(fields.reward!==undefined)g.reward=Math.round(Number(fields.reward));
 return check(p);
}

/** Add or remove items; new items go to free spots, existing ones stay where the maker put them. */
export function setItemCount(project,count,seed){
 if(!Number.isInteger(count)||count<1||count>12)throw Error("Số vật phẩm từ 1 đến 12");
 let p=structuredClone(project);const items=p.game.items;
 if(count<items.length){items.length=count;return check(p)}
 const kept=items.length,r=rng(seed);
 for(let i=kept;i<count;i++){
  const item=newItem(i);let spot=null;
  for(let n=0;n<400&&!spot;n++){const x=round(AREA.x0+r()*(AREA.x1-AREA.x0)),z=round(AREA.z0+r()*(AREA.z1-AREA.z0));if(freeSpot(p,x,z))spot={x,z}}
  if(!spot)throw Error("Không còn chỗ trống để thêm vật phẩm");
  items.push({...item,...spot});
 }
 return check(p);
}

export function setItemKind(project,id,kind){
 const k=kindInfo.get(kind);if(!k)throw Error("Loại vật phẩm không hợp lệ");
 const p=structuredClone(project),item=p.game.items.find(i=>i.id===id);if(!item)throw Error("Không thấy vật phẩm");
 Object.assign(item,{kind,name:k.name,points:k.points});return check(p);
}

/** Move a character ("an"/"ba") or an item; returns null when the spot is blocked. */
export function moveThing(project,id,x,z){
 x=round(x);z=round(z);
 if(!freeSpot(project,x,z,id))return null;
 const p=structuredClone(project);
 const c=p.characters.find(c=>c.id===id);
 if(c){c.x=x;c.z=z;if(c.id==="an")p.walk=[{at:0,x,z},{at:20,x,z}]}
 else{const item=p.game.items.find(i=>i.id===id);if(!item)return null;item.x=x;item.z=z}
 return check(p);
}

export const kindIcon=kind=>kindInfo.get(kind)?.icon??"?";

const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/** Page served at the root of the published game. Same elements as worlds/village/index.html. */
export function gameHtml(project){
 const title=esc(project.game?.title||project.title);
 return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><link rel="icon" href="data:,"><title>${title}</title><meta name="description" content="Game 3D làm bằng Làm Chơi Game Maker"><style>html,body{margin:0;height:100%;overflow:hidden;background:#c5ca98}canvas{display:block;width:100%;height:100%;touch-action:none}#hud{position:fixed;z-index:2;bottom:14px;left:50%;transform:translateX(-50%);text-align:center;background:#172b24df;color:#ffefd2;padding:12px 18px;border-radius:12px;font:15px system-ui;max-width:90%;width:max-content;pointer-events:none}#talk{pointer-events:auto;font:inherit;padding:5px 12px;margin-left:7px;border-radius:7px;border:0;background:#e5bd77;color:#30271a;cursor:pointer}#error{position:fixed;z-index:3;top:15px;left:15px;color:#fff;background:#782c22;padding:12px;display:none}[hidden]{display:none!important}#quest-hud{position:fixed;z-index:2;top:12px;left:12px;right:12px;max-width:480px;padding:15px;border-radius:12px;color:#ffefd2;background:#172b24ee;font:14px system-ui;box-shadow:0 5px 20px #0003}#quest-hud h2{margin:0 0 8px;font-size:18px}#quest-hud .stats{display:flex;justify-content:space-between;color:#f0ca7e;font-weight:700}#quest-hud p{margin:10px 0;line-height:1.4}#quest-hud button{font:inherit;border:0;border-radius:7px;padding:8px 12px;margin-right:6px;background:#e5bd77;color:#30271a;cursor:pointer}#quest-hud button:disabled{opacity:.4}#quest-hud[data-state=won]{border:2px solid #9bc581}#quest-hud[data-state=lost]{border:2px solid #d68e75}#loading{position:fixed;inset:0;display:grid;place-items:center;font:600 16px system-ui;color:#30271a;pointer-events:none}</style><script type="importmap">{"imports":{"three":"./vendor/three/three.module.js","papercraft/":"./"}}</script><script src="maker/touch.js" defer></script></head><body><div id="loading">Đang dựng thế giới 3D…</div><div id="hud"><span id="message">Đang mở…</span><button id="talk" hidden>Chào</button></div><section id="quest-hud" hidden aria-label="Nhiệm vụ"><h2 id="quest-title"></h2><div class="stats"><span id="quest-score"></span><span id="quest-timer"></span></div><p id="quest-message" role="status"></p><button id="quest-start">Bắt đầu</button><button id="quest-interact" hidden>Tương tác · E</button><button id="quest-reset" hidden>Chơi lại</button><small style="display:block;margin-top:8px">WASD / mũi tên hoặc nút trên màn hình để đi · E để nhặt hoặc nói chuyện</small></section><div id="error" role="alert"></div><script type="module">import('./worlds/village/scene.js').then(()=>document.getElementById('loading').remove()).catch(e=>{console.error(e);const n=document.getElementById('error');n.style.display='block';n.textContent=e.message;throw e})</script></body></html>`;
}

export function readmeText(project){
 return `${project.game?.title||project.title}
Làm bằng Làm Chơi Game Maker (https://lamchoi.com).

Cách đăng lên Làm Chơi: vào lamchoi.com, chọn Đăng dự án, chọn Tải file lên rồi chọn tệp .zip này.
Cách chơi trên máy: giải nén, mở terminal trong thư mục rồi chạy "python -m http.server 8000", mở http://localhost:8000.

Đồ họa giấy dựa trên Papercraft (MIT, xem LICENSE-PAPERCRAFT.txt) và Three.js (MIT, xem vendor/three/LICENSE).
`;
}

/** All files of the published game: runtime code (paths from maker/runtime.json) plus the page and the project. */
export async function gameFiles(project,runtime,read){
 const valid=check(project),enc=new TextEncoder(),files=[];
 for(const path of runtime.files)files.push({path,data:await read(path)});
 files.push({path:"index.html",data:enc.encode(gameHtml(valid))});
 files.push({path:"project.json",data:enc.encode(JSON.stringify(valid))});
 files.push({path:"README.txt",data:enc.encode(readmeText(valid))});
 return files;
}

export function slugName(title){
 const s=String(title).normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/gi,"d").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40);
 return s||"game-lam-choi";
}
