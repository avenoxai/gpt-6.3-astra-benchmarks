import {chrome} from './browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const root=process.argv[2]??'qa/r5/E/online'
fs.mkdirSync(root,{recursive:true})
const b=await chrome()
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{
  let generation=0
  const start=AudioBufferSourceNode.prototype.start
  const touches=[]
  window.traces={input:[],touches,samples:[],contexts:[]}
  addEventListener('click',e=>window.traces.input.push([e.target.id,performance.now()]),true)
  addEventListener('keydown',e=>window.traces.input.push([e.code,performance.now()]),true)
  AudioBufferSourceNode.prototype.start=function(...args){
   const now=this.context.currentTime
   touches.push({generation,ctx:now,stamp:performance.now(),at:args[0]||0,lead:args[0]-now,rate:this.playbackRate.value,duration:this.buffer?.duration,n:window.inspectVoyage?.()?.n})
   return start.apply(this,args)
  }
  const Original=window.AudioContext
  window.AudioContext=class extends Original{
   constructor(o){
    super(o)
    const id=++generation
    const evt={id,sampleRate:this.sampleRate,start:performance.now(),rated:this.baseLatency,states:[]}
    window.traces.contexts.push(evt)
    this.onstatechange=()=>evt.states.push([performance.now(),this.state,this.currentTime])
    const connect=AudioNode.prototype.connect
    const meter=this.createAnalyser()
    meter.fftSize=2048
    AudioNode.prototype.connect=function(target,...opts){
     if(target===meter.context.destination)connect.call(this,meter)
     return connect.call(this,target,...opts)
    }
    const data=new Float32Array(2048)
    const sample=()=>{
     if(id!==generation)return
     meter.getFloatTimeDomainData(data)
     let sq=0,peak=0
     for(const v of data){sq+=v*v;peak=Math.max(peak,Math.abs(v))}
     const game=window.inspectVoyage()
     window.traces.samples.push({stamp:performance.now(),soundTime:this.currentTime,state:this.state,id,n:game.n,playing:game.playing,rms:Math.sqrt(sq/data.length),peak})
     requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
   }
  }
 })
 const wait=fn=>p.waitForFunction(fn,null,{timeout:30000})
 await p.goto((process.env.URL||'http://127.0.0.1:4176/')+'?test')
 await wait(()=>!!window.inspectVoyage)
 await p.locator('#start').click()
 await wait(()=>window.inspectVoyage().n>12)
 await p.keyboard.down('w')
 await p.keyboard.press('Space')
 await wait(()=>window.inspectVoyage().n>147)
 await p.keyboard.press('Escape')
 await wait(()=>window.inspectVoyage().ctx==='suspended')
 await p.locator('#gain').focus();await p.keyboard.press('Home')
 await p.locator('#start').click()
 await wait(()=>window.inspectVoyage().n>206)
 await p.keyboard.press('Escape')
 await wait(()=>window.inspectVoyage().ctx==='suspended')
 await p.locator('#gain').focus();await p.keyboard.press('End')
 await p.locator('#again').click()
 await p.keyboard.press('Space')
 await wait(()=>window.inspectVoyage().n>67)
 const info=await p.evaluate(()=>window.traces)
 const {input,samples,touches,contexts}=info
 const stats=contexts.map(ctx=>{
  const frames=samples.filter(s=>s.id===ctx.id&&s.playing)
  const a=frames.filter(s=>s.peak>.0002)
  const first=frames[0]
  return {id:ctx.id,firstTick:first?.n,latency:first?.stamp-ctx.start,audible:a[0]?.stamp-ctx.start,peak:Math.max(...a.map(s=>s.peak)),rate:ctx.sampleRate,pause:ctx.states.some(s=>s[1]==='suspended')}
 })
 console.log(stats)
 const markers=touches.filter(t=>t.duration<1.55&&t.duration>.62&&t.rate>.8&&t.rate<1.2)
 const spoons=touches.filter(t=>Math.abs(t.duration-.66)<.00003)
 const low=Math.min(...touches.filter(t=>t.at>0).map(t=>t.lead))
 const silenced=samples.filter(s=>s.id===1&&s.n>=166&&s.n<205)
 const mute=Math.max(...silenced.map(s=>s.peak))
 const summary={stats,input,errors,markers,spoons,low,mute}
 console.log('spoons',spoons.map(t=>[t.n,t.lead]),'min lead',low,'muted',mute,errors)
 fs.writeFileSync(root+'/data.json',JSON.stringify(info))
 fs.writeFileSync(root+'/check.json',JSON.stringify(summary,null,2))
 assert.equal(errors.length,0);assert.equal(spoons.length,2);assert.equal(stats.length,2)
 assert(stats.every(s=>s.peak<1&&s.peak>.03))
 assert.equal(mute,0)
}finally{await b.close()}
