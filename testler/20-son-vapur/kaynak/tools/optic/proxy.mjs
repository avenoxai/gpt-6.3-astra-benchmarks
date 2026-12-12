import {capture} from '../film.mjs'
import {execFileSync as run} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const url='http://127.0.0.1:4176/'
const ids=process.argv.length>2?process.argv.slice(2):['ibre','balik']
for(const id of ids){
 const file='qa/optic/'+id
 const lock=JSON.parse(fs.readFileSync(file+'.json'))
 const {start,duration,frames,fps,mode,query,source,shots}=lock
 const checksum=createHash('sha256').update(fs.readFileSync(source)).digest('hex')
 assert.equal(checksum,lock.sha256)
 assert.equal(shots.length,frames)
 const dest=file+'-864'
 const result=await capture({url,dest,source,start,duration,width:864,fps,mode,query,poses:shots,collect:true,bitrate:14500000})
 assert.deepEqual(result.shots,shots)
 assert.equal(result.stream.width,864);assert.equal(result.stream.height,486)
 assert(result.inOrder&&result.uniqueTimes===frames)
 const select=Array.from({length:12},(_,i)=>'eq(n\\,'+Math.round((frames-1)*i/11)+')').join('+')
 run('ffmpeg',['-loglevel','error','-y','-i',dest+'.mp4','-vf','select='+select+',scale=390:-1,tile=3x4','-frames:v','1','-q:v','2',file+'-sheet.jpg'])
}
