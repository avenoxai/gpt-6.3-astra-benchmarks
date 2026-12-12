import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as T from 'three'
import {state,time,step} from '../../src/sim.ts'
import {wind} from '../../src/route.ts'
import {createFerry} from '../../src/ferry.ts'
const root='qa/kavsak/',read=(k:string)=>JSON.parse(fs.readFileSync(root+k+'.json','utf8'))
const {start,shots}=read('lock'),report=read('preview')
assert.equal(start,2143)
assert.equal(shots.length,180)
assert.deepEqual(shots,report.shots)
assert.equal(report.start*60,start)
const tape=fs.readFileSync(report.source)
const {keys}=JSON.parse(tape.toString())
const f=createFerry(),g=state()
const camera=new T.PerspectiveCamera(45,16/9,.06,8600)
let prev=null
const frameData=[]
const {min,max,sin,cos,PI}=Math
for(const k of keys){
 step(g,k)
 if(g.n<start)continue
 if(g.n>=start+180)break
 const i=g.n-start
 const p=shots[i]
 assert.ok(p.every(Number.isFinite))
 camera.position.fromArray(p)
 camera.quaternion.fromArray(p,3)
 camera.fov=p[7];camera.near=p[8]
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld(true)
 const t=time(g)
 f.root.position.set(g.x,.17*sin(1.8*t)+g.boost*.82,-g.s)
 f.root.rotation.set(.012*sin(t*1.4),-g.a,-g.spin*.17+.014*sin(t),'YXZ')
 const w=wind(g.x,g.s,t)
 f.update(t,g.v,g.r,g.a,w.x*cos(g.a)+w.z*sin(g.a),w.z*cos(g.a)-w.x*sin(g.a),0)
 f.root.updateMatrixWorld(true)
 let l=1,r=0,b=0,u=1
 const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const m=vp.clone(),v=new T.Vector3()
 f.root.traverseVisible(o=>{
  if(!(o instanceof T.Mesh)||o.material.transparent)return
  m.multiplyMatrices(vp,o.matrixWorld)
  const attr=o.geometry.attributes.position
  for(let j=0;j<attr.count;j++){
   v.fromBufferAttribute(attr,j).applyMatrix4(m)
   const x=v.x*.5+.5,y=.5-v.y*.5
   l=min(l,x);r=max(r,x);b=max(b,y);u=min(u,y)
  }
 })
 const mid=(l+r)/2,vertical=(u+b)/2
 const delta=prev?prev.eye.distanceTo(camera.position):null
 const turn=prev?camera.quaternion.angleTo(prev.rot)*180/PI:null
 prev={eye:camera.position.clone(),rot:camera.quaternion.clone()}
 frameData.push({i,n:g.n,s:g.s,x:g.x,hornAge:t-g.horn,left:l,right:r,bottom:b,top:u,mid,vertical,delta,turn})
}
const hashes=execFileSync('ffmpeg',['-loglevel','error','-i',root+'preview.mp4','-f','framemd5','-']).toString()
 .split('\n').filter(q=>q.startsWith('0,')).map(q=>q.split(',').at(-1).trim())
assert.equal(hashes.length,180)
assert.equal(new Set(hashes).size,180)
const bounds={
 left:min(...frameData.map(q=>q.left)),right:max(...frameData.map(q=>q.right)),
 top:min(...frameData.map(q=>q.top)),bottom:max(...frameData.map(q=>q.bottom))
}
assert.ok(bounds.left>0&&bounds.right<1&&bounds.top>0&&bounds.bottom<1)
const metrics={start,end:start+179,source:report.source,sourceSHA256:createHash('sha256').update(tape).digest('hex'),
 lockSHA256:createHash('sha256').update(fs.readFileSync(root+'lock.json')).digest('hex'),
 verifiedPoses:frameData.length,uniqueDecodedFrames:new Set(hashes).size,bounds,
 maxStep:max(...frameData.map(q=>q.delta||0)),maxTurnDegrees:max(...frameData.map(q=>q.turn||0)),first:frameData[0],last:frameData.at(-1)}
console.log(metrics)
fs.writeFileSync(root+'check.json',JSON.stringify(metrics,null,2)+'\n')
