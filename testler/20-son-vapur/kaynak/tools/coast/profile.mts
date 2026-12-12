import fs from 'node:fs'
import {fairway,smooth} from '../../qa/coast/lift/app/src/route.ts'
const {atan2,hypot,PI,abs,max,min}=Math
const read=(s:string)=>JSON.parse(fs.readFileSync('qa/coast/lift/'+s+'.json','utf8'))
const frames=[]
for(const setName of ['static','motion']){
 const {width,height,out}=read(setName)
 for(const row of out.filter(a=>a.mode===0&&!a.inside)){
  const g=row.summary,age=g.n/60-g.horn,lights=[]
  for(const q of row.projected){
   const d=-q.v[2]-g.s
   if(q.h<2.4*width/832||d>103)continue
   const dist=hypot(q.v[0]-row.pose[0],q.v[2]-row.pose[2])
   const hit=age-hypot(fairway(-q.v[2])-g.hx,g.hs+q.v[2])/55
   const reach=smooth(1110,1235,g.s)*(1-smooth(1552,1597,g.s))
   const rise=(1.45+2.15*smooth(1492,1535,g.s))*reach*smooth(9,18,d)
   lights.push({d,station:-q.v[2],dist,hit,rise,y:row.pose[1]-q.v[1],f:234/Math.tan(PI*row.pose[7]/360)})
  }
  if(lights.length)frames.push({row,lights,age})
 }
}
function grade(slow:number,ramp:number,tail:number,start:number,fall:number,delay:number,full:number,log=false){
 let rev=0,worst=0,deficit=0,close=0,maxVelocity=0,shortage=0,benefit=0
 const prev={}
 for(const {row,lights,age} of frames){
  const dep=[]
  for(const q of lights){
   const {d,station,dist,hit,rise,y,f}=q
   const amplitude=smooth(delay,ramp,hit)*smooth(slow,full,age)*(1-smooth(2.75,4.18,age))
   const elevation=rise*amplitude*(1-tail*smooth(start,fall,d))
   if(row.id.length>2){
    if(prev[station])maxVelocity=max(maxVelocity,abs(prev[station]-elevation)*f/dist)
    prev[station]=elevation
   }
   const angle=atan2(y-elevation,dist)*180/PI
   dep.push(angle)
   if(d>17&&d<49&&age>1.45&&age<3.24)benefit+=elevation
  }
  if(log)console.log(row.id,age.toFixed(2),dep.map(v=>v.toFixed(2)).join(' '))
  for(let i=1;i<dep.length;i++){
   const gap=dep[i-1]-dep[i]
   if(gap<-.25)rev++
   worst=min(worst,gap)
   if(lights[i].d<=59&&row.id.startsWith('DB')){close+=max(0,.73-gap)**2}
   deficit+=max(0,.17-gap)**2
   if(row.id==='DB')shortage+=max(0,.48-gap)**2
  }
 }
 const score=rev*3+deficit*1.7+close+shortage*6+max(0,maxVelocity-8)*.35-benefit*.005
 return {params:[slow,ramp,tail,start,fall,delay,full],rev,worst,deficit,close,maxVelocity,shortage,benefit,score}
}
const tests=[]
for(const slow of [.32,.52,.72])for(const ramp of [.5,.6,.72,.84])for(const tail of [.04,.12,.2,.28,.36])for(const start of [34,41,49])for(const fall of [62,70,78])for(const delay of [-.1,0,.05])for(const full of [1.77,2,2.26]){
 const q=grade(slow,ramp,tail,start,fall,delay,full)
 tests.push(q)
}
tests.sort((a,b)=>a.score-b.score)
console.table(tests.slice(0,5))
console.log(grade(...tests[0].params,true))
console.log(grade(.52,.6,.2,38,64,-.1,2,true))
