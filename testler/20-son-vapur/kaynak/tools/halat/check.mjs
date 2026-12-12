import {capture} from '../film.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const {start,duration,frames,source,fps,query,mode,shots,sha256}=JSON.parse(fs.readFileSync('qa/halat/lock.json'))
assert.equal(sha256,createHash('sha256').update(fs.readFileSync(source)).digest('hex'))
assert.equal(shots.length,180)
const dest='qa/halat/small'
const run=await capture({url:'http://127.0.0.1:4176/',source,start,duration,mode,width:576,fps,query,dest,poses:shots,collect:true,bitrate:6600000})
assert.deepEqual(run.shots,shots)
assert(run.inOrder&&run.uniqueTimes===frames)
const taps=[0,39,68,78,87,96,103,111,117,125,139,153,169,179]
const select=taps.map(n=>'eq(n\\,'+n+')').join('+')
execFileSync('ffmpeg',['-loglevel','error','-y','-i',dest+'.mp4','-vf','select='+select+',scale=448:-1,tile=2x7','-q:v','2','-frames:v','1','qa/halat/selected.jpg'])
