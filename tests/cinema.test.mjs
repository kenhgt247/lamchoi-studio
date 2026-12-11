import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject} from '../studio/editor/project.mjs';
import {actionAt} from '../studio/editor/actions.mjs';
import {validateCinema,easedHeading,expression} from '../studio/editor/cinema.mjs';
const load=()=>JSON.parse(fs.readFileSync(new URL('../studio/editor/cinema-showcase.json',import.meta.url),'utf8'));
test('cinema sample includes twelve new resources and closer camera',()=>{const p=validateProject(load());assert.equal(p.world.props.length,12);assert.equal(p.cinema.lighting,'golden');assert.ok(p.shots.some(s=>s.dist<15));assert.deepEqual(validateCinema(null),{lighting:'classic',lens:'standard',motion:'classic'});assert.throws(()=>validateCinema({lens:'bad'}))});
test('deterministic easing and subtle head expression',()=>{const p=validateProject(load()),c=p.characters[0],t=4.1,a=actionAt(p.actions,c,t);const yaw=easedHeading(p.actions,c,a,t,actionAt);assert.ok(Math.abs(yaw)>1);assert.equal(yaw,easedHeading(p.actions,c,a,t,actionAt));const e=expression(t,0,{weight:1,mouth:.5},a);assert.ok(Math.abs(e.headPitch)<.2);assert.deepEqual(e,expression(t,0,{weight:1,mouth:.5},a));assert.notDeepEqual(e,expression(t+1,0,{weight:1,mouth:.5},a))});
