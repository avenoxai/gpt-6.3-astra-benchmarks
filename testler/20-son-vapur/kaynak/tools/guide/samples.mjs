// Blind check of the PCM itself. The detector sees a neutral isolated bell and
// two channels of a raw game recording. It receives no timestamps or bearings.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const [tag='baseline',extra='edge']=process.argv.slice(2)
for(const name of [tag,extra])if(!/^[a-zA-Z0-9_-]+$/.test(name))throw Error('Invalid take name')
const dir='qa/guide/'+tag
const hz=48000
const read=(take,id)=>{
  const path='qa/guide/'+take+'/clips/'+id+'.wav'
  const checked=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=sample_rate,channels,codec_name','-of','json',path])).streams[0]
  assert.equal(+checked.sample_rate,hz)
  assert.equal(checked.channels,2)
  assert.equal(checked.codec_name,'pcm_f32le')
  const raw=execFileSync('ffmpeg',['-v','error','-i',path,'-f','f32le','-acodec','pcm_f32le','pipe:1'],{maxBuffer:1<<24})
  return new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
}
const round=(x,n=4)=>Number(x.toFixed(n))
const neutral=read(tag,'mid-bell')
const begin=neutral.findIndex(x=>Math.abs(x)>1e-4)>>1
assert.ok(begin>0)
const template=Float64Array.from({length:1472},(_,i)=>.5*(neutral[2*(begin+i)]+neutral[2*(begin+i)+1]))
const refPower=template.reduce((v,x)=>v+x*x,0)
function correlate(pcm,index,skip){
 let l=0,r=0,total=0
 for(let i=0;i<template.length;i+=skip){
   const k=2*(index+i)
   const a=pcm[k],b=pcm[k+1]
   l+=template[i]*a;r+=template[i]*b
   total+=a*a+b*b
 }
 const score=Math.sqrt((Math.max(l,0)**2+Math.max(r,0)**2)/(Math.max(total,1e-18)*refPower/skip))
 return {score,l,r}
}
// Resolve periodic near-matches by correlating the attack's first derivative
// near a candidate. The full interval is searched in low confidence cases.
function attackCorrelation(pcm,index){
 let l=0,r=0,total=0,ref=0
 for(let i=1;i<360;i++){
   const k=2*(index+i)
   const a=pcm[k]-pcm[k-2],b=pcm[k+1]-pcm[k-1]
   const x=template[i]-template[i-1]
   l+=x*a;r+=x*b
   total+=a*a+b*b;ref+=x*x
 }
 return Math.sqrt((Math.max(l,0)**2+Math.max(r,0)**2)/(Math.max(total,1e-18)*ref))
}
function locate(pcm,lower,upper){
 let max=0,when=lower
 const lo=Math.floor(lower*hz),hi=Math.min(Math.ceil(upper*hz),pcm.length/2-template.length)
 for(let t=lo;t<hi;t+=5){
   const {score}=correlate(pcm,t,5)
   if(score>max){max=score;when=t}
 }
 let best=null
 for(let t=Math.max(lo,when-64);t<=Math.min(hi,when+64);t++){
   const c=correlate(pcm,t,1)
   if(!best||c.score>best.score)best={...c,t}
 }
 const coarse=best.t
 if(best.score>=.6){
   let top=-1
   const radius=best.score<.94?hi-lo:.1*hz
   for(let t=Math.max(lo,coarse-radius);t<=Math.min(hi,coarse+radius);t++){
     const transient=attackCorrelation(pcm,t)
     if(transient<.17)continue
     const c=correlate(pcm,t,1)
     const strength=Math.hypot(c.l,c.r)/refPower/Math.SQRT2
     const quality=.35*c.score+.28*transient+.37*Math.min(strength,1.)
     if(quality>top){top=quality;best={...c,t}}
   }
 }
 const {score,l,r,t}=best
 const ild=20*Math.log10(Math.max(1e-10,Math.abs(r))/Math.max(1e-10,Math.abs(l)))
 return {score:round(score),coarse,sample:t,ms:round(t/48),ild:round(ild,3)}
}
function windowILD(pcm,start){
 let ll=0,rr=0
 for(let k=start+960;k<start+5760;k++){
  ll+=pcm[2*k]**2;rr+=pcm[2*k+1]**2
 }
 return round(10*Math.log10(rr/ll),3)
}
const table=[]
for(const take of [tag,extra]){
 const data=JSON.parse(fs.readFileSync('qa/guide/'+take+'/results.json'))
 for(const c of data.cases){
   for(const clip of c.clips){
     const pcm=read(take,clip.id)
     assert.equal(pcm.length,clip.frames*2)
     const sample=locate(pcm,.25,4.25)
     const mixILD=windowILD(pcm,sample.sample)
     const row=c.rows.find(r=>r.hOn-clip.offset===clip.hornOn)
     const local=row.bell.local
     const lamp=row.bell.beacon??round((Math.atan2(5.45-row.bell.x,1680-row.bell.s)*180/Math.PI-row.bell.heading+540)%360-180,3)
     const side=(x,tolerance)=>Math.abs(x)<=tolerance?'C':x<0?'L':'R'
     table.push({clip:clip.id,...sample,mixILD,eventSample:clip.bellOn,error:sample.sample-clip.bellOn,
       local,lamp,detected:side(sample.ild,.25),localSide:side(local,.5),lampSide:side(lamp,.5)})
   }
   if(c.id.startsWith('contact')||c.id.endsWith('-same')){
     const sample=locate(read(take,c.id),1.5,3.6)
     const b=c.events.find(e=>e.cue==='bell')
     const d=read(take,c.id+'-bell')
     const first=d.findIndex(x=>Math.abs(x)>1e-4)
     const eventSample=first>=0?first>>1:null
     table.push({clip:c.id,...sample,exists:!!b,eventSample,error:eventSample===null?null:sample.sample-eventSample})
   }
 }
}
fs.writeFileSync(dir+'/pcm.json',JSON.stringify(table,null,2))
const headers=['clip','score','sample','ms','ild','mixILD','eventSample','error','local','lamp','detected','localSide','lampSide','exists']
fs.writeFileSync(dir+'/pcm.csv',[headers.join(','),...table.map(r=>headers.map(k=>r[k]??'').join(','))].join('\n')+'\n')
console.table(table.map(({clip,score,error,ild,mixILD,local,lamp})=>({clip,score,error,ild,mixILD,local,lamp})))
