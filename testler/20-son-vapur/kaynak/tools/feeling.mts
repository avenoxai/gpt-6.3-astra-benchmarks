// Compare inertia with identical holds and with infrequent delayed observations.
// The latter is a deterministic steering exercise, not a user study.
import fs from 'node:fs'
import {state,step,K,handling,angle,type Response} from '../src/sim'
import {fairway,clip,random,smooth} from '../src/route'
const root=process.argv[2]||'qa/r4/feel'
fs.mkdirSync(root,{recursive:true})
const avg=(a:number[])=>+(a.reduce((s,v)=>s+v,0)/a.length).toFixed(2)
const percentile=(a:number[],k:number)=>+[...a].sort((x,y)=>x-y)[Math.floor(k*a.length)].toFixed(2)
const rad=180/Math.PI
const result=[],sweep=[]
for(const feel of Object.keys(handling) as Response[]){
 const g=state(feel)
 const pulse=[]
 g.s=265;g.x=fairway(g.s);g.a=0;g.v=8.7;g.follow=0
 for(let i=0;i<180;i++){
  step(g,K.up|(i<30?K.left:0))
  pulse.push([i,g.r,g.spin,g.a*rad,g.follow*rad,g.v])
 }
 const roll=state(feel);roll.v=9.4;roll.s=199;roll.x=53
 let coast=0,brake=0
 while(roll.v>5&&roll.n<400){step(roll,0);coast++}
 const inertial=roll.s-199
 const stop=state(feel);stop.v=9.4;stop.s=199;stop.x=53
 while(stop.v>0&&stop.n<460){step(stop,K.down);brake++}
 const runs=[]
 for(const outer of [false,true])for(let i=0;i<18;i++){
  const h=state(feel),r=random(731+i)
  let k=0,next=0,changes=0,osc=0,lastSide=0,dmax=0,penalty=0
  const cross:number[]=[],steer:number[]=[],samples:number[][]=[],keys:number[]=[]
  let clips=0
  while(h.s<1600&&h.n<15300){
   samples.push([h.s,h.x,h.a,h.r,h.spin,h.v])
   if(h.n>=next){
    const delay=Math.round(4+r()*7+(i%3)*3)
    const [s,x,a,helm,spin,v]=samples[Math.max(0,h.n-delay)]
    const lead=Math.min(24+3*(i%2),16+1.1*Math.max(0,v))
    const ref=fairway(s+lead,outer)
    const bearing=Math.atan2(ref-x+(r()-.5)*1.2,lead)
    const offset=angle(bearing-a)-(i<6?.12:i<12?.35:.55)*spin-helm*.08
    const t=offset>.072?8:offset<-.072?4:0
    if(t!==(k&12))changes++
    if(t&&lastSide&&t!==lastSide)osc++
    if(t)lastSide=t
    k=t|(v<10.2-smooth(1100,1200,s)*3.2?1:0)
    if(h.n>100&&h.n-h.horn*60>385)k|=K.horn
    next+=Math.round(13+10*r()+6*(i%3))
   }
   step(h,k);keys.push(k)
   const d=Math.abs(fairway(h.s,outer)-h.x)
   if(h.s>34){cross.push(d);steer.push(Math.abs(h.spin)*rad)}
   dmax=Math.max(d,dmax)
   if(d>9)penalty++
   if(h.cue==='hit')clips++
  }
  runs.push({i,outer,route:h.route,t:h.n/60,success:h.s>=1600&&h.route===(outer?2:1),osc,changes,dmax,penalty:penalty/60,clips,cross:avg(cross),d95:percentile(cross,.95),spin95:percentile(steer,.95)})
  if(i===13)fs.writeFileSync(root+'/'+feel+'-'+(outer?'outer':'inner')+'.json',JSON.stringify({keys}))
 }
 const row={feel,course500:+pulse[29][3].toFixed(2),end:+pulse[179][3].toFixed(2),camera500:+pulse[29][4].toFixed(2),slowMetres:+inertial.toFixed(1),braking:+(stop.s-199).toFixed(1),
  success:runs.filter(r=>r.success).length,clips:avg(runs.map(r=>r.clips)),reversals:avg(runs.map(r=>r.osc)),loss:avg(runs.map(r=>r.penalty)),off:avg(runs.map(r=>r.d95)),rpm:avg(runs.map(r=>r.spin95))}
 result.push(row);sweep.push({feel,pulse,runs})
}
console.table(result)
fs.writeFileSync(root+'/runs.json',JSON.stringify(sweep,null,1));fs.writeFileSync(root+'/summary.json',JSON.stringify(result,null,2))
