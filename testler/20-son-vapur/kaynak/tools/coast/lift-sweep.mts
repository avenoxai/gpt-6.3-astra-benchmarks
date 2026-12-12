import * as T from 'three'
import fs from 'node:fs'
import {lanterns} from '../../qa/coast/lift/app/src/lanterns.ts'
import {gameCamera} from '../../qa/coast/lift/app/src/camera.ts'
import {state,step,time} from '../../qa/coast/lift/app/src/sim.ts'
import {createFerry} from '../../qa/coast/lift/app/src/ferry.ts'
const dir='qa/coast/lift/'
const {keys}=JSON.parse(fs.readFileSync('qa/r4/lab-g/tide-inner-8.json','utf8'))
const {hypot,sin,cos,min,max,PI,abs,atan2}=Math
const scene=new T.Scene()
scene.fog=new T.FogExp2(0,0)
const ferry=createFerry(),camera=new T.PerspectiveCamera(47.6,16/9,.038,8600)
const guide=lanterns(scene),pose=gameCamera(camera,ferry,new URLSearchParams())
const lamps=scene.children.find(o=>o instanceof T.InstancedMesh&&o.geometry.type==='SphereGeometry') as T.InstancedMesh
const M=new T.Matrix4(),g=state(),tint=new T.Color(),results=[]
const captures=JSON.parse(fs.readFileSync(dir+'static.json','utf8')).out
for(const mode of [0,1,2])for(const inside of [true,false]){
 Object.assign(g,state(),{cam:inside})
 ;(globalThis as any).__lift=mode
 const report={mode,inside,frames:0,screen:0,angularCrowd:0,framesReversed:0,pairFrames:0,matches:0,minAngle:90,highest:0,maxDp:0}
 let last=new Map()
 for(const key of keys){
  step(g,key & ~64)
  if(g.s<1120)continue
  if(g.s>1640)break
  report.frames++
  const t=time(g)
  ferry.root.position.set(g.x,.17*sin(1.8*t)+g.boost*.82,-g.s)
  ferry.root.rotation.set(.012*sin(t*1.4),-g.a,-g.spin*.17+.014*sin(t),'YXZ')
  ferry.root.updateMatrixWorld(false)
  guide(g)
  const p=pose(g,0,0,'play')
  camera.updateMatrixWorld(true)
  const match=captures.find(r=>r.summary.n===g.n&&r.mode===mode&&r.inside===inside)
  if(match){
   if(p.some((v,i)=>abs(match.pose[i]-v)>1e-7))throw Error(match.name)
   report.matches++
  }
  let prev=null,turned=false,pair=false
  const marker=new Map()
  for(let i=0;i<lamps.count;i++){
   lamps.getColorAt(i,tint)
   if(tint.g/tint.r<.2)continue
   lamps.getMatrixAt(i,M)
   const lamp=new T.Vector3().setFromMatrixPosition(M)
   const d=-lamp.z-g.s
   const horizon=hypot(lamp.x-camera.position.x,lamp.z-camera.position.z)
   const angle=atan2(camera.position.y-lamp.y,horizon)*180/PI
   const a=lamp.clone().project(camera)
   const head=new T.Vector3(0,.528,0).applyMatrix4(M).project(camera)
   const foot=new T.Vector3(0,-.528,0).applyMatrix4(M).project(camera)
   const h=hypot((head.x-foot.x)*416,(head.y-foot.y)*234)
   if(match){
    const reference=match.projected.find(q=>q.v[2]===lamp.z)
    if(!reference||abs(reference.h-h)>1e-6)throw Error(match.name+' lamp')
   }
   if(abs(a.x)>1||abs(a.y)>1||h<2.2||d>=66)continue
   report.minAngle=min(report.minAngle,angle)
   report.highest=max(report.highest,lamp.y)
   report.screen++
   if(angle<2)report.angularCrowd++
   const pixel=(1-a.y)*234
   if(last.has(lamp.z))report.maxDp=max(report.maxDp,abs(pixel-last.get(lamp.z)))
   marker.set(lamp.z,pixel)
   if(prev!==null){pair=true;if(angle>prev+.25)turned=true}
   prev=angle
  }
  last=marker
  if(turned)report.framesReversed++
  if(pair)report.pairFrames++
 }
 results.push(report)
}
console.table(results)
fs.writeFileSync(dir+'sweep.json',JSON.stringify(results,null,2))
