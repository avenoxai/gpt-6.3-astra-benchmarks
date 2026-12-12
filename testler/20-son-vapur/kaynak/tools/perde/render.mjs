import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mix} from '../mix.mts'
import {overture, firstTicks} from '../../src/opening.ts'
import {audioFrame} from '../../src/track.ts'
import {ticks} from '../../src/tea.ts'
import {score} from './score.mjs'
const variant=process.argv[3]||'a'
if(!['a','b'].includes(variant))throw Error('Expected variant a or b')
const root=variant==='a'?'qa/perde':'qa/perde/b'
fs.mkdirSync(root,{recursive:true})
const part=process.argv[2]||'all'
if(!['all','spoons','motor','horn','air','score','wood'].includes(part))throw Error('Unknown stem '+part)
const frames=Array.from({length:750},(_,n)=>({...audioFrame(overture(n/60)),movie:n/60}))
const spoons=frames.flatMap((f,n)=>f.cue==='spoon'?[n]:[])
const match=frames.findIndex(f=>f.cue==='horn')
if(firstTicks!==750||match!==125||spoons.join()!==ticks.map(t=>Math.round(t*60)).join())throw Error('Check picture alignment')
const timeline={spoons,match,variant}
const bank=fs.readFileSync('src/sound.ts','utf8')
const hash=x=>createHash('sha256').update(x).digest('hex')
const input=root+'/session-'+part+'.ts'
// The game's synth builds its unmodified AudioBuffer palette. Only the temporary
// film renderer swaps out tick to avoid the automatic game cue at intro frame 595.
const body=bank+'\nSound.prototype.tick=function(at){if(at===0)('+score.toString()+').call(this,'+JSON.stringify(timeline)+','+JSON.stringify(part)+')}\n'
fs.writeFileSync(input,body)
const stem=part==='all'?'perde-handle':part
try{
 const summary=await mix(root+'/'+stem,frames,750,1,{},input)
 const record={part,timeline,sourceSHA256:hash(bank),scoreSHA256:hash(fs.readFileSync('tools/perde/score.mjs')),
  pictureSHA256:hash(fs.readFileSync('src/opening.ts')),settings:{...summary,input:'src/sound.ts + tools/perde/score.mjs',events:undefined},
  frameSize:800,firstMotorOnly:9.6,lastMotorOnly:10.72}
 fs.writeFileSync(root+'/'+stem+'.json',JSON.stringify(record,null,2))
 if(part==='all'){
  execFileSync('ffmpeg',['-v','error','-y','-i',root+'/perde-handle.wav','-af',
   'atrim=end_sample=576000,afade=t=out:ss=574560:ns=1440:curve=hsin','-c:a','pcm_f32le',root+'/perde.wav'])
 }
}finally{fs.unlinkSync(input)}
