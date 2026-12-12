// One stereo score under both cameras. Recover the original controls and
// trajectories before synthesising any note. The old hull does not change course.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {state,step} from '../qa/cache/v0/src/sim'
import {audioFrame} from '../src/track'
import {mix,stem} from './mix.mts'

const dest=process.argv[2]||'qa/r5/pair'
const keys=stem('qa/inner.json')
const take=['iskele','kosk','kemer','kavusma'].map(id=>JSON.parse(fs.readFileSync('qa/'+(id==='kosk'?'r2':'r1')+'/lock/'+id+'.json','utf8')))
const g=state()
let childS,reunionS,reunionX
const frames=[],marks=[]
for(let n=0;n<=take.at(-1).states.at(-1)[0]+8;n++){
 if(n)step(g,keys[n-1])
 if(g.child>=0)childS??=g.s
 if(g.mother>=0){reunionS??=g.s;reunionX??=g.x}
 const shot=take.find(q=>q.states[0][0]<=n&&q.states.at(-1)[0]>=n)
 if(shot){
  assert.deepEqual(shot.states[n-shot.states[0][0]],[g.n,g.x,g.s,g.a,g.v,g.r])
  if(g.cue)marks.push({n,cue:g.cue,id:shot.id})
 }
 frames.push(audioFrame({...g,childS,reunionX,reunionS,whistle:-1000,call:-1000,impact:.72,follow:g.a} as any))
}
console.log(marks)
// The in-game child coda normally starts more than seven seconds after
// the reveal, at the last half-second of this excerpt. Resolve the same
// two notes on strings inside the shorter edit.
for(const f of frames)if(f.finale>=0)f.movie=14+f.t-224.5
const notes=[[214.25,'bow',-12,.118,.04],[215.03,'wire',0,.159,-.395],
 [215.84,'wire',7,.143,.362],[216.73,'wire',12,.082,-.075],[216.76,'bow',7,.058,.21]]
await mix(dest+'-full',frames,frames.length,1,{notes})
const records=[{start:1.5,len:6},{start:43.75,len:8},{start:212,len:6}]
const filter=records.map(({start,len},i)=>{
 const lo=start-(i?.1:0),hi=start+len+(i<2?.1:0)
 return '[0:a]atrim=start_sample='+Math.round(lo*48000)+':end_sample='+Math.round(hi*48000)+',asetpts=PTS-STARTPTS[a'+i+']'
}).join(';')+';[a0][a1]acrossfade=ns=9600:c1=qsin:c2=qsin[ab];[ab][a2]acrossfade=ns=9600:c1=qsin:c2=qsin,afade=t=in:d=0.085,afade=t=out:st=19.4:d=0.6[o]'
execFileSync('ffmpeg',['-v','error','-y','-i',dest+'-full.wav','-filter_complex',filter,'-map','[o]','-c:a','pcm_f32le',dest+'.wav'])
fs.writeFileSync(dest+'-align.json',JSON.stringify({records,filter,marks},null,2))
