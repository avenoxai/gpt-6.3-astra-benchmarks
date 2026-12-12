import * as T from 'three'
import {clip} from '../route'

type Point=[number,number,number]
// Intersect the handle edge by edge with each lathed ring of the lip. Distances in metres.
// The limiting inclination is a function of the side sway. Tabulate it once upon loading.
export function clink(root:T.Group,arm:T.Group,utensils:T.Mesh[],moments:number[]){
 const profile=(root.getObjectByName('TulipGlass') as T.Mesh).geometry.attributes.position
 const rings=new Map<number,number>()
 for(let i=0;i<profile.count;i++){
  const h=profile.getY(i)
  const radius=Math.hypot(profile.getX(i),profile.getZ(i))
  if(h>.104&&h<.108&&radius<.03193)rings.set(h,Math.min(rings.get(h)??1,radius))
 }
 const verticals=[...rings].map(([h,r])=>[h-arm.position.y,r-.000036])
 const edges:[Point,Point][]=[]
 for(const part of utensils){
  const g=part.geometry,pos=g.attributes.position,indices=g.index!
  const pt=(i:number):Point=>[pos.getX(i),pos.getY(i),pos.getZ(i)]
  const used=new Set<number>()
  for(let f=0;f<indices.count;f+=3)for(let j=0;j<3;j++){
   let i=indices.getX(f+j),k=indices.getX(f+(j+1)%3)
   if(pos.getY(i)>pos.getY(k))[i,k]=[k,i]
   if(pos.getY(i)>.101||pos.getY(k)<.084||Math.abs(pos.getY(k)-pos.getY(i))<.0001)continue
   const id=i*pos.count+k
   if(used.has(id))continue
   used.add(id);edges.push([pt(i),pt(k)])
  }
 }
 function clearance(lean:number,yaw:number){
  const c=Math.cos(lean),sn=Math.sin(lean),u=Math.cos(yaw),v=Math.sin(yaw)
  let gap=1
  for(const [a,b] of edges){
   const ax=a[0]*u-a[1]*v,bx=b[0]*u-b[1]*v
   const ay=a[0]*v+a[1]*u,by=b[0]*v+b[1]*u
   const az=a[2]*c-ay*sn,bz=b[2]*c-by*sn
   const low=ay*c+a[2]*sn,high=by*c+b[2]*sn
   for(const [y,r] of verticals){
    if(y<low||y>high)continue
    const w=(y-low)/(high-low)
    const x=ax+(bx-ax)*w,z=az+(bz-az)*w
    gap=Math.min(gap,r-Math.sqrt(x*x+z*z))
   }
  }
  return gap
 }
 const inc=.002,side=.055
 const limits=Array.from({length:57},(_,i)=>{
  const yaw=i*inc-side
  let lo=-.06,hi=.08
  for(let j=0;j<14;j++){
   const x=(lo+hi)*.5
   if(clearance(x,yaw)<0)hi=x
   else lo=x
  }
  return lo
 })
 const point=new T.Vector3()
 function motion(t:number,apply:boolean){
  const hit=(event:number)=>{
   const d=t-event
   return d<0?Math.exp(-d*d*211):Math.cos(39*d)*Math.exp(-d*8.1)
  }
  const amplitude=hit(moments[0])+hit(moments[1])
  const sweep=.034*Math.sin(3.41*t)+.019*amplitude
  const g=clip((sweep+side)/inc,0,limits.length-1.001),index=Math.floor(g)
  const cap=limits[index]+(limits[index+1]-limits[index])*(g-index)
  const lean=cap-.044*(1-Math.min(1,amplitude))
  const rotation=new T.Euler(-lean,0,sweep)
  if(apply)arm.rotation.copy(rotation)
  // Two points bracketing the liquid plane determine its instantaneous contact patch.
  const a=point.set(-.00113,.064,-.01497).applyEuler(rotation)
  const b=new T.Vector3(-.00226,.083,-.02192).applyEuler(rotation)
  a.lerp(b,(.0967-arm.position.y-a.y)/(b.y-a.y))
  return new T.Vector2(a.x/.02737,-a.z/.02737)
 }
 const one=motion(moments[0],false),two=motion(moments[1],false)
 return {one,two,move:(t:number)=>motion(t,true)}
}
