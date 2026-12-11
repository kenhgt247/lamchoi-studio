import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject} from '../studio/editor/project.mjs';
import {actionAt,validateActions} from '../studio/editor/actions.mjs';
const load=()=>JSON.parse(fs.readFileSync(new URL('../studio/editor/action-showcase.json',import.meta.url),'utf8'));
test('sample has seven types and old projects remain valid',()=>{
 const p=validateProject(load());assert.equal(new Set(p.actions.map(a=>a.type)).size,7);
 const legacy=load();delete legacy.actions;assert.deepEqual(validateProject(legacy).actions,[]);
 assert.equal(actionAt([],p.characters[0],2),null)
});
test('positions persist after each movement, seek is deterministic',()=>{
 const p=validateProject(load()),c=p.characters[0];
 assert.equal(actionAt(p.actions,c,1.5).z,1.5);
 assert.equal(actionAt(p.actions,c,5.5).z,0);
 assert.equal(actionAt(p.actions,c,12).z,-5);
 const x=actionAt(p.actions,c,7.5);assert.equal(x.type,'run');assert.deepEqual(actionAt(p.actions,c,7.5),x);
 assert.equal(actionAt(p.actions,c,19).type,'idle');assert.equal(actionAt(p.actions,c,19).z,-5)
});
test('reject overlaps, bad actors, duplicate ids and impossible speed',()=>{
 const p=load();const actions=p.actions;
 for(const patch of [{at:2},{actor:'missing'},{id:'a1'},{type:'run',x:22,z:-25,length:.3}]){
  const a=structuredClone(actions);Object.assign(a[1],patch);assert.throws(()=>validateActions(a,p.characters))
 }
});
test('different actors may overlap',()=>{const p=validateProject(load());assert.equal(actionAt(p.actions,p.characters[2],8).type,'work');assert.equal(actionAt(p.actions,p.characters[0],8).type,'run')});
