import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject,moveItem,readDraft,DRAFT_KEY} from '../studio/editor/project.mjs';
const sample=()=>JSON.parse(fs.readFileSync(new URL('../studio/worlds/village/project.json',import.meta.url)));
test('original project passes editor contract',()=>assert.equal(validateProject(sample()).title,'Đường về làng'));
test('move An updates first walk key, export roundtrips',()=>{const p=sample();moveItem(p,'characters',0,3,5);const saved=validateProject(p);assert.equal(saved.walk[0].x,3);assert.equal(saved.walk[0].z,5);assert.deepEqual(readDraft({getItem:k=>k===DRAFT_KEY?JSON.stringify(saved):null}),saved)});
test('reject invalid keyframe order, malformed colors, excessive objects',()=>{let p=sample();p.shots[1].at=0;assert.throws(()=>validateProject(p));p=sample();p.world.water='url(x)';assert.throws(()=>validateProject(p));p=sample();p.world.houses=Array(7).fill(p.world.houses[0]);assert.throws(()=>validateProject(p))});
test('reject unsynchronized hero start and invalid draft',()=>{const p=sample();p.characters[0].x=9;assert.throws(()=>validateProject(p));assert.throws(()=>readDraft({getItem:()=>null}))});
