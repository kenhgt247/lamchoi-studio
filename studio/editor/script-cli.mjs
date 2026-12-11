import fs from 'node:fs';
import {compileScript} from './script.mjs';
try{
 const source=fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,'');
 const templates=JSON.parse(fs.readFileSync(new URL('./script-templates.json',import.meta.url),'utf8'));
 const out=compileScript(source,templates);process.stdout.write(JSON.stringify(out.project,null,2)+'\n');
}catch(e){console.error(e.message);process.exitCode=1}
