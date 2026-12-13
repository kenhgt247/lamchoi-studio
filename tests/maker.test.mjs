import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {starterProject,setWorld,setCharacter,setQuest,setItemCount,setItemKind,scatterItems,moveThing,freeSpot,gameFiles,gameHtml,slugName,MAKER_WORLDS,AREA} from '../studio/maker/maker-core.mjs';
import {zipStore,crc32} from '../studio/maker/zip.mjs';
import {validateProject} from '../studio/editor/project.mjs';

const template=JSON.parse(readFileSync(new URL('../studio/editor/game-showcase.json',import.meta.url),'utf8'));

test('starter project is a valid game project without film extras',()=>{
 const p=starterProject(template);
 assert.equal(p.game.items.length,3);assert.deepEqual(p.lines,[]);assert.deepEqual(p.actions,[]);
 assert.deepEqual(validateProject(p),p);
});

test('every world, item count and timer stays valid and reachable',()=>{
 for(const w of MAKER_WORLDS){
  let p=setWorld(starterProject(template),w);
  for(const n of [1,5,12,2]){p=setItemCount(p,n,n*7);assert.equal(p.game.items.length,n)}
  p=scatterItems(setItemCount(p,12,3),99);
  for(const i of p.game.items)assert.ok(freeSpot(p,i.x,i.z,i.id),`${w} ${i.id} blocked at ${i.x},${i.z}`);
  for(const s of [0,60,90,120,180])p=setQuest(p,{seconds:s});
  assert.equal(validateProject(p).world.theme,w);
 }
});

test('scatter is repeatable for the same seed',()=>{
 const p=setItemCount(starterProject(template),8,1);
 assert.deepEqual(scatterItems(p,42).game.items,scatterItems(p,42).game.items);
 assert.notDeepEqual(scatterItems(p,42).game.items,scatterItems(p,43).game.items);
});

test('moving things respects the pond, houses and the walk start',()=>{
 const p=starterProject(template);
 assert.equal(moveThing(p,'star',p.world.pond.x,p.world.pond.z),null,'item in pond');
 const h=p.world.houses[0];assert.equal(moveThing(p,'book',h.x,h.z),null,'item in house');
 assert.equal(moveThing(p,'flower',AREA.x1+3,0),null,'outside area');
 const moved=moveThing(p,'an',-4,12);assert.ok(moved);
 assert.deepEqual(moved.walk[0],{at:0,x:-4,z:12});assert.equal(moved.characters[0].x,-4);
});

test('names, models, kinds and quest text are validated',()=>{
 let p=setCharacter(starterProject(template),0,{name:'Tí',model:'farmer'});
 p=setCharacter(p,1,{name:'Ông Ba',model:'worker'});
 p=setItemKind(p,p.game.items[0].id,'flower');
 p=setQuest(p,{title:'Tìm hoa cho ông',intro:'Nhặt hoa nhé',success:'Giỏi quá',reward:80});
 assert.equal(p.characters[0].name,'Tí');assert.equal(p.characters[1].model,'worker');assert.equal(p.game.items[0].kind,'flower');assert.equal(p.title,'Tìm hoa cho ông');
 assert.throws(()=>setQuest(p,{intro:''}));assert.throws(()=>setItemCount(p,13,1));assert.throws(()=>setQuest(p,{seconds:5}));
});

test('published page escapes the title and loads the game from the zip root',()=>{
 const p=setQuest(starterProject(template),{title:'<b>Trò "vui"</b>'});
 const html=gameHtml(p);
 assert.ok(!html.includes('<b>Trò'));assert.ok(html.includes('&lt;b&gt;Trò &quot;vui&quot;'));
 assert.ok(html.includes('"three":"./vendor/three/three.module.js"'));assert.ok(html.includes("import('./worlds/village/scene.js')"));assert.ok(html.includes('maker/touch.js'));
 for(const id of ['quest-hud','quest-start','quest-interact','quest-reset','hud','message','talk','error'])assert.ok(html.includes(`id="${id}"`),id);
 assert.equal(slugName('Ba món quà cho Bà!'),'ba-mon-qua-cho-ba');assert.equal(slugName('???'),'game-lam-choi');
});

test('zip opens with Python zipfile and holds the exact bytes',async()=>{
 const p=starterProject(template);
 const runtime={files:['a/x.js','vendor/three/three.module.js']};
 const files=await gameFiles(p,runtime,async path=>new TextEncoder().encode('// '+path));
 const zip=zipStore(files),dir=mkdtempSync(join(tmpdir(),'maker-')),file=join(dir,'game.zip');
 writeFileSync(file,zip);
 const out=JSON.parse(execFileSync('python3',['-I','-c','import json,sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint(json.dumps({n:z.read(n).decode() for n in z.namelist()}))',file]).toString());
 assert.deepEqual(Object.keys(out),['a/x.js','vendor/three/three.module.js','index.html','project.json','README.txt']);
 assert.equal(out['a/x.js'],'// a/x.js');
 assert.deepEqual(validateProject(JSON.parse(out['project.json'])),validateProject(p));
 assert.equal(crc32(new TextEncoder().encode('123456789')),0xCBF43926);
 assert.throws(()=>zipStore([{path:'../evil.js',data:new Uint8Array()}]));
 assert.throws(()=>zipStore([{path:'a.js',data:new Uint8Array()},{path:'a.js',data:new Uint8Array()}]));
});
