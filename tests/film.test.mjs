import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject} from '../studio/editor/project.mjs';
import {VOICES} from '../studio/editor/voices.mjs';
const load=()=>JSON.parse(fs.readFileSync(new URL('../studio/worlds/village/project.json',import.meta.url)));
test('preset metadata, old saves and speaker links',()=>{const p=load();assert.equal(VOICES.length,25);delete p.characters[0].voice;delete p.lines[1].speaker;const v=validateProject(p);assert.equal(v.characters[0].voice,'Hải Đăng');assert.equal(v.lines[1].speaker,'ba');v.characters[0].voice='Quang Sơn';assert.equal(validateProject(v).characters[0].voice,'Quang Sơn')});
test('invalid speaker and invalid voice rejected',()=>{const p=load();p.lines[0].speaker='nobody';assert.throws(()=>validateProject(p));p.lines[0].speaker='an';p.characters[0].voice='not a preset';assert.throws(()=>validateProject(p))});
