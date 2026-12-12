import fs from 'node:fs'
import * as T from 'three'
import {state,step} from '../qa/cache/v0/src/sim'
const keys=JSON.parse(fs.readFileSync('qa/inner.json','utf8')).keys
const g=state(),start=43.75
const shots:number[][]=[],states:number[][]=[]
const camera=new T.PerspectiveCamera(63,16/9,.06,1700)
for(let i=0;i<120;i++){
 const n=Math.round(start*60)+i
 while(g.n<n)step(g,keys[g.n])
 const t=g.n/60
 const roll=-g.spin*.17+.014*Math.sin(t)
 const root=new T.Euler(.012*Math.sin(t*1.4),-g.a,roll,'YXZ')
 const eye=new T.Vector3(0,6.14,-3.86).applyEuler(root)
 eye.add(new T.Vector3(g.x,.17*Math.sin(1.8*t)+g.boost*.82,-g.s))
 camera.rotation.set(-.175,-g.a,roll,'YXZ')
 shots.push([...eye.toArray(),...camera.quaternion.toArray(),63])
 states.push([g.n,g.x,g.s,g.a,g.v,g.r])
}
fs.mkdirSync('qa/r2/lock',{recursive:true})
fs.writeFileSync('qa/r2/lock/kosk.json',JSON.stringify({id:'kosk',start,shots,states}))
