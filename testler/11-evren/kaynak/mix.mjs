import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import {health} from './browser.mjs';
export async function mix(){
for(let [tool,args,out] of [
 ['python3',['score.py'],'iz.wav'],
 ['ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','1','-i','iz.wav','-ar','48000','-ac','2','-c:a','aac','-threads:a','1','-b:a','256k','-movflags','+faststart','iz.m4a'],'iz.m4a']
]){
 await health();
 if(fs.existsSync(out))continue;
 let r=spawnSync(tool,args,{stdio:'inherit',env:{...process.env,OPENBLAS_NUM_THREADS:'1',VECLIB_MAXIMUM_THREADS:'1',OMP_NUM_THREADS:'1'}});if(r.status!==0)throw Error(tool+' failed')
}
}
