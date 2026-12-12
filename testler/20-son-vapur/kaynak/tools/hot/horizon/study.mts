// TSX_DISABLE_CACHE=1 node --import tsx tools/hot/horizon/study.mts
// CPU-only. No WebGL renderer, canvas or browser. Exercises the same aperture
// selector, same replay, same camera and actual instanced bounds as the game.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { state, step, time } from '../../../src/sim'
import { gameCamera } from '../../../src/camera'
import { clouds } from '../../../src/cloud'
import { lowerBuildingsInView, footprint, type Openings } from './footprint'

const scene = new T.Scene()
const sea = clouds(scene,{uniforms:{}} as Parameters<typeof clouds>[1])
const patches = scene.children.filter((o):o is T.InstancedMesh=>o instanceof T.InstancedMesh)
assert.equal(patches.length,2)
const bounds = new T.Box3()
for(const batch of patches) {
  batch.computeBoundingBox()
  bounds.union(batch.boundingBox!)
}
const {left,right,back,front,top}=footprint
assert(bounds.min.x>=left&&bounds.max.x<=right&&bounds.min.z>=back&&bounds.max.z<=front&&bounds.max.y<=top)
const tris = patches.reduce((n,batch)=>n+batch.count*batch.geometry.index!.count/3,0)
console.log('actual bounds',bounds,'triangles',tris)
const surface = scene.children.find(o=>o.renderOrder===3.25) as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
const land = scene.children.find(o=>o.renderOrder===9)!
const frustum = new T.Frustum()
const pv = new T.Matrix4()
const holes = surface.material.uniforms as unknown as Openings
const vessel={root:new T.Group(),eye:new T.Vector3(0,6.14,-3.86)}
const eye=new T.PerspectiveCamera(52,16/9,.06,8600)
const camera=gameCamera(eye,vessel,new URLSearchParams())
const measured = JSON.parse(readFileSync('qa/hot/paired/full.json','utf8')).out
const round=(x:number)=>Math.round(x*100)/100
for(const route of ['inner','outer']){
  const src=JSON.parse(readFileSync('qa/r4/lab-g/tide-'+route+'-8.json','utf8'))
  const g=state()
  assert.equal(src.view.length,0)
  const modes=['play','cabin']
  const groups = modes.map(()=>({skip:0,open:0,start:0,ranges:[] as number[][]}))
  for(const key of src.keys){
    step(g,key)
    const t=time(g)
    vessel.root.position.set(g.x,.17*Math.sin(1.8*t)+g.boost*.82,-g.s)
    vessel.root.rotation.set(.012*Math.sin(t*1.4),-g.a,-g.spin*.17+.014*Math.sin(t),'YXZ')
    sea(g,1080)
    const active=land.visible
    for(const [index,mode] of modes.entries()){
      const pose=camera(g,0,0,mode)
      eye.updateMatrixWorld()
      const skip=active&&!lowerBuildingsInView(eye,holes,g.mother>=0||g.child>=0)
      const q=groups[index]
      if(active)q.open++
      if(skip) {
        q.skip++
        frustum.setFromProjectionMatrix(pv.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
        assert(patches.every(mesh=>frustum.intersectsObject(mesh)),'existing Three bounds already culled a batch')
      }
      if(skip&&!q.start)q.start=g.n
      if(!skip&&q.start){ q.ranges.push([q.start,g.n-1]);q.start=0 }
      if(route==='inner'&&[3100,4900,14560].includes(g.n)){
        const entry=measured.find((v:{view:{n:number,mode:string}})=>v.view.n===g.n&&v.view.mode===mode)
        if(entry){
          assert(pose.every((v,i)=>Math.abs(v-entry.pose[i])<.0001))
          console.log('matched camera',entry.view.id,'n',g.n,'skip',skip)
        }
      }
      if(g.child>=0||g.mother>=0)assert(!skip)
    }
  }
  for (const [index,q] of groups.entries()) {
    console.log(route,modes[index], 'skip',q.skip,'of',g.n,'open',q.open,
      'share',round(100*q.skip/g.n),'mean triangles removed',Math.round(q.skip/g.n*tris))
    console.log('skip intervals n inclusive',q.ranges)
  }
}

// Cross-check an archived, clearly visible district during the opening
// fly-over. No interpolation or graphics context needed for saved poses.
const poses:number[][] = JSON.parse(readFileSync('qa/r6/A/picture.json','utf8')).shots
const intro=state()
let first=-1
for(let i=0;i<720;i++) {
  const row=poses[i]
  eye.position.fromArray(row)
  eye.quaternion.fromArray(row,3)
  eye.fov=row[7]
  eye.near=row[8]??.06
  eye.updateProjectionMatrix()
  eye.updateMatrixWorld()
  intro.n=i-750
  if(i>=125)intro.horn=-625/60
  sea(intro,1080)
  const show=land.visible&&lowerBuildingsInView(eye,holes,false)
  if(show&&first===-1)first=i
  if(i===673)assert(show,'retained the opening fly-over and city reveal')
  if(i===95)assert(!show,'tea closeup cannot see the district')
}
console.log('Opening A first kept main view',first,'of 720. Frame 673 retained.')
