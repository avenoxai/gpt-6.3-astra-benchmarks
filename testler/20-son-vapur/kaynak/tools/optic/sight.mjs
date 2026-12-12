import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createFerry} from '../../src/ferry.ts'
import {wind} from '../../src/route.ts'
import {harbour,stretch} from './tension.mjs'
import {states} from './states.mjs'
import {actor} from './frame.mjs'
const read=id=>JSON.parse(fs.readFileSync('qa/optic/'+id+'.json'))
const {scenery,socks}=harbour(true),ferry=createFerry()
const V=T.Vector3
const ray=new T.Raycaster(),eye=new V(),target=new V(),q=new T.Quaternion()
const before=[],after=[]
const summary={}
for(const id of ['ibre','balik']){
 const data=read(id),metrics=read(id+'-metrics').metrics
 const hits=[],labels={},angles=[]
 let maxStep=0,maxTurn=0,rays=0
 const last=new V(),lastQ=new T.Quaternion()
 for(let i=0;i<data.frames;i++){
  const n=i+data.first,g=states[n],pose=data.shots[i],a=actor(g)
  eye.fromArray(pose);q.fromArray(pose,3)
  if(i){
   maxStep=Math.max(maxStep,last.distanceTo(eye))
   maxTurn=Math.max(maxTurn,lastQ.angleTo(q)*180/Math.PI)
  }
  last.copy(eye);lastQ.copy(q)
  function trace(label,p,limit=.001){
   const rd=target.subVectors(p,eye)
   ray.near=pose[8];ray.far=rd.length()-limit
   ray.set(eye,rd.normalize());rays++
   const blockers=ray.intersectObject(id==='ibre'?ferry.root:scenery,true).filter(r=>r.object.material.opacity>.49)
   if(blockers.length){
    const h=blockers[0]
    hits.push({n,label,near:h.distance,object:h.object.name,mat:h.object.material.name})
   }
   labels[label]=(labels[label]||0)+1
  }
  if(id==='ibre'){
   const w=wind(g.x,g.s,g.n/60),c=Math.cos(g.a),s=Math.sin(g.a)
   ferry.root.position.copy(a.xyz);ferry.root.quaternion.copy(a.q)
   ferry.update(g.n/60,g.v,g.r,g.a,w.x*c+w.z*s,w.z*c-w.x*s,0)
   ferry.root.updateMatrixWorld(true)
   const arrow=ferry.root.getObjectByName('Sürat ibresi')
   assert(Math.abs(arrow.rotation.z-metrics[i].radians)<1e-10)
   angles.push(arrow.rotation.z)
   for(const offset of [.034,.091,.159]){
    const p=arrow.localToWorld(new V(0,offset,-.01))
    trace('pointer'+offset,p,.0005)
   }
  }else{
   const silk=stretch(socks[15],g)
   trace('eye',silk.cloth(.125,.75),.01)
   trace('scales',silk.mid,.01)
   trace('upper',silk.cloth(1,0),.01)
   trace('lower',silk.cloth(1,.5),.01)
   for(const [x,y,z,tag] of [[0,2,-11.8,'bow'],[0,5.7,-5.8,'cabin'],[0,9.54,0,'stack']]){
    trace(tag,a.place(x,y,z),.05)
   }
  }
 }
 const stats={rays,labels,maxStep,maxTurn,hits:hits.length}
 if(angles.length)stats.actualAngle=[angles[0],angles.at(-1)]
 console.log(id,stats,hits.slice(0,2))
 summary[id]={...stats,blockers:hits}
}
fs.writeFileSync('qa/optic/rays.json',JSON.stringify(summary,null,2))
