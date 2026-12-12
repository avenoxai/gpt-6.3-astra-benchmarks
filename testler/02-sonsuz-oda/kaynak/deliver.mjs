import fs from 'node:fs';
import path from 'node:path';
import {home} from './serve.mjs';
const dir='~/Desktop/ThreeJS-Renders';
const take=process.argv[2]||fs.readFileSync('tmp/latest','utf8').trim();
const master=path.join(home,take,'master.mp4');
if(!fs.existsSync(take+'/probe.json'))throw Error('Run encode and review first');
fs.mkdirSync(dir,{recursive:true});
for(let n=1;n<=999;n++){
 const version=n===1?'':'-v'+String(n).padStart(2,'0');
 const name=path.join(dir,'02-the-infinite-room'+version+'.mp4');
 try{
  fs.copyFileSync(master,name,fs.constants.COPYFILE_EXCL|fs.constants.COPYFILE_FICLONE);
  fs.writeFileSync(take+'/delivery.txt',name+'\n');
  console.log(name);break
 }catch(e){if(e.code!=='EEXIST')throw e}
}
