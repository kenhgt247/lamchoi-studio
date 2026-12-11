import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gaitJoints,clipJoints,speechJoints,soleY} from '../studio/worlds/village/rig.mjs';
import {validateCinema} from '../studio/editor/cinema.mjs';
test('separate joints have bounded and deterministic poses',()=>{
 assert.equal(validateCinema({motion:'rigged'}).motion,'rigged');
 const idle=gaitJoints(0,0);assert.equal(idle[0].knee,0);assert.equal(idle[0].elbow,-0);
 const move=gaitJoints(.6,1);assert.ok(move[0].knee>.5);assert.ok(move[1].knee<.2);
 assert.deepEqual(move,gaitJoints(.6,1));
 const seated=clipJoints({type:'sit',weight:1,u:.5},idle);assert.equal(seated[0].knee,1.48);
 const wave=clipJoints({type:'wave',weight:1,elapsed:.2},idle);assert.ok(wave[0].elbow<-.5);
 assert.ok(Math.abs(wave[1].elbow)<1e-8);
 assert.ok(speechJoints(idle,{weight:1,gesture:'talk',elapsed:0})[0].elbow<0);
 assert.ok(Math.abs(soleY(0,0,0)+.02)<.00001);
});
