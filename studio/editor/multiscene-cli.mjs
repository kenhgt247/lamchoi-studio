import fs from 'node:fs';
import {validateMovie} from './multiscene.mjs';
try{const data=fs.readFileSync(process.argv[2],"utf8");if(Buffer.byteLength(data)>100000)throw Error("Project too large");process.stdout.write(JSON.stringify(validateMovie(JSON.parse(data.replace(/^\uFEFF/,'')))));}catch(e){console.error(e.message);process.exitCode=1}
