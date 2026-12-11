import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject} from '../studio/editor/project.mjs';
import {interactionAt} from '../studio/editor/interactions.mjs';
const load=()=>JSON.parse(fs.readFileSync(new URL('../studio/editor/interaction-showcase.json',import.meta.url),'utf8'));
test('validated project evaluates ownership and seating without history',()=>{
 const p=validateProject(load()),d=p.interactions;
 assert.equal(interactionAt(d,1).items.gift.owner,null);
 assert.deepEqual(interactionAt(d,4).items.gift.owner,{actor:'an',side:'right'});
 assert.deepEqual(interactionAt(d,8).items.gift.owner,{actor:'ba',side:'left'});
 assert.equal(interactionAt(d,12).items.gift.owner,null);
 assert.equal(interactionAt(d,15).seats.ba.weight,1);
 assert.deepEqual(interactionAt(d,8),interactionAt(d,8));
 assert.equal(interactionAt(d,8).reaches['an:right'].weight,1);
});
test('reject impossible ownership, overlap and missing rig',()=>{
 const p=load();p.interactions.events[1].side='left';assert.throws(()=>validateProject(p),/đúng tay/);
 const q=load();q.interactions.events[1].at=4;assert.throws(()=>validateProject(q));
 const r=load();r.cinema.motion='classic';assert.throws(()=>validateProject(r),/Khớp nâng cao/);
});
