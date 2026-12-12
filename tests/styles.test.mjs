import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject} from '../studio/editor/project.mjs';
import {applyStyle,validateAppearance} from '../studio/editor/styles.mjs';
import {validateMovie,FORMAT} from '../studio/editor/multiscene.mjs';
const load=()=>JSON.parse(fs.readFileSync(new URL('../studio/editor/style-showcase.json',import.meta.url),'utf8'));
test('switch style while preserving story, joints and cast identity',()=>{
 const p=validateProject(load()),q=validateProject(applyStyle(p,'cinematic'));
 assert.equal(p.visualStyle,'cozy');assert.equal(q.visualStyle,'cinematic');assert.equal(q.world.theme,'reading');assert.equal(q.cinema.motion,'rigged');
 for(const k of ['characters','world','lines','walk','actions','interactions','emotions','sound','shots'])assert.deepEqual(q[k],p[k]);
 assert.throws(()=>applyStyle(p,'unknown'));assert.throws(()=>validateAppearance({hair:'bad'},'student'));
 const movie={format:FORMAT,title:'test',scenes:[{id:'a',title:'A',transition:'cut',project:p},{id:'b',title:'B',transition:'cut',project:q}]};
 assert.equal(validateMovie(movie).scenes.length,2);
 q.characters[0].appearance.hair='bun';assert.throws(()=>validateMovie(movie),/không nhất quán/);
});
test('legacy defaults remain original',()=>{const p=load();delete p.visualStyle;for(const c of p.characters)delete c.appearance;const q=validateProject(p);assert.equal(q.visualStyle,'original');assert.equal(q.characters[0].appearance,null)});
