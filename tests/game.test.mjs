import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject} from '../studio/editor/project.mjs';
import {createQuest} from '../studio/editor/game.mjs';
const p=()=>JSON.parse(fs.readFileSync(new URL('../studio/editor/game-showcase.json',import.meta.url),'utf8'));
test('legacy defaults and invalid quest',()=>{const a=p();assert.equal(validateProject(a).game.items.length,3);delete a.game;assert.equal(validateProject(a).game,null);const b=p();b.game.giver='an';assert.throws(()=>validateProject(b))});
test('quest has proximity, unique pickups, points, win, restart',()=>{const g=p().game,q=createQuest(g),npc={x:0,z:0};q.start(0);q.interact({x:20,z:20},npc,1);assert.equal(q.snapshot().score,0);q.interact(npc,npc,2);assert.equal(q.snapshot().status,'playing');for(const item of g.items)q.interact(item,npc,3);assert.equal(q.snapshot().score,60);q.interact(g.items[0],npc,4);assert.equal(q.snapshot().score,60);q.interact(npc,npc,5);assert.equal(q.snapshot().status,'won');assert.equal(q.snapshot().score,110);q.interact(npc,npc,6);assert.equal(q.snapshot().score,110);q.reset();assert.equal(q.snapshot().score,0);assert.equal(q.snapshot().status,'ready')});
test('timeout cannot collect or win afterwards',()=>{const q=createQuest(p().game);q.start(2);q.tick(92);assert.equal(q.snapshot().status,'lost');q.interact({x:0,z:6},{x:0,z:0},93);assert.equal(q.snapshot().score,0)});
