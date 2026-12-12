import {Sound} from '/src/sound.ts'
import {state,step,K,DT,mist} from '/src/sim.ts'
import {audioFrame} from '/src/track.ts'
import * as route from '/src/route.ts'
const {center}=route
const pathCenter=route.fairway??center
// Physical target derived from route geometry and fog, independently of the mix.
const leadAt=g=>route.fairway?45-21*mist(g):45

const hz=48000
const samplesPerTick=hz*DT
if(!Number.isInteger(samplesPerTick))throw new Error('Adjust sample mapping for this physics rate')
const round=(x,n=5)=>Number(x.toFixed(n))
const deg=180/Math.PI
const rad=Math.PI/180
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const point=(g,x,s)=>wrap(Math.atan2(x-g.x,s-g.s)-g.a)*deg
function telemetry(g,f){
  const lead=leadAt(g)
  const local=point(g,pathCenter(g.s+lead,g.route===2),g.s+lead)
  const berth=point(g,0,1680)
  const beacon=point(g,5.45,1680)
  return {n:g.n,lead:round(lead),t:round(g.n*DT),s:round(g.s,3),x:round(g.x,3),heading:round(g.a*deg,3),arrived:g.arrival>=0,local:round(local,3),
    berth:round(berth,3),beacon:round(beacon,3),pan:round(f.pan),speed:round(g.v,2),fog:round(mist(g),3),cue:g.cue,arch:round(f.arch,3)}
}
function simulate(g,keys){
  const frames=[],poses=[],events=[]
  for(const k of keys){
    if(g.done)break
    step(g,k)
    const f=audioFrame(g)
    const data=telemetry(g,f)
    if(f.cue)events.push({i:frames.length,...data})
    frames.push(f)
    poses.push(data)
  }
  return {frames,poses,events,done:g.done}
}
const firstHorn=45
function control(spec){
  const {angle=0,s=1278,velocity=0,steer=0,steerStart=0,steerEnd=145,heading,offset=0,from=6600}=spec
  const g=state()
  const x=center(s)+offset
  const lead=leadAt({...g,s})
  const ray=spec.reference==='beacon'?Math.atan2(5.45-x,1680-s):Math.atan2(pathCenter(s+lead)-x,lead)
  const a=heading??wrap(ray-angle*rad)
  Object.assign(g,{n:from,s,x,a,follow:a,route:1,v:velocity})
  const keys=Array.from({length:390},(_,i)=>{
    const since=i-firstHorn
    return (i===firstHorn?K.horn:0)|
      (since>=steerStart&&since<steerEnd?(steer<0?K.left:steer>0?K.right:0):0)
  })
  return simulate(g,keys)
}

async function render(frames,skipCue,level=1){
  const context=new OfflineAudioContext(2,samplesPerTick*frames.length,hz)
  const bus=new Sound(context)
  bus.volume(level)
  for(const [i,f] of frames.entries()){
    bus.tick(i*DT,skipCue===f.cue?{...f,cue:''}:f)
  }
  const pcm=await context.startRendering()
  return [pcm.getChannelData(0),pcm.getChannelData(1)]
}
const diff=(signal,ref,i)=>signal[i]-(ref?ref[i]:0)
function rms(sig,ref,lo,hi){
  let v=0
  for(let i=lo;i<hi;i++){const x=diff(sig,ref,i);v+=x*x}
  return Math.sqrt(v/(hi-lo))
}
const db=x=>20*Math.log10(Math.max(1e-10,x))
function region(samples,ref,from,start,end){
 const lo=Math.max(0,from+Math.round(hz*start)),hi=Math.min(samples[0].length,from+Math.round(hz*end))
 if(hi<=lo)return null
 const l=rms(samples[0],ref?.[0],lo,hi),r=rms(samples[1],ref?.[1],lo,hi)
 return {l:round(l,7),r:round(r,7),ild:round(db(r)-db(l),3),level:round(db(Math.hypot(l,r)/Math.SQRT2),3)}
}
function onset(samples,ref,index){
 const start=Math.max(0,index-480)
 const end=Math.min(samples[0].length,index+hz*.48)
 for(let i=start;i<end;i++){
   if(Math.max(Math.abs(samples[0][i]-ref[0][i]),Math.abs(samples[1][i]-ref[1][i]))>=1e-4)return i
 }
 return null
}
function peak(samples){
 let peak=0
 for(const c of samples)for(const x of c)peak=Math.max(peak,Math.abs(x))
 if(!Number.isFinite(peak))throw Error('Non-finite sample')
 return round(peak,8)
}
function directions(samples,withoutBell,withoutHorn,timeline){
 const out=[]
 for(const h of timeline.events.filter(e=>e.cue==='horn')){
   const b=timeline.events.find(e=>e.i>h.i&&e.i<h.i+Math.round(5.9/DT)&&e.cue==='bell')
   if(!b){
     const child=timeline.events.find(e=>e.i>h.i&&e.i<h.i+Math.round(5.9/DT)&&e.cue==='child')
     out.push({horn:h,bell:null,child,afterArrival:h.arrived});continue
   }
   const h0=samplesPerTick*h.i,b0=samplesPerTick*b.i
   const hOn=onset(samples,withoutHorn,h0),bOn=onset(samples,withoutBell,b0)
   const mix=region(samples,null,b0,.02,.12)
   const direct=region(samples,withoutBell,b0,.02,.12)
   const mask=region(withoutBell,null,b0,.02,.12)
   const tail=region(samples,withoutBell,b0,.45,.80)
   const after=timeline.poses[b.i+36]
   const attack=region(samples,null,b0,0,.25)
   const later=region(samples,null,b0,.45,.80)
   const dryGap=region(samples,withoutBell,b0,-.2,-.025)
   const delta=bOn===null||hOn===null?null:bOn-hOn
   out.push({horn:h,bell:b,delayTicks:b.i-h.i,hOn,bOn,delta,delayMs:delta===null?null:round(delta*1000/hz,4),
     onsetDirectOffset:bOn===null?null:bOn-b0,mix,direct,mask,attack,later,tail,
     signalToMaskDb:round(direct.level-mask.level,2),beforeBellResidualDb:dryGap.level,after,
     localSideOK:Math.abs(b.local)<.5?Math.abs(mix.ild)<.5:Math.sign(b.local)===Math.sign(mix.ild),
     berthSideOK:Math.abs(b.berth)<.5?Math.abs(mix.ild)<.5:Math.sign(b.berth)===Math.sign(mix.ild)})
 }
 return out
}
// Export samples without normalization or stereo rebalancing. PCM is interleaved f32le.
async function emit(id,signal,reference,from,to){
 const start=Math.max(0,from),end=Math.min(signal[0].length,to)
 const interleaved=new Float32Array((end-start)*2)
 for(let i=start;i<end;i++){
  for(let c=0;c<2;c++)interleaved[2*(i-start)+c]=diff(signal[c],reference?.[c],i)
 }
 const bytes=new Uint8Array(interleaved.buffer)
 let raw=''
 for(let offset=0;offset<bytes.length;offset+=8192)raw+=String.fromCharCode(...bytes.subarray(offset,offset+8192))
 await window.keepAudio(id,btoa(raw))
}
// Reuse the real helm and its resulting collisions, altering only the whistle input.
function eventProbe(spec){
 const g=state()
 const press=spec.press
 const start=Math.max(0,press-1-45)
 const end=start+(spec.frames||390)
 const keys=spec.keys?spec.keys.slice(0,end):new Array(end).fill(0)
 for(let i=0;i<keys.length;i++){
   keys[i]&=~K.horn
   if(i+1===press||i+1===spec.again)keys[i]|=K.horn
 }
 for(const k of keys.slice(0,start))step(g,k)
 const timeline=simulate(g,keys.slice(start))
 timeline.intended={press,again:spec.again,horns:g.horns,firstTick:start+1}
 return timeline
}
async function run(spec){
 const timeline=spec.press?eventProbe(spec):spec.keys?simulate(state(),spec.keys):control(spec)
 const frames=timeline.frames
 const samples=await render(frames,undefined,spec.level)
 const withoutBell=await render(frames,'bell',spec.level)
 const withoutHorn=await render(frames,'horn',spec.level)
 const rows=directions(samples,withoutBell,withoutHorn,timeline)
 const signalPeak=peak(samples)
 const clips=[]
 if(spec.press){
    await emit(spec.id,samples,null,0,samples[0].length)
    await emit(spec.id+'-bell',samples,withoutBell,0,samples[0].length)
    const maxDifference=reference=>{
       let loudest=0
       for(let c=0;c<2;c++)for(let i=0;i<samples[c].length;i++)loudest=Math.max(loudest,Math.abs(samples[c][i]-reference[c][i]))
       return round(loudest,7)
    }
    timeline.intended.hornResidualPeak=maxDifference(withoutHorn)
    timeline.intended.bellResidualPeak=maxDifference(withoutBell)
 }
 if(spec.clips){
  for(const [i,row] of rows.entries()){
   if(!row.bell||!spec.clips.includes(i))continue
   const offset=spec.keys?Math.max(0,row.horn.i-45)*samplesPerTick:0
   const end=offset+samplesPerTick*390
   const stem=spec.keys?spec.id+'-'+row.bell.n:spec.id
   await emit(stem,samples,null,offset,end)
   await emit(stem+'-bell',samples,withoutBell,offset,end)
   clips.push({id:stem,offset,frames:Math.min(samples[0].length,end)-offset,hornOn:row.hOn-offset,bellOn:row.bOn-offset})
  }
 }
 return {id:spec.id,intended:timeline.intended,kind:spec.keys?'recording':'control',frames:frames.length,done:timeline.done,peak:signalPeak,rows,events:timeline.events,clips}
}
function cooldown(){
 const failures=[]
 // Start each case one tick before the first pulse and advance to the
 // released key state just before the second. Full replays cover 8→368 below.
 for(let n=1;n<=13200;n++){
   const g=state()
   g.n=n-1
   step(g,K.horn)
   g.n+=358
   step(g,0)
   step(g,K.horn)
   if(g.horns<2)failures.push([n,g.n])
 }
 return {trials:13200,misses:failures.length,failures}
}
function landmarks(keys){
 const g=state(),ticks={}
 for(const k of keys){
   step(g,k&~K.horn)
   if(g.cue==='hit'&&g.n>200&&!ticks.contact)ticks.contact=g.n
   if(g.cue==='soft'){ticks.arrival=g.n;break}
 }
 return ticks
}
window.guide={run,cooldown,landmarks}
