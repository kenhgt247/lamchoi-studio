import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject} from '../studio/editor/project.mjs';
import {validateMovie} from '../studio/editor/multiscene.mjs';
import {applyWorld,WORLDS} from '../studio/editor/worlds.mjs';
const load=()=>JSON.parse(fs.readFileSync(new URL('../studio/editor/world-showcase.json',import.meta.url),'utf8'));
test('three actual themes in sample movie',()=>{const p=validateMovie(load());assert.deepEqual(p.scenes.map(s=>s.project.world.theme),['city','school','forest']);assert.equal(p.scenes.length*20,60)});
test('legacy theme defaults to village; theme change preserves cast, action and props',()=>{const p=load().scenes[0].project;delete p.world.theme;const old=validateProject(p);assert.equal(old.world.theme,'village');for(const w of WORLDS){const v=validateProject(applyWorld(old,w.id));assert.equal(v.world.theme,w.id);assert.deepEqual(v.characters,old.characters);assert.deepEqual(v.actions,old.actions);assert.deepEqual(v.world.props,old.world.props)}assert.throws(()=>applyWorld(old,'unknown'));p.world.theme='unknown';assert.throws(()=>validateProject(p))});
