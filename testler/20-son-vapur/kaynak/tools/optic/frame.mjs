import * as T from 'three'
import {states,azimuth,knots} from './states.mjs'
import {harbour,stretch} from './tension.mjs'
import {tangent,wind,random,smooth} from '../../src/route.ts'
import fs from 'node:fs'
const {sin,cos,max,min,atan2,tan,abs,sqrt,hypot}=Math
const V=T.Vector3,rad=Math.PI/180,up=new V(0,1,0)
const cam=new T.PerspectiveCamera(41,16/9,.06,8600)
export function actor(g){
 const t=g.n/60
 const q=new T.Quaternion().setFromEuler(new T.Euler(.012*sin(t*1.4),-g.a,-g.spin*.17+.014*sin(t),'YXZ'))
 const xyz=new V(g.x,.17*sin(1.8*t)+g.boost*.82,-g.s)
 return {q,xyz,place:(x,y,z)=>new V(x,y,z).applyQuaternion(q).add(xyz)}
}
function project(points,m){
 const tmp=new V()
 let minX=1e3,minY=1e3,maxX=-1e3,maxY=-1e3
 for(const p of points){
  tmp.copy(p).applyMatrix4(m)
  if(tmp.z>=1||tmp.z<-1)return null
  minX=min(minX,tmp.x);minY=min(minY,tmp.y);maxX=max(maxX,tmp.x);maxY=max(maxY,tmp.y)
 }
 return {w:maxX-minX,h:maxY-minY,x:(maxX+minX)/2,y:(maxY+minY)/2,minX,maxX,minY,maxY}
}
export function sceneAt(flag,n,full=false){
 const g=states[n],a=actor(g),silk=stretch(flag,g)
 const ship=[],fish=[],anchor=flag.at
 for(const side of [-1,1]){
  for(const end of [-1,1]){
   ship.push(a.place(side*.44,.25,end*11.9),a.place(side*2.78,2.5,end*8.62),a.place(side*2.1,6.3,end*5.82))
  }
 }
 ship.push(a.place(0,10.5,2.1),a.place(0,9.6,-7.61))
 for(let i=0;i<=32;i+=full?1:8)for(let j=0;j<24;j+=full?1:6)fish.push(silk.cloth(i/32,j/24))
 const normal=flag.kind===0?-1:1,yaw=tangent(-anchor.z)
 return {g,ship,fish,anchor,silk,mid:a.place(0,4,0),a,
  along:new V(sin(yaw),0,-cos(yaw)),across:new V(normal*cos(yaw),0,normal*sin(yaw))}
}
export function pose(p,scene,t){
 // Cubic trolley track with constant physical prime lens.
 const [u,v,y,du,dv,dy,blend,aim]=p
 const {anchor,along,across,mid}=scene
 const offset=.55*t+.45*smooth(-.1,1.1,t)-.5
 const eye=anchor.clone().addScaledVector(along,v+dv*offset).addScaledVector(across,u+du*offset)
 eye.y=y+dy*offset
 const toShip=mid.clone().sub(eye).normalize()
 const virtualFish=anchor.clone().addScaledVector(along,3.39)
 virtualFish.y-=.248
 const toSilk=virtualFish.sub(eye).normalize()
 const center=toSilk.lerp(toShip,blend)
 center.y+=aim
 cam.position.copy(eye);cam.up.copy(up);cam.lookAt(center.add(eye))
 cam.fov=p[8];cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
 return [...eye.toArray(),...cam.quaternion.toArray(),cam.fov,.06]
}
const m=new T.Matrix4()
export function metric(shot,s){
 cam.position.fromArray(shot);cam.quaternion.fromArray(shot,3);cam.fov=shot[7]
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 const f=project(s.fish,m),b=project(s.ship,m)
 if(!f||!b)return null
 const mouth=s.silk.mouth.clone().applyMatrix4(m),tail=s.silk.tail.clone().applyMatrix4(m)
 const L=hypot((mouth.x-tail.x)*432,(mouth.y-tail.y)*243)
 const xGap=abs(f.x-b.x)-(f.w+b.w)/2
 return {f,b,L,xGap,mouth:mouth.toArray(),tail:tail.toArray(),d:cam.position.distanceTo(s.mid)}
}
function cost(p,scenes,design=0){
 let out=0,a=null,z=null
 for(let i=0;i<scenes.length;i++){
  const u=i/(scenes.length-1)
  const s=scenes[i],q=metric(pose(p,s,u),s)
  if(!q)return 1e9
  const {b,f,L,xGap}=q
  const overflow=max(abs(b.x)+b.w*.5-.926,abs(f.x)+f.w*.5-.94,abs(f.y)+f.h*.5-.84,abs(b.y)+b.h*.5-.91)
  if(overflow>.46||L<60)return 1e6
  out+=max(0,overflow)**2*200+max(0,.04-xGap)**2*23
  out+=2.3*(f.y-.34)**2+1.2*(b.y+.189)**2+.48*(abs(b.x)-.406)**2+.61*(abs(f.x)-.45)**2
  out+=3.1*(L/432-(.465+.108*u))**2+.55*(f.h-.56)**2+.71*(b.h-(.485+.39*u))**2
  out+=3*max(0,.37-f.w)**2+2*max(0,.27-b.w)**2
  if(!i)a=q
  z=q
 }
 const ratio=z.b.h/a.b.h
 out+=.84*((z.L-a.L-29)/100)**2+3.55*(max(0,1.32-ratio))**2
 out+=.015*max(0,abs(p[3])-.97)**2+.006*max(0,abs(p[4])-1.2)**2+.006*max(0,abs(p[5])-.65)**2
 out+=.001*max(0,p[8]-48)**2
 return out
}
const rand=random(722)
export function find(f,n=2790) {
 const scenes=[0,26,52,78,104].map(d=>sceneAt(f,n+d))
 const bounds=[[2.05,15.6],[6.12,23.8],[7.7,17],[-3,3],[-4,4],[-1.74,1.74],[.28,.69],[-.14,.15],[22,65]]
 let best,score=1e9
 for(let i=0;i<23;i++){
  let current,local=1e9
  for(let k=0;k<620;k++){
   const progress=k/620
   const p=bounds.map(([x,y],j)=>{
    if(k<120||!current)return x+(y-x)*rand()
    const amt=(rand()-.5)*.78*((1-progress)**3+.027)
    return max(x,min(y,current[j]+(y-x)*amt))
   })
   const c=cost(p,scenes)
   if(c<local){local=c;current=p}
  }
  if(local<score){best=current;score=local}
 }
 return {i:f.i,n,score,p:best,metrics:scenes.map((s,j)=>metric(pose(best,s,j/4),s))}
}
if(process.argv[1]?.endsWith('/optic/frame.mjs')){
 const {socks}=harbour()
 const entries=[[26,4276],[26,4228],[23,2790],[23,2730],[10,2792],[10,2732],[15,5024],[12,3534],[19,476],[27,5004]]
 const results=[]
 const fmt=a=>a.map(x=>+x.toFixed(2)).join(' ')
 for(const [i,n] of entries){
  const r=find(socks[i],n)
  results.push(r)
  console.log(n,i,'score',r.score.toFixed(2),fmt(r.p))
  if(r.score<12)console.log(fmt(r.metrics.flatMap(q=>[q.L,q.b.h,q.xGap])))
 }
 fs.writeFileSync('qa/optic/candidates.json',JSON.stringify(results,null,2))
}
