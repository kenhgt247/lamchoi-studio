import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject} from '../studio/editor/project.mjs';
const load=()=>JSON.parse(fs.readFileSync(new URL('../studio/editor/sound-showcase.json',import.meta.url),'utf8'));
test('canonical sound settings and legacy support',()=>{const p=validateProject(load());assert.equal(p.sound.music,.42);assert.equal(Object.keys(p.sound.voices).length,4);assert.equal(p.sound.effects.length,3);delete p.sound;assert.equal(validateProject(p).sound,null)});
test('invalid audio values, ids and clips are rejected',()=>{const a=load();a.sound.voices.one.rate=4;assert.throws(()=>validateProject(a));const b=load();b.sound.voices.missing={rate:1,pitch:0,gain:1};assert.throws(()=>validateProject(b));const c=load();c.sound.effects[0].at=19.8;assert.throws(()=>validateProject(c));const d=load();d.sound.ambience.kind='unknown';assert.throws(()=>validateProject(d))});
