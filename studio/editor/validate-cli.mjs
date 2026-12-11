import fs from 'node:fs';
import {validateProject} from './project.mjs';
try{const path=process.argv[2];if(!path)throw Error("Missing project JSON");const data=fs.readFileSync(path,'utf8');if(data.length>100000)throw Error("Project too large");process.stdout.write(JSON.stringify(validateProject(JSON.parse(data.replace(/^\uFEFF/,'')))));}catch(e){console.error(e.message);process.exitCode=1}
