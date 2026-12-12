import fs from 'node:fs'
import * as T from 'three'
import {center,rocks,wind} from '../../src/route.ts'
import {state,step,time} from '../../src/sim.ts'
import {createFerry} from '../../src/ferry.ts'
import {formation} from '../../src/air/rocks/formation.ts'
const {abs,max,min,hypot,cos,sin}=Math
const dir='qa/coast/',read=(name:string)=>JSON.parse(fs.readFileSync(dir+name+'.json','utf8'))
const {source,out}=read('samples'),optics=read('optics')
const {keys}=JSON.parse(fs.readFileSync(source,'utf8'))
const blocks=[]
for(const [i,[s,dx,rad]] of rocks.entries()){
 const {stone,chips}=formation(i,rad,Math.sign(dx))
 const add=(geo,a)=>{
  if(!geo)return
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}))
  m.position.set(center(s)+dx,0,-s);m.name='Kaya '+(i+1);m.userData={a,i}
  blocks.push(m)
 }
 add(stone,false); add(chips,true)
}
const ferry=createFerry(),hull=[]
ferry.root.traverse(o=>{if(o instanceof T.Mesh&&!o.material.transparent)hull.push(o)})
const objects=blocks.concat(hull)
const ray=new T.Raycaster(),V=T.Vector3
const origin=new V(),dirV=new V(),tar=new V()
const g=state(),results=[]
const set=new Set(out.map(r=>r.summary.n))
for(const key of keys){
 step(g,key)
 if(!set.has(g.n))continue
 const t=time(g)
 const {root}=ferry,w=wind(g.x,g.s,t)
 root.position.set(g.x,.17*sin(1.8*t)+g.boost*.82,-g.s)
 root.rotation.set(.012*sin(t*1.4),-g.a,-g.spin*.17+.014*sin(t),'YXZ')
 ferry.update(t,g.v,g.r,g.a,w.x*cos(g.a)+w.z*sin(g.a),w.z*cos(g.a)-w.x*sin(g.a),0)
 root.updateMatrixWorld(true)
 for(const m of blocks){
  if(m.userData.a)m.position.y=.053*sin(t*1.72+m.userData.i)
  m.updateMatrixWorld(true)
 }
 const rows=out.filter(r=>r.summary.n===g.n)

 for(const row of rows.filter(q=>q.enabled&&!q.phase)){
  const {summary:u,pose,name,projected}=row
  const pb=optics.find(p=>p.name===name)
  origin.fromArray(pose)
  const C=new T.PerspectiveCamera(pose[7],16/9,.12,8600)
  C.position.copy(origin);C.quaternion.fromArray(pose,3);C.updateMatrixWorld()
  const tests=[]
  for(const lift of [0,1.4,2.4,3.6,4.8]){
   const lights=[]
   for(const q of projected.filter(l=>l.v[1]<3.2)){
    const p=pb.lights.find(o=>abs(o.d-(-q.v[2]-g.s))<.06)
    if(!p||q.h<3||p.d<18||p.d>103)continue
    const place=new V().fromArray(q.v);place.y+=lift
    const aim=place.clone().project(C)
    const x=(.5+.5*aim.x)*832,y=(.5-.5*aim.y)*468
    const radius=6
    let score=0
    for(let j=0;j<9;j++){
     const angle=j*Math.PI/4
     const ndc=new T.Vector2(aim.x+(j?cos(angle)*radius/416:0),aim.y+(j?sin(angle)*radius/234:0))
     ray.setFromCamera(ndc,C)
     ray.far=origin.distanceTo(place)-.27
     const result=ray.intersectObjects(objects,false)
     if(result.length)score+=j?1:9
    }
    lights.push({m:p.d,clear:score===0,score,pos:[Math.round(x),Math.round(y)]})
   }
   tests.push({lift,lights})
  }
  console.log(name,tests.map(o=>o.lights.map(q=>q.score===0?'•':q.score>=9?'X':q.score).join('')).join('    '))
  results.push({name,tests})
 }
 if(g.n>10382)break
}
fs.writeFileSync(dir+'clearance.json',JSON.stringify(results,null,2))
