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
 for(const row of rows){
  const {summary:u,pose,name,projected,enabled,phase}=row
  if(hypot(u.s-g.s,u.x-g.x,u.a-g.a)>1e-7)throw Error('state drift '+name)
  origin.fromArray(pose)
  const pb=optics.find(p=>p.name===name)
  const lights=[]
  for(const q of projected.filter(l=>l.v[1]<3.2)){
   const p=pb.lights.find(o=>abs(o.d-(-q.v[2]-g.s))<.06)
   if(!p)continue
   const yn=q.h>.1?.265:0
   const hit=[]
   for(const dy of [0,-yn,yn]){
    tar.fromArray(q.v);tar.y+=dy
    dirV.subVectors(tar,origin).normalize()
    ray.set(origin,dirV)
    ray.near=.12;ray.far=origin.distanceTo(tar)-.23
    const result=ray.intersectObjects(objects,false)
    hit.push(result[0]?.object?.name??'-')
   }
   const obstructed=hit[0]!=='-'
   lights.push({...p,hitRays:hit,obstructed,usable:!obstructed&&p.strong})
  }
  const chain=[]
  let now=[]
  for(const l of lights){
   if(l.usable)now.push(l)
   else {if(now.length)chain.push(now);now=[]}
  }
  if(now.length)chain.push(now)
  const track=chain.filter(q=>q.length>=2).sort((a,b)=>b.length-a.length)[0]??[]
  const stop=track.at(-1)?.d||0
  results.push({name,n:g.n,s:pb.s,enabled,phase,read:pb.read,correct:pb.correct,lights,streak:track.length,stop})
  console.log(name,'stop',stop,'m.','first',track[0]?.d,'centres',track.length,'blocked',lights.filter(q=>q.h>=2&&q.obstructed).map(q=>[q.d,q.hitRays[0],q.hit]))
 }
 if(g.n>10382)break
}
fs.writeFileSync(dir+'occlusion.json',JSON.stringify(results,null,2))
