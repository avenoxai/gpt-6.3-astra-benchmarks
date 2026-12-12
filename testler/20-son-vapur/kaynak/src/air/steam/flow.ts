import * as T from 'three'
import {angle,time,type State} from '../../sim'
import {berths,center,clip,random,smooth,wind} from '../../route'

const {abs,sin,cos,exp,floor,sqrt}=Math
const lifespan=4.08
// Local frames follow the exact skew of port/quay.ts. Use the clearance of the
// three inset courses, a little tighter than the main voussoirs on either face.
export const vaults=berths.map((s,i)=>{
  const a=Math.atan((center(s+1)-center(s-1))*.5)
  return {x:center(s),s,c:cos(a),d:sin(a),span:(i===0?17.83:18.926)-.24}
})
type Vault=typeof vaults[number]
export function overhead(g:State){
  return g.route===2?undefined:vaults.find(v=>abs(g.s-v.s)<99)
}

type Birth={x:number;s:number;a:number;v:number;spin:number}
// Wake poses are five ticks apart. The current pose supplies the short, last
// fraction of a sample interval. No dependence on the previous rendered frame.
function history(g:State,age:number,out:Birth){
  const lead=(g.n%5)/60
  const tick=(age-lead)*12
  const list=g.wake,n=list.length
  if(n===0){
    out.x=g.x;out.s=g.s;out.a=g.a;out.v=g.v;out.spin=g.spin
    return
  }
  if(tick<0){
    const k=clip(age/Math.max(.000001,lead)),a=list[0]
    out.x=g.x+(a[0]-g.x)*k
    out.s=g.s+(a[1]-g.s)*k
    out.a=g.a+angle(a[2]-g.a)*k
    out.v=g.v+(a[3]-g.v)*k
    out.spin=g.spin
  }else{
    const i=Math.min(n-1,floor(tick)),a=list[i],b=list[i+1]||a,f=clip(tick-i)
    const delta=angle(b[2]-a[2])
    out.x=a[0]+(b[0]-a[0])*f
    out.s=a[1]+(b[1]-a[1])*f
    out.a=a[2]+delta*f
    out.v=a[3]+(b[3]-a[3])*f
    const next=list[i+2]||b
    const spin=clip(-12*(delta+(angle(next[2]-b[2])-delta)*f),-.61,.61)
    out.spin=g.spin+(spin-g.spin)*smooth(.069,.38,age)
  }
}

export function parcel(id:number){
  return {id,point:new T.Vector3(),rx:0,ry:0,distance:0,turn:0,density:0,
    warmth:0,steam:0,phase:0,age:0,pressure:0,shade:0}
}
export type Packet=ReturnType<typeof parcel>

// Deflect a plume before it meets the soffit. Turn excess rise into two lateral
// streams, with a gradual return to buoyant flow once clear of the masonry.
function spill(p:Packet,v:Vault,bias:number,lip:number){
  const dx=p.point.x-v.x,dz=p.point.z+v.s
  const along=abs(dz*v.c-dx*v.d)
  const x=dx*v.c+dz*v.d
  const reach=4.68+p.rx*1.354
  const zone=1-smooth(reach,reach+6.8,along)
  if(zone<=0||abs(x)>v.span+8)return
  const height=(u:number)=>4+12.49*sqrt(clip(1-(u/v.span)**2))
  const head=height(x)
  const pressure=zone*smooth(head-3.32-p.rx,head+.46,p.point.y)
  p.rx*=1+(.322-.366*smooth(.37,.9,abs(x)/v.span))*pressure
  p.ry*=1-.631*pressure
  // At the haunch the arch falls away steeply. A jet rising close to a pier
  // turns inward along the vault instead of being forced down onto the deck.
  const bottom=Math.min(lip+1.093,p.point.y)
  const q=(bottom+p.ry+.201-4)/12.49
  const lane=Math.max(.029,v.span*sqrt(clip(1-q*q))-p.rx)
  let across=pressure*(bias*(1.12+p.rx*.7)-.214*x)
  const diff=abs(x+across)-lane
  across-=Math.sign(x+across)*zone*.5*(diff+sqrt(diff*diff+.029))
  p.point.x+=across*v.c
  p.point.z+=across*v.d
  const edge=abs(x+across)+p.rx
  const limit=height(edge)-p.ry-.108
  // Smooth minimum avoids a visible kink where a packet first meets the roof.
  const gap=p.point.y-limit
  const push=(gap+sqrt(gap*gap+.38))*.5
  p.point.y=Math.max(bottom,p.point.y-zone*push)
  p.pressure=pressure
  p.shade=zone*(.31+.49*pressure)
  p.density*=1-zone*smooth(v.span-1.98,v.span+.37,edge)
}

export function flow(count:number,stacks:T.Vector3[]){
  const rng=random(574)
  const seed=Array.from({length:count},(_,i)=>({
    outlet:stacks[i%stacks.length],phase:((i>>1)+rng()*.454)/(count/2),
    x:rng()-.5,y:rng()-.5,rot:rng()*Math.PI*2,spread:rng(),eddy:rng()*7
  }))
  const at:Birth={x:0,s:0,a:0,v:0,spin:0}
  return (g:State,vault:Vault|undefined,p:Packet)=>{
    const t=time(g),e=seed[p.id]
    const cycle=t/lifespan+e.phase,life=cycle-floor(cycle),age=life*lifespan,birth=t-age
    history(g,age,at)
    const {x,s,a,v,spin}=at,nozzle=e.outlet
    const c=cos(a),d=sin(a)
    const power=smooth(.65,12.7,abs(v))
    // Match pitch, roll and vertical motion at the funnel lip, then detach.
    const roll=-.17*spin+.014*sin(birth),pitch=.012*sin(1.4*birth)
    const u=cos(roll)*nozzle.x-sin(roll)*nozzle.y
    const h=sin(roll)*nozzle.x+cos(roll)*nozzle.y
    const b=cos(pitch)*nozzle.z+sin(pitch)*h
    const ox=x+c*u-d*b,oz=-s+d*u+c*b
    const boost=g.boost+(smooth(10.28,14.51,v)-g.boost)*smooth(.22,2.02,age)
    const oy=h*cos(pitch)-nozzle.z*sin(pitch)+.17*sin(1.8*birth)+boost*.82

    // The jet initially inherits the speed of the boat. Ambient air takes over
    // on a slower time scale. Sample both the older wind and the drift halfway out.
    const inertia=.224+.075*power
    const carry=(v-.37)*inertia*(1-exp(-age/inertia))
    const pickup=.718*(age-.62*(1-exp(-age/.62)))
    const w0=wind(ox,-oz,birth-.314)
    const w1=wind(ox+.51*w0.x*pickup,-oz-.51*w0.z*pickup,t-.411*age-.436)
    const wx=.392*w0.x+.608*w1.x,wz=.392*w0.z+.608*w1.z
    const beat=sin(birth*4.37+s*.073)
    const elapsed=birth-g.horn
    const hiss=smooth(-.036,.082,elapsed)*(1-smooth(.49,1.24,elapsed))
    const churn=smooth(.04,1.47,age)
    const curl=sin(e.rot+age*1.23)
    const feather=(.388+.794*age)*e.x+(.449*beat+.48*curl)*churn
    const drift=age*(1.97+.296*power)+(.71+power+.66*hiss)*(1-exp(-age*1.25))
    const rise=drift+.26*age*sin(e.eddy+age*.72)+.28*beat*churn
    const aft=age*.26+(.264+.74*age)*e.y
    p.point.set(ox+d*(carry-aft)+wx*pickup+feather*c,oy+rise,oz-c*(carry-aft)+wz*pickup+feather*d)
    const size=.487+age*(.818+.441*e.spread)+.172*churn
    p.rx=size
    p.ry=size*(1.09-.149*churn)
    p.age=age;p.phase=e.eddy;p.pressure=p.shade=0
    p.warmth=.38+.27*e.spread+.184*life
    p.steam=clip(.163+.714*hiss+.294*life)
    p.turn=e.rot+.338*age*(e.x>0?1:-1)
    const pulse=.92+.087*beat+.071*sin(10.33*birth+e.rot)
    const jet=1+.454*(1-smooth(.07,.646,age))
    p.density=(.069+.109*power)*pulse*jet*(.792+.44*hiss)*smooth(.0,.037,age)*(1-smooth(.147,.967,life))
    if(vault)spill(p,vault,Math.tanh(4*e.x)+.143*curl,oy)
  }
}
