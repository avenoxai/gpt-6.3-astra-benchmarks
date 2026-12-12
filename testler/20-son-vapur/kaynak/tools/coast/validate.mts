import * as T from 'three'
import {state,step} from '../../qa/coast/lift/app/src/sim.ts'
import {lanterns as adaptive} from '../../qa/coast/lift/app/src/lanterns.ts'
import {lanterns as candidate} from '../../qa/coast/lift/app/src/choice.ts'
import fs from 'node:fs'
const {keys}=JSON.parse(fs.readFileSync('qa/r4/lab-g/tide-inner-8.json','utf8'))
const a=new T.Scene(),b=new T.Scene()
a.fog=new T.FogExp2(0,0);b.fog=new T.FogExp2(0,0)
const source=adaptive(a),selected=candidate(b)
;(globalThis as any).__lift=2
let matrices=0,poses=0,maxDelta=0
for(const cam of [true,false]){
 const g=state()
 g.cam=cam
 for(const key of keys){
  step(g,key&~64)
  source(g);selected(g);poses++
  for(let i=0;i<a.children.length;i++){
   const x=a.children[i] as T.InstancedMesh,y=b.children[i] as T.InstancedMesh
   if(x.count!==y.count)throw Error('count')
   for(let j=0;j<x.count*16;j++)maxDelta=Math.max(maxDelta,Math.abs(x.instanceMatrix.array[j]-y.instanceMatrix.array[j]))
   matrices+=x.count
  }
 }
}
if(maxDelta>1e-6)throw Error('error '+maxDelta)
console.log({poses,matrices,maxDelta})
fs.writeFileSync('qa/coast/lift/validated.json',JSON.stringify({poses,matrices,maxDelta},null,2))
