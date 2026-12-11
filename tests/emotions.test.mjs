import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject} from '../studio/editor/project.mjs';
import {validateEmotions,emotionAt} from '../studio/editor/emotions.mjs';
const load=()=>JSON.parse(fs.readFileSync(new URL('../studio/editor/emotion-showcase.json',import.meta.url),'utf8'));
test('six distinct expressions, independent keyframes and smooth interpolation',()=>{
 const p=validateProject(load());assert.equal(p.emotions.length,15);
 const a=emotionAt(p.emotions,'an',3),b=emotionAt(p.emotions,'an',4.5),m=emotionAt(p.emotions,'an',3.75);
 assert.equal(a.smile,1);assert.equal(b.jaw,.5);assert.equal(m.blend,.5);assert.ok(m.eye>a.eye&&m.eye<b.eye);
 assert.ok(emotionAt(p.emotions,'an',8.5).browTilt>0);assert.ok(emotionAt(p.emotions,'an',10).smile<0);
 assert.equal(emotionAt(p.emotions,'an',6.5).to,'angry');assert.equal(emotionAt(p.emotions,'an',6.5).from,'fear');
 assert.deepEqual(m,emotionAt(p.emotions,'an',3.75));assert.equal(emotionAt([], 'an',1),null);
});
test('reject invalid keys and preserve old projects',()=>{
 const p=load();p.emotions[1].at=0;assert.throws(()=>validateProject(p));
 const q=load();q.emotions[0].gaze=2;assert.throws(()=>validateProject(q));
 const r=load();delete r.emotions;r.cinema.motion='classic';assert.deepEqual(validateProject(r).emotions,[]);
 const s=load();s.cinema.motion='classic';assert.throws(()=>validateProject(s));
});
