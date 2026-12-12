import {capture} from '../film.mjs'
import {source,url} from './compare.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir='qa/kavsak/'
const {start,shots}=JSON.parse(fs.readFileSync(dir+'candidate.json'))
assert.equal(shots.length,180)
assert.ok(shots.every(q=>q.length===8&&q.every(Number.isFinite)))
const report=await capture({source,url,start:start/60,poses:shots,duration:3,width:640,fps:60,bitrate:6500000,dest:dir+'preview',collect:true})
assert.equal(report.frames,180)
for(let i=0;i<shots.length;i++)for(let j=0;j<8;j++)assert.ok(Math.abs(report.shots[i][j]-shots[i][j])<1e-9)
fs.writeFileSync(dir+'lock.json',JSON.stringify({start,shots:report.shots}))
execFileSync('ffmpeg',['-y','-loglevel','error','-i',dir+'preview.mp4','-vf','select=not(mod(n\\,12)),scale=416:-1,tile=3x5:padding=2:margin=2','-frames:v','1','-q:v','2',dir+'review-motion.jpg'])
