import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateMovie,moveScene} from '../studio/editor/multiscene.mjs';
const load=()=>JSON.parse(fs.readFileSync(new URL('../studio/editor/multiscene-sample.json',import.meta.url),'utf8'));
test('sample 60 seconds, unique scene ids and consistent cast',()=>{const m=validateMovie(load());assert.equal(m.scenes.length,3);assert.equal(m.scenes.reduce((n,s)=>n+s.project.duration,0),60);assert.equal(new Set(m.scenes.map(s=>s.id)).size,3)});
test('reorder, normalize incoming first transition',()=>{const m=validateMovie(moveScene(load(),1,-1));assert.equal(m.scenes[0].id,'scene-2');assert.equal(m.scenes[0].transition,'cut')});
test('reject inconsistent voice or duplicate scenes',()=>{const m=load();m.scenes[1].project.characters[0].voice='Quang Sơn';assert.throws(()=>validateMovie(m));const n=load();n.scenes[1].id=n.scenes[0].id;assert.throws(()=>validateMovie(n))});
