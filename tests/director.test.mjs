import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateProject} from '../studio/editor/project.mjs';
import {planDirector,directorCamera,shotAt} from '../studio/editor/director.mjs';
const load=()=>JSON.parse(fs.readFileSync(new URL('../studio/editor/director-showcase.json',import.meta.url),'utf8'));
test('reproducible coverage and non-destructive manual track',()=>{
 const p=validateProject(load()),manual=JSON.stringify(p.shots),plan=planDirector(p);
 assert.equal(plan[0].at,0);assert.equal(plan[0].kind,'wide');assert.equal(plan.at(-1).end,20);
 assert.ok(plan.some(s=>s.kind==='pair'));assert.ok(plan.some(s=>s.kind==='detail'));
 assert.ok(plan.every((s,i)=>!i||s.at-plan[i-1].at>=1.5-1e-7));
 assert.deepEqual(plan,planDirector(p));assert.equal(JSON.stringify(p.shots),manual);
 for(let t=0;t<=20;t+=1/30){const s=directorCamera(p,plan,t);assert.ok(s.target.every(Number.isFinite)&&s.dist>=12&&s.dist<=80)}
 const pair=plan.find(s=>s.kind==='pair');assert.equal(shotAt(plan,pair.at+.01).kind,'pair');
});
test('legacy manual and invalid settings',()=>{const p=load();delete p.director;assert.equal(validateProject(p).director,null);assert.deepEqual(planDirector(validateProject(p)),[]);p.director={style:'bad',pace:'quick',reactions:true};assert.throws(()=>validateProject(p))});
