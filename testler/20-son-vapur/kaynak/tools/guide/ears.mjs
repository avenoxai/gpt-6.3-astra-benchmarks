// Run from the repository root: node --import tsx tools/guide/ears.mjs <take> [legacy]
// Freeze the two sound modules before each take. No changes to any live module.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {stripTypeScriptTypes} from 'node:module'
import {chromium} from 'playwright-core'
import {stem, voyage} from '../mix.mts'
import {firstTicks,overture} from '../../src/opening.ts'
import {state, step, K, mist} from '../../src/sim.ts'
import {fairway} from '../../src/route.ts'

const [tag='sample',mode='current']=process.argv.slice(2)
if(!/^[a-zA-Z0-9_-]+$/.test(tag))throw Error('Use a simple take name')
const dir='qa/ears/'+tag
fs.mkdirSync(dir+'/clips',{recursive:true})
const freeze=(name,src)=>{
 const dest=dir+'/'+name+'.ts'
 if(!fs.existsSync(dest))fs.copyFileSync(src,dest)
 return fs.readFileSync(dest,'utf8')
}
const sound=freeze('source','src/sound.ts')
const track=freeze('track','src/track.ts')
const source=stripTypeScriptTypes(sound)
const ts=stripTypeScriptTypes(track).replace(/from\s*'\.\/(.*?)'/g,(_,name)=>"from '"+new URL('../../src/'+name+'.ts',import.meta.url).href+"'")
const {audioFrame}=await import('data:text/javascript;base64,'+Buffer.from(ts).toString('base64'))
const digest=x=>createHash('sha256').update(x).digest('hex')
const round=(x,d=6)=>Number(x.toFixed(d))
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
const hash={sound:digest(sound),track:digest(track)}
for(const mod of ['sim','hull-contact','route','opening'])hash[mod]=digest(fs.readFileSync('src/'+mod+'.ts'))
const asDeg=x=>round(180/Math.PI*angle(x),4)
const delta=(g,x,s)=>Math.atan2(x-g.x,s-g.s)-g.a
function pose(g,f){
 const lead=45-21*mist(g),ray=delta(g,fairway(g.s+lead,g.route===2),g.s+lead)
 const beacon=delta(g,5.45,1680)
 if(g.n>=0&&(Math.abs(Math.sin(ray)-f.pan)>1e-8||Math.abs(Math.sin(beacon)-(f.beacon??Math.sin(beacon)))>1e-8)){
  throw Error('Pan and independent geometry disagree at '+g.n)
 }
 return {n:g.n,s:round(g.s,2),x:round(g.x,2),yaw:asDeg(g.a),near:asDeg(ray),far:asDeg(beacon),
   alignment:round(Math.sin(ray),5),fog:round(f.fog,3),channel:round(f.channel??0,3)}
}
const keep=new Set(['inner-6586','inner-8842','outer-9834','swing-right','swing-left'])
function build(id){
 const g=state(),frames=[],poses=[],events=[]
 function emit(g){
  const f=audioFrame(g)
  if(f.cue)events.push({cue:f.cue,i:frames.length,n:g.n})
  poses.push(pose(g,f));frames.push(f)
 }
 if(['inner','outer'].includes(id)){
  const path='qa/r4/lab-g/tide-'+id+'-8.json'
  hash[id]=digest(fs.readFileSync(path))
  const keys=stem(path)
  for(let n=-firstTicks;n<0;n++)emit(overture((n+firstTicks)/60))
  emit(g)
  for(const k of keys){step(g,k);emit(g);if(g.done)break}
  // Compare event positions to the shared master-render helper before measuring a take.
  const actual=voyage(path)
  if(actual.frames.length!==frames.length||actual.frames.some((f,i)=>f.cue!==frames[i].cue))throw Error('Master alignment failed')
  if(!g.done||g.hits||g.rescues)throw Error('Replay changed')
 }else{
  const turn=id.endsWith('right')?1:-1
  const s=1278,x=fairway(s)
  const local=Math.atan2(fairway(s+24)-x,24)
  const a=local-(id==='behind'?Math.PI:turn*12*Math.PI/180)
  Object.assign(g,{n:6600,s,x,a,follow:a,route:1})
  for(let n=0;n<420;n++){
   const helm=id.startsWith('swing')&&n>=125&&n<289?(turn>0?K.right:K.left):0
   step(g,(n===45?K.horn:0)|helm);emit(g)
  }
 }
 const probes=events.filter(e=>e.cue==='bell').map(b=>{
    const horn=events.find(h=>h.cue==='horn'&&h.i===b.i-113)
    if(!horn)throw Error('No matching horn at '+b.n)
    const name=id==='inner'||id==='outer'?id+'-'+b.n:id
    return {name,save:keep.has(name),i:b.i,n:b.n,h:horn.i}
 })
 const child=events.find(e=>e.cue==='child'),call=events.find(e=>e.cue==='horn'&&child&&child.i-e.i===101)
 return {id,events,poses,frames,probes,call,child}
}

async function measure({frames,probes,source,legacy,call,child}){
 const {Sound}=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(source))
 const hz=48000
 const q=(x,d=3)=>Number(x.toFixed(d))
 const db=x=>20*Math.log10(Math.max(1e-10,x))
 const at=t=>Math.round(t*hz)
 const frame=n=>800*n
 async function render(settings,skip){
   const c=new OfflineAudioContext(2,frame(frames.length),hz)
   const sound=new Sound(c,settings)
   sound.volume(1)
   for(let i=0;i<frames.length;i++){
    const f=frames[i]
    sound.tick(i/60,f.cue===skip?{...f,cue:''}:f)
   }
   const pcm=await c.startRendering()
   const left=pcm.getChannelData(0),right=pcm.getChannelData(1)
   let peak=0
   const cut=(from,to)=>[left.slice(from,to),right.slice(from,to)]
   for(let n=0;n<left.length;n++)peak=Math.max(peak,Math.abs(left[n]),Math.abs(right[n]))
   if(!Number.isFinite(peak))throw Error('Invalid PCM')
   return {peak:q(peak,7),clips:probes.map(b=>cut(frame(b.h-45),frame(b.i+253))),
           child:call?cut(frame(call.i),frame(call.i+350)):null}
 }
 const raw=await render({guide:1,beacon:1})
 const off=await render({guide:1,beacon:1},'bell')
 const noHorn=await render({guide:1,beacon:1},'horn')
 const local=legacy?raw:await render({guide:1,beacon:0})
 const far=legacy?off:await render({guide:0,beacon:1})
 const muted=legacy?off:await render({guide:0,beacon:0})
 const minus=(a,b)=>a.map((c,i)=>c.map((v,n)=>v-b[i][n]))
 const peak=(a,start=0,end=a[0].length)=>{
   let greatest=0
   for(const c of a)for(let i=start;i<end;i++)greatest=Math.max(greatest,Math.abs(c[i]))
   return q(greatest,9)
 }
 const find=(pcm,from,to)=>{
   for(let i=from;i<to;i++)if(Math.max(Math.abs(pcm[0][i]),Math.abs(pcm[1][i]))>=1e-5)return i
   return null
 }
 function rms(pcm,lo,hi){
   let l=0,r=0
   for(let i=lo;i<hi;i++){l+=pcm[0][i]**2;r+=pcm[1][i]**2}
   if(!Number.isFinite(l+r))throw Error('Out-of-bounds window')
   return {ild:q((db(Math.sqrt(r))-db(Math.sqrt(l)))),level:q(db(Math.sqrt((r+l)/(2*(hi-lo)))))}
 }
 // Projection onto a Hann-windowed partial. This does not assume that the physical source is panned correctly.
 function tone(pcm,lo,hi,hz0){
   let l=0,r=0,lq=0,rq=0
   for(let n=lo;n<hi;n++){
     const t=n-lo,w=.5-.5*Math.cos(2*Math.PI*t/(hi-lo-1))
     const c=w*Math.cos(2*Math.PI*hz0*t/hz),s=w*Math.sin(2*Math.PI*hz0*t/hz)
     l+=pcm[0][n]*c;lq+=pcm[0][n]*s;r+=pcm[1][n]*c;rq+=pcm[1][n]*s
   }
   const a=Math.hypot(l,lq),b=Math.hypot(r,rq)
   return {ild:q(db(b)-db(a)),level:q(db(2*Math.hypot(a,b)/(hi-lo-1)))}
 }
 async function save(id,signal){
   const pcm=new Float32Array(signal[0].length*2)
   for(let i=0;i<signal[0].length;i++){pcm[i*2]=signal[0][i];pcm[i*2+1]=signal[1][i]}
   const bytes=new Uint8Array(pcm.buffer)
   let raw=''
   for(let n=0;n<bytes.length;n+=8192)raw+=String.fromCharCode(...bytes.subarray(n,n+8192))
   await window.keepEars(id,btoa(raw))
 }
 const rows=[]
 for(const [j,b] of probes.entries()){
   const mix=raw.clips[j],bed=off.clips[j]
   const guide=minus(local.clips[j],muted.clips[j]),beacon=minus(far.clips[j],muted.clips[j])
   const both=minus(mix,bed)
   const h=frame(45),zero=frame(158)
   const hornOn=find(minus(mix,noHorn.clips[j]),h-320,h+8000)
   const guideOn=find(guide,zero-320,zero+8000)
   const lampOn=find(beacon,zero-320,zero+at(1.4))
   const split=peak(minus(minus(both,guide),beacon))
   const maskLeak=legacy?null:peak(minus(muted.clips[j],bed))
   const samples={hornOn,guideOn,lampOn,delay:guideOn===null||hornOn===null?null:guideOn-hornOn,
       guideOffset:guideOn===null?null:guideOn-zero,beaconOffset:lampOn===null?null:lampOn-zero,split,maskLeak}
   const windows=[]
   for(const [event,offset,hz0] of [['first',0,legacy||frames[b.i].channel<.085?440:587.33],['pier',.92,146.83],
        ['second',1.72,880.995],['third',2.73,588.505]]){
     const lo=zero+at(offset+.02),hi=zero+at(offset+.12),target=event==='pier'?beacon:guide
     const base=event==='pier'?local.clips[j]:far.clips[j]
     windows.push({event,offset,hz0,mix:rms(mix,lo,hi),guide:rms(guide,lo,hi),beacon:rms(beacon,lo,hi),
       bed:rms(bed,lo,hi),response:rms(both,lo,hi),projected:tone(mix,lo,hi,hz0),
       reference:tone(target,lo,hi,hz0),mask:tone(base,lo,hi,hz0)})
   }
   const curve=[]
   if(b.save)for(let k=0;k<205;k++){
     const tm=k*.02,lo=zero+at(tm),hi=lo+at(.02)
     const a=rms(guide,lo,hi),f=rms(beacon,lo,hi),m=rms(mix,lo,hi)
     curve.push([q(tm+.01),a.ild,a.level,f.ild,f.level,m.ild,m.level])
   }
   if(b.save){
      await save(b.name,mix)
      if(!legacy&&b.name==='inner-6586'){
        await save(b.name+'-guide',guide);await save(b.name+'-beacon',beacon)
      }
   }
   rows.push({...b,samples,windows,curve})
 }
 return {peak:raw.peak,rows,child:child&&call?{delay:child.i-call.i,ambientEffect:peak(minus(raw.child,off.child))}:null}
}
function save(id,b64){
 if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Invalid clip name')
 const raw=Buffer.from(b64,'base64'),h=Buffer.alloc(56)
 h.write('RIFF');h.writeUInt32LE(raw.length+48,4);h.write('WAVEfmt ',8)
 h.writeUInt32LE(16,16);h.writeUInt16LE(3,20);h.writeUInt16LE(2,22)
 h.writeUInt32LE(48000,24);h.writeUInt32LE(384000,28);h.writeUInt16LE(8,32);h.writeUInt16LE(32,34)
 h.write('fact',36);h.writeUInt32LE(4,40);h.writeUInt32LE(raw.length/8,44)
 h.write('data',48);h.writeUInt32LE(raw.length,52)
 fs.writeFileSync(dir+'/clips/'+id+'.wav',Buffer.concat([h,raw]))
}
const legacy=mode==='legacy'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']})
const report={tag,mode,hz:48000,tick:800,engine:browser.version(),hash,cases:[]}
try{
 for(const id of ['swing-right','swing-left','behind','inner','outer']){
   const page=await browser.newPage()
   await page.exposeFunction('keepEars',save)
   const {frames,probes,poses,events,call,child}=build(id)
   const out=await page.evaluate(measure,{source,frames,probes,legacy,call,child})
   await page.close()
   for(const row of out.rows){
     row.pose=poses[row.i]
     for(const w of row.windows){
       const p=poses[row.i+Math.round((w.offset+.07)*60)]
       w.pose=p
     }
     for(const entry of row.curve){
       const p=poses[row.i+Math.round(entry[0]*60)]
       entry.push(p.near,p.far)
     }
   }
   report.cases.push({id,frames:frames.length,events,...out})
   console.log(id,out.rows.length,out.peak,out.child??'',out.rows[0]?.samples)
   fs.writeFileSync(dir+'/ears.json',JSON.stringify(report,null,2))
 }
}finally{await browser.close()}
