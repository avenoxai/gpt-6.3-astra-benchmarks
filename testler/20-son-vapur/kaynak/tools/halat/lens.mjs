import {face,grid} from '../grid.mjs'
import {url,source,query} from '../optic/states.mjs'
import {state,step} from '../../src/sim.ts'
import {createMooring} from '../../src/mooring.ts'
import {smooth} from '../../src/route.ts'
import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const first=11138,frames=180,last=first+frames-1
const tape=fs.readFileSync(source),sha256=createHash('sha256').update(tape).digest('hex')
const {keys}=JSON.parse(tape)
const near=.045
function dolly(n,track){
 const u=(n-first)/(frames-1),k=u*u*(3-2*u),push=k*.55+u*.45
 const lift=smooth(11162,11234,n),ease=smooth(11239,11302,n)
 const rush=smooth(11233,11322,n)
 const tilt=smooth(11181,11230,n)
 const poses=[
  [3.55-.34*push,2.24+.91*lift-.17*ease,-1655.51-1.31*push-1.36*rush,2.24+1.027*k,1.979+1.312*tilt-.66*ease,-1661.36-.55*push,40.9],
  [3.96-.22*push,2.45+.63*lift-.37*ease,-1655.78-1.08*push-1.43*rush,2.33+.938*k,1.924+1.393*tilt-.80*ease,-1661.37-.49*push,41.2]
 ]
 const lens=poses[track]
 return [...face(lens.slice(0,3),lens.slice(3,6),lens[6]),near]
}
const scene=new T.Scene(),boat=new T.Group(),cam=new T.PerspectiveCamera(44,16/9,near,1200)
scene.add(boat)
const mooring=createMooring(scene,boat)
const mesh=scene.getObjectByName('Palamar • 1662')
const opts=[0,1]
const stats=opts.map(()=>[]),paths=opts.map(()=>[])
const g=state('tide')
const point=new T.Vector3()
for(let i=0;i<last;i++){
 step(g,keys[i])
 if(g.n<first)continue
 const t=g.n/60
 boat.rotation.set(.012*Math.sin(t*1.4),-g.a,-g.spin*.17+.014*Math.sin(t),'YXZ')
 boat.position.set(g.x,.17*Math.sin(1.8*t)+g.boost*.82,-g.s)
 const squeeze=mooring.update(g)
 mesh.updateWorldMatrix(true,false)
 for(const option of opts){
  const pose=dolly(g.n,option)
  paths[option].push(pose)
  cam.position.fromArray(pose);cam.quaternion.fromArray(pose,3)
  cam.fov=pose[7];cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const m=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(mesh.matrixWorld)
  let minX=1,maxX=-1,minY=1,maxY=-1
  if(mesh.visible){
   const a=mesh.geometry.attributes.position
   for(let j=0;j<a.count;j++){
    point.fromBufferAttribute(a,j).applyMatrix4(m)
    minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x)
    minY=Math.min(minY,point.y);maxY=Math.max(maxY,point.y)
   }
  }
  stats[option].push({n:g.n,visible:mesh.visible,minX,minY,maxX,maxY,squeeze})
 }
}
for(const o of opts){
 const v=stats[o].filter(s=>s.visible)
 for(const key of ['minX','maxX','minY','maxY']){
  const p=v.sort((a,b)=>(a[key]-b[key])*(key.startsWith('max')?-1:1))[0]
  console.log(o,key,p[key],p.n)
 }
}
if(process.argv[2]!==undefined){
 const o=+process.argv[2]
 const shots=paths[o]
 assert.equal(shots.length,frames)
 for(const shot of shots)assert(shot.every(Number.isFinite)&&shot.length===9)
 const pack={id:'halat',first,start:first/60,duration:frames/60,frames,fps:60,source,query,sha256,mode:'play',shots}
 fs.writeFileSync('qa/halat/lock.json',JSON.stringify(pack))
 fs.writeFileSync('qa/halat/measure.json',JSON.stringify(stats[o]))
}
if(!process.env.NO_GRID){
 const views=[]
 for(const frame of [11138,11180,11209,11224,11230,11238,11248,11259,11276,11317])
  for(const o of opts)views.push({frame,pose:paths[o][frame-first]})
 await grid({root:'qa/halat/'+(process.env.ROUND||'dolly'),views,source,url,queries:[query+'&capture'],cols:2,width:576,thumb:394})
}
