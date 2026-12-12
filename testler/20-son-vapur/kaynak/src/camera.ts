import {shoulder} from './shoulder'
import {adult,young} from './whale/motion'
import * as T from 'three'
import {time,angle,type State} from './sim'
import {center,clip,width,smooth,berths} from './route'
type Ferry={root:T.Object3D,eye:T.Vector3}
const V=T.Vector3
type View={shoulder:number,back:number,altitude:number,fov:number,lead:number,lookY:number}
const helms:Record<string,View>={
 sweep:{shoulder:8.6,back:34.2,altitude:11.25,fov:47.6,lead:6.81,lookY:3.93},
 near:{shoulder:7.6,back:31.6,altitude:11.7,fov:50,lead:6.5,lookY:3.6},
 long:{shoulder:10.6,back:36,altitude:9.45,fov:43,lead:5.2,lookY:4.5},
 center:{shoulder:0,back:31,altitude:12.8,fov:52,lead:6,lookY:3.1}
}
export function gameCamera(camera:T.PerspectiveCamera,ferry:Ferry,params:URLSearchParams){
 const target=new V(),desired=new V(),pivot=new V()
 const style=helms[params.get('cam')||'sweep']??helms.sweep
 const protect=style===helms.sweep
 function pose(g:State,look:number,pitch:number,mode:string,posed?:number[]){
  const {x,s}=g,t=time(g)
  camera.near=.12
  camera.up.set(0,1,0)
  const docking=smooth(1520,1650,s)*(1-smooth(1720,1910,s))
  const wide=smooth(247,345,s)*(1-smooth(345,420,s))
  const departure=1-smooth(5,77,s)
  const escort=g.child<0?0:smooth(-.15,2.64,t-g.child)
  const approach=g.mother<0?0:smooth(7,43,s-(g.reunionS??2070))*(1.-smooth(6.8,10,t-g.mother))
  const open=g.mother<0?0:smooth(0,6.75-.76*approach,t-g.mother)
  const yaw=(g.follow??g.a)+look,cs=Math.cos(yaw),sn=Math.sin(yaw)
  const settle=protect?1.-smooth(0,5,t):0
  const signed=style.shoulder-settle
  const shift=signed+departure*1.8-3.1*escort
  const back=style.back-2.6*settle+g.boost*1.6+2.65*wide+4.3*escort
  const height=style.altitude+.45*settle+pitch+g.boost*.54+wide*4.1-docking*2.05-departure*1.48
  desired.set(x-back*sn+shift*cs,height,-s+back*cs+shift*sn)
  const lead=style.lead-.31*settle
  target.set(x+lead*sn+(shift*.175-4.9*escort)*cs,style.lookY-.33*settle+g.boost*.47+pitch*.19,-s-lead*cs+(shift*.175-4.9*escort)*sn)
  if(protect){
   camera.fov=style.fov+2.4*settle+2.2*g.boost+2.75*wide+shoulder(g,desired,target,camera,yaw)
  }else{
   const behind=-desired.z
   const lane=g.route===2,road=center(behind,lane)
   const channel=(lane?0:smooth(368,435,behind)*(1-smooth(958,1035,behind)))
   // Keep the boom on the navigable side of the quays, even while turning the mouse.
   let half=width(behind,lane)-3.25
   if(g.route===0&&behind>307)half+=28
   const nx=clip(desired.x,road-half,road+half)
   desired.x=nx
   desired.x+=(Math.max(desired.x,-2.4)-desired.x)*smooth(-34,-18,behind)*(1-smooth(34,52,behind))
   const quay=smooth(1637,1654,behind)*(1-smooth(1708,1728,behind))
   desired.x+=quay*(Math.min(desired.x,2.3)-desired.x)
   let tunnel=0
   for(const arch of berths)tunnel=Math.max(tunnel,channel*(1-smooth(7,36,Math.abs(arch-behind))))
   const maxUnder=4+12.3*Math.sqrt(clip(1-((desired.x-road)/17.9)**2))
   desired.y=T.MathUtils.lerp(desired.y,Math.min(desired.y,Math.max(6,maxUnder-3.8),9.2),tunnel)
   const distance=desired.distanceTo(pivot.set(x,3,-s))
   camera.fov=style.fov+2.3*g.boost+1.65*wide+2*tunnel+clip(28-distance,0,14)
  }
  camera.fov+=escort*2.75
  if(protect&&s>1641&&s<1703&&!params.has('stillQuay')){
   // A gentle turn towards the light. Leave the whole radius of free
   // look intact. The call draws the eye back towards open water.
   const focus=smooth(1641,1670,s)*(1-smooth(1676,1703,s))*(1-smooth(4,13,Math.abs(x)))
   const hand=1-smooth(.14,.72,Math.abs(angle(look+g.a)))
   const paid=g.arrival<0?0:smooth(0,1.37,t-g.arrival)
   const release=g.call>=0?1-smooth(.04,2.68,t-g.call):1
   const gaze=focus*hand*release
   target.x+=gaze*(2.42+paid*1.25)
   target.y+=gaze*.34
   camera.fov-=gaze*(6.52+paid*6.65)
  }
  if(open>0){
   const mom=adult(g),age=mom.age
   const slow=smooth(1.7,5.4,age)
   const focus=1-smooth(.12,.86,Math.abs(look))
   const ease=smooth(4.41,6.28,age)*(1-smooth(7.31,9.78,age))
   const finalHeading=.114+.008*slow-.040*ease+.057*smooth(8.4,13,age)
   const theta=finalHeading+look
   const x0=(x+mom.x)*.5-10-18*approach,z0=(-s+mom.z)*.5
   const dist=110+18*approach+16*smooth(6,12,age)+.39*Math.max(0,Math.abs(mom.x-x)-48)
   desired.lerp(pivot.set(x0-dist*Math.sin(theta),20+pitch*1.68+5*smooth(3,13,age),z0+dist*Math.cos(theta)),open)
   target.lerp(pivot.set(x0,11+mom.y*.205+pitch*.44,z0),open)
   const left=smooth(.45,2.78,age)*(1-smooth(2.84,5.17,age))*(3.+11*approach)
   desired.x-=left;target.x-=left
   camera.fov+=(47.8-camera.fov)*open
   // Lift just above the masthead as the mother breaks through. Slide to
   // starboard before the fluke reaches the disc. Manual orbit retains priority.
   const h=smooth(.13,2.18,age)*(1-smooth(2.35,6.72,age))*focus
   desired.x-=4.68*h
   desired.y+=7.25*h
   target.x-=6.2*h
   target.y+=1.58*h
   const offset=12.72*smooth(2.53,6.21,age)*(1-smooth(7.3,12.51,age))*focus
   desired.x+=offset;target.x+=offset
   const late=smooth(7.,12.8,age)*focus
   desired.z-=late*6.25;desired.x+=late*4.05
   camera.fov-=.45*open*focus
  }
  camera.position.copy(desired)
  camera.lookAt(target)
  camera.rotateZ(-g.spin*.02)
  if(g.cam||mode==='cabin'){
   camera.fov=63;camera.near=.038
   const eye=ferry.eye.clone()
   let yawCue=0,elevation=-.16
   if(g.child>=0&&!params.has('fixedCabin')){
    // Look out of the open port window during the reply. Looking with the mouse
    // is still additive, and the helm and the view switch remain available.
    const age=t-g.child
    const rail=smooth(0,2.28,age)*(1-smooth(3.77,6.49,age))
    if(rail>0){
     const calf=young(g)
     eye.x-=1.186*rail;eye.z-=.79*rail;eye.y+=.114*rail
     yawCue=-rail*(1.83+.26*(1-smooth(1.13,3.9,age)))
     elevation+=rail*(.14+Math.atan2(Math.max(.64,calf.y)-6.02,15.38))
     camera.fov-=15*rail
    }
    if(g.mother>=0){
     const mother=adult(g)
     const a=mother.age,q=smooth(.5,4.5,a)
     const toward=angle(Math.atan2(mother.x-x,-mother.z-s)-g.a)
     const glance=clip(toward,-1.72,1.2)
     eye.z-=2.475*q
     eye.x-=.64*smooth(5.1,8.6,a)
     eye.y-=.039*q
     const reach=Math.hypot(mother.x-x,mother.z+s)
     yawCue=glance*q*(1-smooth(1.73,2.87,Math.abs(toward)))
     elevation+=q*(.084+Math.atan2(mother.y-7.,reach))
     camera.fov+=9.2*q
    }
   }
   camera.position.copy(ferry.root.localToWorld(eye))
   camera.rotation.set(elevation+pitch*.04,-g.a-look-yawCue,ferry.root.rotation.z,'YXZ')
  }
  if(mode==='side'){camera.position.set(x+31,6,-s+13);camera.fov=52;camera.lookAt(x,4,-s)}
  if(mode==='sky'){camera.position.set(x+46,31,-s+62);camera.fov=52;camera.lookAt(x,6,-s-42)}
  if(posed){camera.position.fromArray(posed);camera.quaternion.fromArray(posed,3);camera.fov=posed[7];camera.near=posed[8]??.06}
  if(mode==='local'&&posed){
   ferry.root.localToWorld(camera.position)
   camera.quaternion.premultiply(ferry.root.quaternion)
   camera.near=posed[8]??.006
  }
  camera.updateProjectionMatrix()
  return [...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov,camera.near]
 }
 return pose
}
