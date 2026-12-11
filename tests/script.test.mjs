import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compileScript} from '../studio/editor/script.mjs';
const read=n=>fs.readFileSync(new URL('../studio/editor/'+n,import.meta.url),'utf8');
const templates=JSON.parse(read('script-templates.json'));
test('film is deterministic and compiles actual movie with cast, worlds, props, actions',()=>{
 const source=read('script-film.txt'),a=compileScript(source,templates);
 assert.deepEqual(a,compileScript(source,templates));assert.equal(a.kind,'film');assert.deepEqual(a.summary,{scenes:2,duration:40,lines:6});
 assert.deepEqual(a.project.scenes.map(s=>s.project.world.theme),['school','forest']);
 assert.equal(a.project.scenes[0].project.world.props[0].type,'bench');
 assert.equal(a.project.scenes[0].project.lines[0].gesture,'wave');
 assert.deepEqual(a.project.scenes[0].project.characters,a.project.scenes[1].project.characters);
});
test('game compiles quest score and time',()=>{const a=compileScript(read('script-game.txt'),templates);assert.equal(a.kind,'game');assert.deepEqual(a.summary,{items:3,score:110,seconds:120});assert.equal(a.project.game.giver,'ba');assert.equal(a.project.world.theme,'forest')});
test('reject typo and overly long dialogue with line number',()=>{assert.throws(()=>compileScript('PHIM | x\nCANH | sai | y',templates),/Dòng 2/);assert.throws(()=>compileScript('PHIM | x\nCANH | city | y\n'+Array(12).fill('an: lời thoại dài quá').join('\n'),templates),/Dòng/);assert.throws(()=>compileScript('GAME | x\nVATPHAM | unknown | y | 10',templates),/Dòng 2/)});
