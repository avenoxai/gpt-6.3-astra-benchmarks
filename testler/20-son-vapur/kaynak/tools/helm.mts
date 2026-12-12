import fs from 'node:fs'
import {state,step,K,angle,handling,type Response} from '../src/sim'
import {fairway as center,course as tangent} from '../src/route'
import {survey} from '../src/hull-contact'
import {navigate} from './drill'
import {newTrip} from '../src/record'
const root=process.argv[2]||'qa/r4/lab'
fs.mkdirSync(root,{recursive:true})
const rounds:any[]=[]
for(const feel of Object.keys(handling) as Response[]){
 const trials=[]
 for(const route of ['inner','outer'])for(const delay of [1,5,8,13,18,23,30]){
  const g=state(feel),outer=route==='outer'
  const tape=newTrip(),marks=[]
  let k=0,changes=0,peak=0,squared=0,diff=0,worst=0,count=0,high=0
  const away=new Set()
  while(g.n<19400&&!g.done){
   const prev=g.a,p=g.s,x=g.x
   if(g.n%delay===0){
    const next=navigate(g,outer,false,false)
    if((k^next)&12)changes++
    k=next
   }
   tape.keys.push(k)
   step(g,k)
   if(g.cue&&!['chime','seagull','horn','bell'].includes(g.cue))marks.push([g.n,g.cue,g.obstacle,g.x,g.s,g.v,g.a])
   if(g.s>205&&g.s<1655){
    const q=Math.abs(g.x-center(g.s,outer))
    const w=Math.abs(angle(tangent(g.s,outer)-g.a))
    squared+=q*q;count++;high=Math.max(high,q)
    diff=Math.max(diff,w)
    if(q>8)away.add(Math.floor(g.n/60))
   }
   worst=Math.max(worst,Math.hypot(g.x-x,g.s-p))
   peak=Math.max(peak,Math.abs(angle(g.a-prev))*60*180/Math.PI)
  }
  trials.push({route,delay,done:g.done,routeOK:outer?g.route===2:g.route===1,seconds:+(g.n/60).toFixed(1),changes,hits:g.hits,quality:g.quality,far:away.size,peak:+peak.toFixed(2),rms:+Math.sqrt(squared/count).toFixed(2),wide:+high.toFixed(2),jump:+worst.toFixed(3),angle:+diff.toFixed(2)})
  if([5,8,18,23].includes(delay))fs.writeFileSync(root+'/'+feel+'-'+route+'-'+delay+'.json',JSON.stringify({...tape,marks}))
 }
 const g=state(feel)
 for(let i=0;i<390;i++)step(g,K.up)
 const speed=g.v,s=g.s
 let stop=g.n
 while(g.v>.01)step(g,K.down)
 const braking={speed,metres:g.s-s,seconds:(g.n-stop)/60}
 rounds.push({feel,trials,braking})
 console.log(feel,braking)
 console.table(trials)
}
fs.writeFileSync(root+'/rounds.json',JSON.stringify(rounds,null,2))
const rootA='qa/helm-study/'
const check=[]
for(const row of JSON.parse(fs.readFileSync(rootA+'verified.json','utf8'))){
 const {name,at}=row
 const keys=JSON.parse(fs.readFileSync(rootA+name+'.json','utf8')).keys
 const g=state('old')
 let onset=-1,after=-1,deep=-99,q=0,rot=0
 const issues:any[]=[]
 for(const k of keys){
  const x=g.x,s=g.s,a=g.a
  step(g,k)
  if(g.cue==='hit'){
   if(onset<0)onset=g.n
   if(g.n>at-70&&after<0)after=g.n
   issues.push([g.n,g.obstacle])
  }
  q=Math.max(q,Math.hypot(g.x-x,g.s-s))
  rot=Math.max(rot,Math.abs(angle(g.a-a)))
  deep=Math.max(deep,survey(g).depth)
 }
 check.push({name,at,onset,after,issues:JSON.stringify(issues),maxStep:q.toFixed(3),deep:deep.toFixed(6),degrees:(rot*180/Math.PI).toFixed(2),soft:g.arrival>0})
}
console.table(check)
fs.writeFileSync(root+'/cases.json',JSON.stringify(check,null,2))
