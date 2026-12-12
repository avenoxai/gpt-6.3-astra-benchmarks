import * as T from 'three'
import {flow,overhead,parcel} from '../../src/air/steam/flow.ts'
import {state,step} from '../../src/sim.ts'
import {source,keys,url,query} from '../optic/states.mjs'
import {arches,position} from '../../art/steam/frame.mjs'
import {grid} from '../grid.mjs'
export {source,url,query,position,arches,grid}
const nozzles=[.13,3.97].map(z=>new T.Vector3(0,9.53,z+(9.53-4.5)*.091))
const advect=flow(168,nozzles)
const g=state('tide'),samples=Array.from({length:168},(_,id)=>parcel(id))
export const data={}
for(let i=0;i<=5200;i++){
 if(i)step(g,keys[i-1])
 if(!(i>3030&&i<=3299||i>4960&&i<=5200))continue
 const v=overhead(g),idx=i<4000?0:1
 const p=q=>{const a=q.x-v.x,b=q.z+v.s;return [a*v.c+b*v.d,q.y,b*v.c-a*v.d]}
 const t=g.n/60,spin=-g.spin*.17+.014*Math.sin(t)
 const orient=new T.Euler(.012*Math.sin(1.4*t),-g.a,spin,'YXZ')
 const offset=new T.Vector3(g.x,.17*Math.sin(1.8*t)+g.boost*.82,-g.s)
 const lips=nozzles.map(q=>p(q.clone().applyEuler(orient).add(offset)))
 const [tx,ty,tz]=p(offset)
 let diffuse=0,contact=0,cx=0,cy=0,cz=0,maxPressure=0
 const steam=samples.map(q=>{
  advect(g,v,q)
  const [x,y,z]=p(q.point),{rx,ry,age,density,pressure}=q
  const w=density*pressure*rx*ry*(Math.abs(z)<5?1:0)
  diffuse+=density*rx*ry;contact+=w;cx+=w*x;cy+=w*y;cz+=w*z
  maxPressure=Math.max(maxPressure,pressure)
  return {x,y,z,rx,ry,age,density,pressure}
 })
 data[i]={n:i,idx,tx,ty,tz,lips,steam,contact,diffuse,cx:cx/contact,cy:cy/contact,cz:cz/contact,maxPressure,horn:g.horn}
}
if(process.argv[1]?.endsWith('/duman/steam.mjs')){
 for(const {idx,n,tx,tz,contact,cx,cy,cz,maxPressure,horn} of Object.values(data)){
  if(n%10!==0)continue
  console.log([idx,n,tx,tz,contact,cx,cy,cz,maxPressure,n/60-horn].map(x=>Math.round(x*100)/100).join('\t'))
 }
}
