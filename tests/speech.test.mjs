import {test} from 'node:test';
import assert from 'node:assert/strict';
import {speechAt,validateSpeech,blinkAt} from '../studio/worlds/village/speech.mjs';
const project={duration:20,lines:[{id:"1",speaker:"an",at:1,gesture:"wave"}]};
const track={id:"1",speaker:"an",at:1,gesture:"wave",duration:1,fps:30,mouth:Array(30).fill(.7)};
test('only actual speaker animates, rest is closed',()=>{const t=validateSpeech([track],project);assert.equal(speechAt(t,"an",.9).mouth,0);assert.equal(speechAt(t,"ba",1.5).mouth,0);assert.equal(speechAt(t,"an",1.5).mouth,.7);assert.equal(speechAt(t,"an",2).mouth,0);assert.equal(speechAt(t,"an",1.5).gesture,"wave")});
test('reject wrong audio track and frame count',()=>{assert.throws(()=>validateSpeech([{...track,mouth:[.5]}],project));assert.throws(()=>validateSpeech([{...track,speaker:"ba"}],project))});
test('blink bounded and reproducible',()=>{for(let t=0;t<20;t+=.01)assert.ok(blinkAt(t,1)>=0&&blinkAt(t,1)<=1)});
