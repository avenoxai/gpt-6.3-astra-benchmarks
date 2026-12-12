// Independent reconstruction. Each sample is the state consumed by a live rAF,
// including missed frames. Compare it to a fresh physics run from the input tape.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {state,step,K} from '../../src/sim'
import {audioFrame} from '../../src/track'
import {firstTicks,overture} from '../../src/opening'
import {analyse} from './stats.mjs'
for(const folder of process.argv.slice(2)){
 const read=(file:string)=>JSON.parse(fs.readFileSync(folder+'/'+file+'.json','utf8'))
 const {hardware,frames}=read('trace'), {errors,route}=read('data'), {version,keys,view}=read('keys')
 assert.equal(version,3);assert.equal(firstTicks,750);assert.deepEqual(errors,[])
 assert.ok(!hardware.contextLost&&hardware.webgl2)
 const live = frames.filter((f:any)=>f.n>=0)
 const {summary:p,frames:timing}=analyse(live)
 const g=state()
 let yaw=0,pitch=0,i=0,used=0,cam=0,blasts=0
 let maxDrift=0,firstMismatch:any=null
 const cues:any[]=[],spikes=timing.filter((f:any)=>f.ms>90)
 for(let n=0;n<firstTicks;n++){
   const {cue}=audioFrame(overture(n/60))
   if(cue)cues.push([n,cue])
 }
 for(const row of live){
   assert.deepEqual(row.screen,[1920,1080])
   while(g.n<row.n){
     assert.ok(!g.done&&g.n<keys.length)
     const k=keys[g.n]
     if((k&~g.prev)&K.cam)cam++
     if((k&~g.prev)&K.horn)blasts++
     while(i<view.length&&view[i][0]<=g.n){
       yaw=view[i][1];pitch=view[i][2];i++
     }
     step(g,k)
     const {cue}=audioFrame(g)
     if(cue)cues.push([g.n+firstTicks,cue])
   }
   const sample={s:g.s,x:g.x,a:g.a,v:g.v,cam:g.cam,yaw,pitch,route:g.route,done:g.done,hits:g.hits,rescues:g.rescues,horns:g.horns}
   for(const [name,value] of Object.entries(sample)){
     const delta=Math.abs(Number(row[name])-Number(value))
     assert.ok(Number.isFinite(delta))
     maxDrift=Math.max(maxDrift,delta)
     if(delta>1e-7)firstMismatch??={name,value,actual:row[name],n:g.n}
   }
   used++
 }
 const end={route:g.route,keys:g.n,seconds:g.n/60,arrived:g.arrival,child:g.child,mother:g.mother,cam,blasts,horns:g.horns,hits:g.hits,rescues:g.rescues,quality:g.quality,done:g.done}
 const checks={end,used,view:i,firstMismatch,maxDrift,buffer:p.resolutions,over90:spikes.length,lossSeconds90:spikes.reduce((v:number,r:any)=>v+(r.ms-1000/60)/1000,0),worst30over90:spikes.filter((f:any)=>f.elapsed>p.worst30.from&&f.elapsed<=p.worst30.to).length,
   seconds:p.elapsed,median:p.medianFPS,average:p.averageFPS,p95:p.p95,p99:p.p99,highest30:p.worst30.p95,firstFrame:firstTicks,receipt:firstTicks+g.n,filmFrames:firstTicks+g.n+180,cues}
 fs.writeFileSync(folder+'/reconstruction.json',JSON.stringify(checks,null,2))
 console.log(folder,{...checks,cues:cues.length})
 assert.equal(firstMismatch,null)
 assert.equal(i,view.length)
 assert.equal(g.n,keys.length)
 assert.equal(g.route,route==='inner'?1:2)
 assert.ok(g.done&&g.arrival>0&&g.child>g.arrival&&g.mother>g.child)
}
