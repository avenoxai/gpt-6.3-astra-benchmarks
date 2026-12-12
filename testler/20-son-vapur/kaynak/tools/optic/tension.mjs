import * as T from 'three'
import {Block} from '../../src/port/blocks.ts'
import {building,bridge} from '../../src/port/quay.ts'
import {fork} from '../../src/port/fork.ts'
import {pier} from '../../src/port/pier.ts'
import {random,wind,smooth} from '../../src/route.ts'
import {states} from './states.mjs'
const {sin,cos,hypot,min,max,atan2,abs}=Math
const V=T.Vector3
export function harbour(meshes=false){
 const list={lamps:[],fish:[],bells:[],strings:[]}
 const surface=new T.MeshBasicMaterial({side:T.DoubleSide})
 const scenery=new T.Group()
 const draw=(name,seed,make)=>{
  const b=new Block(name,seed,list)
  make(b)
  if(meshes)for(const nearby of [false,true]){
   const m=b.mesh(surface,nearby)
   if(m)scenery.add(m)
  }
 }
 for(const last of [false,true])draw('iskele',last?1893:1879,a=>pier(a,last,()=>{}))
 for(const side of [-1,1])for(const [first,last] of [[-50,225],[430,960]]){
  const r=random(5311+side*57+first)
  let n=0,s=first
  while(s<last){
   const cells=[]
   while(s<last&&cells.length<5){
    const end=last-s<22?last:s+10+r()*7
    cells.push([s,end])
    s=end
   }
   draw('evler'+side+'-'+Math.round(s),Math.round(6614+s*79+side),b=>{
    for(const [p,q] of cells)building(b,p,q,side,p===first,q===last,n++,()=>{})
   })
  }
 }
 draw('ayrım',7117,fork)
 draw('kemer',6511,b=>bridge(b,510,false))
 draw('kemer',6541,b=>bridge(b,852,true))
 return {scenery,socks:list.fish.map(({at,kind,scale},i)=>({at,kind,scale,i}))}
}

// The port simulation's exact pivot, scale and wind delay in CPU form.
// The actual rendered geometry stays untouched.
export function stretch({at,kind,scale},g){
 const signal=kind>1
 const t=g.n/60,w=wind(at.x,-at.z,t-.19),nearby=wind(g.x,g.s,t)
 const d=hypot(at.x-g.x,at.z+g.s)
 const near=signal?0:1-smooth(10,35,d)
 const u=w.x*(1-near)+nearby.x*near,v=w.z*(1-near)+nearby.z*near
 const a=atan2(u,v)+.041*sin(t*3.3+at.z*.3)
 const taut=min(1,hypot(u,v)/6.7)
 const k=signal?scale*(1-smooth(177,232,d)):scale
 const length=(.84+.17*taut)*k
 const pivot=new T.Object3D()
 pivot.position.copy(at)
 pivot.rotation.set((signal?.53:.27)*(1-taut)+.04*sin(2.1*t+at.z),a,.057*sin(1.77*t+at.z),'YXZ')
 if(signal)pivot.translateZ(.513*length)
 else {
  pivot.position.x+=.49*sin(a)*k
  pivot.position.z+=.49*cos(a)*k
 }
 pivot.scale.set(k,k,length);pivot.updateMatrix()
 const phase=pivot.position.x*.51+pivot.position.z*.023
 function cloth(s,j){
  const rear=smooth(.67,1,s),a=2*Math.PI*j
  const radius=.4+.097*sin(Math.PI*s*1.62)-.162*s
  const x=sin(a)*radius*(1-.71*rear)
  const y=cos(a)*(radius+.35*rear)
  const z=4.28*s+rear*(abs(cos(a))-.42)*1.06
  const v=max(0,z*.228),w=z*2.17-t*4.79-phase+(signal?length:0)
  const q=.111*sin(w)+.073*sin(w*.42+t*.69)
  const open=1+.037*sin(w+y*8)+.026*cos(x*17+y*13)
  return new V(open*x+max(z,0)*q,open*y+z*(.031*sin(w*.52-t*.31)-.049)+.073*sin(w*1.77)*v,z+smooth(.59,1,v)*y*.19*cos(w)).applyMatrix4(pivot.matrix)
 }
 const mouth=cloth(0,.25).lerp(cloth(0,.75),.5),tail=cloth(1,0).lerp(cloth(1,.5),.5)
 return {taut,wind:hypot(u,v),pivot,cloth,d,mouth,tail,mid:mouth.clone().lerp(tail,.5),length:tail.distanceTo(mouth)}
}
if(process.argv[1]?.endsWith('/optic/tension.mjs')){
 const {socks}=harbour()
 const round=x=>+x.toFixed(2)
 console.log('i x y s kind n d0 d1 wind0 wind1 tight0 tight1 L0 L1')
 for(const f of socks){
  const all=[]
  for(let i=0;i<states.length-104;i+=2){
   const g=states[i],end=states[i+104]
   if(g.s<-f.at.z-79||end.s>-f.at.z+8)continue
   const a=stretch(f,g),b=stretch(f,end)
   if(b.d>a.d-5||a.d>80)continue
   const delta=b.taut-a.taut
   const score=delta*2+Math.max(0,1-b.d/60)*.34+(b.length-a.length)*.16
   all.push({n:g.n,a,b,score})
  }
  if(!all.length)continue
  const {a,b,n}=all.sort((a,b)=>b.score-a.score)[0]
  console.log([f.i,f.at.x,f.at.y,-f.at.z,f.kind,n,a.d,b.d,a.wind,b.wind,a.taut,b.taut,a.length,b.length].map(round).join(' '))
 }
}
