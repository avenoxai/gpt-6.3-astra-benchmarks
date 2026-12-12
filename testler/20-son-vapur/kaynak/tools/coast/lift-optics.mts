import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import * as T from 'three'
import {center,rocks,wind} from '../../qa/coast/lift/app/src/route.ts'
import {state,step,time} from '../../qa/coast/lift/app/src/sim.ts'
import {createFerry} from '../../qa/coast/lift/app/src/ferry.ts'
import {formation} from '../../qa/coast/lift/app/src/air/rocks/formation.ts'
const {abs,max,min,hypot,cos,sin,round,floor,ceil,PI}=Math
const round2=(n:number)=>round(n*100)/100
const dir='qa/coast/lift/',read=(name:string)=>JSON.parse(fs.readFileSync(dir+name+'.json','utf8'))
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
const origin=new V()
for(const setName of ['static','motion']){
 const {width,height,out,source,errors}=read(setName)
 if(errors.length)throw Error(errors)
 const ratio=width/832
 const {keys}=JSON.parse(fs.readFileSync(source,'utf8'))
 const g=state()
 const results=[],times=new Set(out.map(r=>r.summary.n))
 for(const key of keys){
  step(g,key)
  if(!times.has(g.n))continue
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
   if(process.argv.includes('--refine')&&row.mode!==2){
    results.push(read('draft/'+setName+'-metrics').find(r=>r.id===row.id&&r.mode===row.mode))
    continue
   }
   const {summary:u,pose,name,projected,id,inside,mode}=row
   const base=rows.find(r=>r.id===id&&r.mode===0)
   if(hypot(u.s-g.s,u.x-g.x,u.a-g.a)>1e-7||JSON.stringify(base.pose)!==JSON.stringify(pose))throw Error('state drift '+name)
   const frame=execFileSync('magick',[dir+name+'.png','-depth','8','RGB:-'],{maxBuffer:4*1024**2})
   if(frame.length!==width*height*3)throw Error('image size '+name)
   const pixel=(x,y)=>{
    const i=3*(y*width+x),R=frame[i],G=frame[i+1],B=frame[i+2]
    return {Y:round(.2126*R+.7152*G+.0722*B),warm:R-B}
   }
   origin.fromArray(pose)
   const C=new T.PerspectiveCamera(pose[7],16/9,pose[8],8600)
   C.position.copy(origin);C.quaternion.fromArray(pose,3);C.updateMatrixWorld()
   const lights=[]
   for(const q of projected){
    const [px,py]=q.px
    const [bx,by]=base.projected.find(l=>l.v[2]===q.v[2]).px
    if(px<0||px>width||py<0||py>height||q.h<1.3*ratio)continue
    const place=new V().fromArray(q.v),aim=place.clone().project(C)
    let edges=0,hit='-'
    for(let j=0;j<9;j++){
     const a=j*PI/4
     const ndc=new T.Vector2(aim.x+(j?cos(a)*6/416:0),aim.y+(j?sin(a)*6/234:0))
     ray.setFromCamera(ndc,C)
     ray.near=pose[8]
     ray.far=origin.distanceTo(place)-.27
     const result=ray.intersectObjects(objects,false)
     if(result.length){if(j===0){hit=result[0].object.name||'Vapur'}else edges++}
    }
    const near=[],far=[]
    const radius=max(1.25,q.h*.42),a=max(4*ratio,q.h*1.05),b=max(6.5*ratio,q.h*1.66)
    for(let y=max(0,floor(py)-ceil(b));y<=min(height-1,ceil(py)+ceil(b));y++)for(let x=max(0,floor(px)-ceil(b));x<=min(width-1,ceil(px)+ceil(b));x++){
     const d=hypot(x+.5-px,y+.5-py)
     if(d<=radius)near.push(pixel(x,y))
     if(d>=a&&d<b)far.push(pixel(x,y))
    }
    const median=far.sort((a,b)=>a.Y-b.Y)[far.length>>1].Y
    const meanY=round(near.reduce((s,p)=>s+p.Y,0)/near.length)
    const lit=near.filter(p=>p.Y>median+42&&p.warm>=12).length
    const strong=q.h>=2.2*ratio&&lit>=round(3*ratio**2)&&meanY>=median+35
    const visible=strong&&hit==='-'
    const clear=visible&&edges===0
    const d=round2(-q.v[2]-g.s),station=-q.v[2]
    const hDelta=q.v[1]-base.projected.find(l=>l.v[2]===q.v[2]).v[1]
    lights.push({station,d,px:round2(px),py:round2(py),dx:round2(px-bx),dy:round2(by-py),h:round2(q.h),alt:round2(q.v[1]),rise:round2(hDelta),angle:round2(q.depression),lit,contrast:meanY-median,strong,hit,visible,edges,clear})
   }
   const usable=lights.filter(l=>l.visible),clean=lights.filter(l=>l.clear)
   const first=usable.filter(l=>l.d<66)
   const minAngle=first.length?min(...first.map(l=>l.angle)):null
   const dy=first.length>=2?round2(first[0].py-first.at(-1).py):null
   const gap=first.length>=2?round2(min(...first.slice(1).map((q,i)=>hypot(q.px-first[i].px,q.py-first[i].py)))):null
   const reversals=usable.filter((q,i)=>i&&q.angle>usable[i-1].angle+.25).length
   let streak=0,best=0
   for(const l of lights){streak=l.clear?streak+1:0;best=max(best,streak)}
   const result={id,mode,inside,age:round2(t-g.horn),visible:usable.length,clear:clean.length,streak:best,near:first.length,minAngle,dy,gap,reversals,lights}
   results.push(result)
   console.log(name, result.age, lights.map(l=>l.clear?'•':l.visible?l.edges:l.hit==='-'?'_':'x').join(''), result.minAngle,result.dy,result.gap,result.reversals)
  }
 }
 fs.writeFileSync(dir+setName+'-metrics.json',JSON.stringify(results,null,2))
}
