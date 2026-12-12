// Run after extracting the tagged build into qa/cache/v0. Do not run old keys through
// current physics; they would now move the ship to a different part of the scene.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {state,step} from '../qa/cache/v0/src/sim'
import {capture} from './film.mjs'
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const [root='qa/pair',w='960',subset='all']=process.argv.slice(2)
const source='qa/inner.json'
const {keys}=JSON.parse(fs.readFileSync(source,'utf8'))
const g=state(),summary=[]
let childS,reunionX,reunionS
for(const id of ['iskele','kosk','kemer','kavusma']){
 const path='qa/'+(id==='kosk'?'r2':'r1')+'/lock/'+id+'.json'
 const {start,shots,states}=JSON.parse(fs.readFileSync(path,'utf8'))
 const locks=[]
 for(const [i,ref] of states.entries()){
  while(g.n<ref[0]){
   step(g,keys[g.n])
   if(g.child>=0)childS??=g.s
   if(g.mother>=0){reunionS??=g.s;reunionX??=g.x}
  }
  assert.deepEqual([g.n,g.x,g.s,g.a,g.v,g.r],ref)
  locks.push({...g,alarms:[],history:g.wake.length,wake:i?undefined:structuredClone(g.wake),
   childS,reunionX,reunionS,follow:g.a,recoil:-1000,resetThrottle:false})
 }
 if(subset!=='all'&&!subset.split(',').includes(id))continue
 const stats=[]
 for(const retro of [true,false]){
  const port=retro?4076:4176
  const dest=root+'/'+id+'-'+(retro?'ilk':'son')
  const rep=await capture({url:'http://127.0.0.1:'+port+'/',dest,width:Number(w),duration:shots.length/60,locks,retro,source,poses:shots,start,collect:true})
  assert.equal(rep.locked,shots.length)
  const tested=rep.shots.map((s:number[])=>s.slice(0,8))
  assert.equal(hash(tested),hash(shots))
  stats.push({dest,hash:hash(tested),n:rep.locked})
 }
 summary.push({id,start,stats,keys:hash(keys.slice(0,states.at(-1)[0])),transform:hash(states),lens:hash(shots)})
 fs.writeFileSync(root+'/metrics.json',JSON.stringify(summary,null,2))
}
