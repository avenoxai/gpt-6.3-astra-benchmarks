import fs from 'node:fs'
import * as T from 'three'
import {state,step} from '../qa/cache/v0/src/sim'
import {smooth} from '../qa/cache/v0/src/route'
const parts=[{id:'iskele',start:1.5},{id:'kemer',start:45.75},{id:'kavusma',start:212}]
const {keys}=JSON.parse(fs.readFileSync('qa/inner.json','utf8'))
const g=state(),cam=new T.PerspectiveCamera(48,16/9,.06,1700)
for(const {id,start} of parts){
 const shots:number[][]=[],states:number[][]=[]
 for(let i=0;i<360;i++){
  const n=Math.round(start*60)+i
  while(g.n<n)step(g,keys[g.n])
  const a=i/360,u=smooth(-.22,1.2,a),h=g.a,cs=Math.cos(h),sn=Math.sin(h)
  const local=(x:number,y:number,z:number)=>new T.Vector3(g.x+x*cs-z*sn,y,-g.s+z*cs+x*sn)
  if(id==='iskele'){
   const rotation=1.23-u*.98,d=31.8-u*1.6
   cam.position.copy(local(d*Math.sin(rotation),4.6+6.4*u,d*Math.cos(rotation)))
   cam.lookAt(local(.12+u*1.1,4.32,-u*4.45));cam.fov=45+u*3
  }else if(id==='kemer'){
   cam.position.copy(local(6.5,10.95-2.12*smooth(489,535,g.s),31.4))
   cam.lookAt(local(1.35,3.75,-6.5));cam.fov=49
  }else{
   cam.position.set(g.x+39+25*u,26+23*u,-g.s+42+29*u)
   cam.lookAt(g.x+4,6+9*u,-g.s-43);cam.fov=52
  }
  shots.push([...cam.position.toArray(),...cam.quaternion.toArray(),cam.fov])
  states.push([g.n,g.x,g.s,g.a,g.v,g.r])
 }
 fs.writeFileSync('qa/r1/lock/'+id+'.json',JSON.stringify({id,start,shots,states}))
}
