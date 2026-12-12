// Run with node --import tsx src/ship/verify.mjs from the project root.
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {createFerry} from '../ferry.ts'

const ship=createFerry()
const {root,eye,stacks,porthole,update}=ship
assert.deepEqual(eye.toArray(),[0,6.14,-3.86])
assert.deepEqual(porthole.toArray(),[3.11,1.28,-1.32])
assert.equal(stacks.length,2)
const meshes=[]
let triangles=0
root.traverse(o=>{
  if(!o.isMesh)return
  meshes.push(o)
  const g=o.geometry
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),o.name)
  if(g.index)assert.ok(g.index.array.every(index=>index<g.attributes.position.count),o.name)
  triangles+=(g.index?.count??g.attributes.position.count)/3
})
root.updateMatrixWorld(true)
const clear=(origin,direction,far)=>{
  const ray=new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction).normalize(),.001,far)
  assert.deepEqual(ray.intersectObjects(meshes,false).map(hit=>hit.object.name),[])
}
// Shelf and both possible escape vectors past the open left glazing.
for(const x of [-1.46,-1.36,-1.26])for(const z of [-5.44,-5.365,-5.29])clear([x,5.543,z],[0,1,0],.19)
for(const y of [5.665,5.928,6.23]){
  clear([-1.36,y,-5.365],[0,0,-1],1.28)
  clear([-1.36,y,-5.365],[-1,0,0],1.25)
}
clear(eye.toArray(),[0,0,-1],8)
const wheel=root.getObjectByName('Dümen'),compass=root.getObjectByName('Manyetik pusula')
const dial=root.getObjectByName('Sürat ibresi')
const flag=root.getObjectByName('Kıç sancağı')
const moving=meshes.filter(o=>o.geometry.attributes.position.usage===T.DynamicDrawUsage)
assert.ok(moving.length>=2)
const snapshot=()=>moving.map(o=>o.geometry.attributes.position.array.slice())
update(3.52,1852*16/3600,.5,Math.PI/2,1,-6,.6)
assert.equal(wheel.rotation.z,-1.305)
assert.equal(compass.rotation.z,Math.PI/2)
assert.ok(Math.abs(dial.rotation.z)<1e-6)
const expected=snapshot()
for(let n=0;n<1200;n++){
  update(n/60,6+9.1*Math.sin(n*.023),Math.sin(n*.033),n*.04,4*Math.sin(n*.02),-6,Math.max(0,Math.sin(n*.011)))
  root.updateMatrixWorld(true)
  for(const mesh of meshes)assert.ok(mesh.matrixWorld.elements.every(Number.isFinite))
  const a=flag.geometry.attributes.position
  for(let i=0;i<a.count;i+=37){
    const d=Math.hypot(a.getX(i+1)-a.getX(i),a.getY(i+1)-a.getY(i),a.getZ(i+1)-a.getZ(i))
    assert.ok(Math.abs(d-1.92/36)<1e-4)
  }
}
update(3.52,1852*16/3600,.5,Math.PI/2,1,-6,.6)
assert.deepEqual(snapshot(),expected)
console.log('OK',JSON.stringify({meshes:meshes.length,triangles,steps:1200,replay:true,teaShelf:true}))
