// CPU-only coverage tests. No canvas, browser, GPU context or file output.
import * as T from 'three'
import assert from 'node:assert/strict'
import {random,smooth} from '../../../src/route'
import {lowerBuildingsInView,installLowerGate,footprint} from './footprint'

const a=new T.Vector4(0,-9999,1/3,1/3), b=a.clone(), bias=new T.Vector2(17.5,17.5)
const openings={rift:{value:a},rift2:{value:b},coverBias:{value:bias}}
const camera=new T.PerspectiveCamera(50,16/9,.12,8600)
camera.position.set(0,10,0)
camera.lookAt(0,0,-40)
camera.updateMatrixWorld()
const visible=()=>lowerBuildingsInView(camera,openings,false)
assert.equal(visible(),false,'both openings outside range')
a.set(0,30,1/8,1/6)
assert.equal(visible(),false,'short opening behind camera')
b.set(0,-25,1/16,1/8)
assert(visible(),'second opening inside the frustum')
b.copy(a)
assert(lowerBuildingsInView(camera,openings,true),'whale tear')
camera.position.y=1.2
camera.updateMatrixWorld()
assert(visible(),'low porthole camera')
camera.position.y=10
camera.updateMatrixWorld()
assert(lowerBuildingsInView(new T.OrthographicCamera(),openings,false),'non-projective camera')

// Simulate two camera callbacks at the same world time. The second must
// restore visibility even if the first camera culled the same buildings.
const scene=new T.Scene()
const houses=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1)
const roofs=new T.InstancedMesh(new T.ConeGeometry(),new T.MeshBasicMaterial(),1)
let count=0
scene.onBeforeRender=()=>{count++}
const choose=installLowerGate(scene,houses,roofs)
const before=()=>Reflect.apply(scene.onBeforeRender,scene,[undefined,scene,camera,null])
choose(true,false,openings)
before()
assert(!houses.visible&&!roofs.visible)
camera.lookAt(0,0,30)
camera.updateMatrixWorld()
before()
assert(houses.visible&&roofs.visible)
choose(false,true,openings)
before()
assert(!houses.visible&&!roofs.visible)
assert.equal(count,3,'existing callbacks preserved')

// Construct rays known to pass through the outermost admitted aperture
// boundary, not just the interior. Compare both opening slots, randomized
// camera pitch, roll, lens and aspect, including portrait and ultrawide.
const r=random(63179)
const q=(lo:number,hi:number)=>lo+r()*(hi-lo)
const target=new T.Vector3(),projected=new T.Vector3(),cut=new T.Vector3()
const f=footprint
let hits=0
for(let i=0;i<80000;i++) {
  target.set(q(f.left,f.right),q(-2141,-2000),q(f.back,f.front))
  camera.position.set(q(-500,500),q(5.05,59.9),q(-2380,200))
  camera.fov=q(24,105)
  camera.aspect=q(.48,3.8)
  camera.near=q(.014,.2)
  camera.updateProjectionMatrix()
  camera.lookAt(target)
  camera.rotateZ(q(-Math.PI,Math.PI))
  camera.rotateX(q(-.18,.18))
  camera.rotateY(q(-.18,.18))
  camera.updateMatrixWorld()
  projected.copy(target).project(camera)
  if(Math.max(Math.abs(projected.x),Math.abs(projected.y),Math.abs(projected.z))>=1)continue
  const height=q(-7.704,3.557)
  cut.copy(camera.position).lerp(target,(camera.position.y-height)/(camera.position.y-target.y))
  const rx=q(1.001,55),rz=q(1.3,3.6)*rx
  const cover=17.5*(1-smooth(1,6.6,rx))
  const factor=1+(18.055-cover)/rx
  const phase=r()*Math.PI*2
  const edge=i%4<2 ? factor : factor*r()
  a.set(0,-9999,1/3,1/3)
  b.copy(a)
  bias.set(17.5,17.5)
  bias.setComponent(i%2,cover)
  const hole=i%2===0?a:b
  hole.set(cut.x+Math.cos(phase)*edge*rx,cut.z+Math.sin(phase)*edge*rz,1/rz,1/rx)
  assert(visible(),'visible ray rejected at seed step '+i)
  hits++
}
assert(hits>74000)
console.log('Known-visible CPU rays preserved',hits,'of 80000 attempts. Others outside projection.')
