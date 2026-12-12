import type {Vector3,PerspectiveCamera} from 'three'
import type {State} from './sim'
import {center,smooth,clip,width,berths,rocks,tangent} from './route'

const {sqrt,min,max,abs,sin,cos,hypot}=Math
function top(a:number,b:number,w:number){
 const h=max(0,w-abs(a-b))
 return max(a,b)+h*h*.25/w
}
function bottom(a:number,b:number,w:number){return -top(-a,-b,w)}
const obstacles=rocks.map(([s,q,r])=>({x:center(s)+q,s,r}))
const arches=berths.map(z=>({x:center(z),z,cs:cos(tangent(z)),sn:sin(tangent(z))}))

// Aim and roll must agree at the last frame of the opening and the first
// frame at the helm. Both cameras use the same near-vertical reference.
export function boomUp(up:Vector3,yaw:number,height:number,dist:number,room:number){
 const pole=smooth(.08,1,(height-4.3)/dist)*room
 return up.set(sin(yaw)*pole,1-.84*pole,-cos(yaw)*pole).normalize()
}

// Redirect the player's boom before the quay can pass between the hull and
// the lens. Convert lost horizontal travel into elevation in the open sections.
export function shoulder(g:State,desired:Vector3,target:Vector3,camera:PerspectiveCamera,yaw:number){
 const {x,s}=g,behind=-desired.z
 const physical=center(behind)
 // The route changes at a threshold. The camera responds to the actual
 // distance from the masonry, including a crossing in reverse.
 const proximity=1.-smooth(14.,54.,abs(x-center(s)))
 const inner=proximity*smooth(354,387,s)*(1-smooth(1001,1046,s))
 const channel=inner*smooth(367,417,behind)*(1-smooth(962,1022,behind))
 const neck=inner
 const hold=width(behind)-3.3
 const span=hold+34*(1-channel)*smooth(175,235,s)
 const original=desired.x
 const allowed=bottom(top(desired.x,physical-span,4.4),physical+span,4.4)
 const city=smooth(-92,-47,behind)*(1-smooth(214,240,behind))
 const side=max(city,channel)
 desired.x+=side*(allowed-desired.x)
 // If the camera is exactly abeam of a rock, solve for the height needed
 // for each line of sight to the coaming to clear its shoulder.
 if(s>1090&&s<1605){
  for(const reef of obstacles){
   if(abs(s-reef.s)>68)continue
   const r=reef.r
   for(let j=3;j<=16;j++){
    const f=j/16
    const dx=x+(desired.x-x)*f-reef.x,dz=s+(behind-s)*f-reef.s
    const d=hypot(dx,dz)/r
    if(d>1.7)continue
    const h=2+1.58*r*(1.-smooth(.33,1.56,d))
    const need=4.3+(h-4.3)/f
    desired.y=top(desired.y,min(44,need),2)
   }
  }
 }
 // Keep the lateral segment out of the station even when its endpoint
 // reaches the far end of the building.
 const first=s<109&&x> -15
 const last=s>1572&&s<1788&&x<15
 if(first||last){
  const sign=first?-1:1,port=first?6:1680
  const nearest=clip(port,min(s,behind),max(s,behind))
  const gap=abs(nearest-port)
  const strength=(1-smooth(21,61,gap))*(1-smooth(1,13,x*sign))
  const stop=bottom(desired.x*sign,2.6,3.5)*sign
  desired.x+=strength*(stop-desired.x)
 }
 const horizontal=hypot(x-desired.x,s-behind)
 const room=1-max(neck,channel)
 const length=26.4+1.7*room
 const rise=top(0,length*length-horizontal*horizontal,354)
 const headroom=top(desired.y,4.3+sqrt(rise),4.)
 desired.y+=room*(headroom-desired.y)
 let tunnel=0
 if(inner>0)for(const b of arches){
  const d=(desired.x-b.x)*b.sn+(behind-b.z)*b.cs
  const u=(desired.x-b.x)*b.cs-(behind-b.z)*b.sn
  const a=inner*(1.-smooth(5.8,31,abs(d)))
  const ceiling=3.2+12.32*sqrt(clip(1.-(u/17.9)**2))
  tunnel=max(tunnel,a)
  desired.y+=a*(min(desired.y,max(5.3,ceiling-1.),9.5)-desired.y)
 }
 const dist=hypot(horizontal,desired.y-4.3)
 const cramped=1-smooth(15,28,dist)
 const vertical=1-smooth(5,23,horizontal)
 const dodge=smooth(3,17,abs(original-desired.x))
 const framing=max(cramped,vertical,dodge)
 target.x+=(x-target.x)*framing
 target.z+=(-s-target.z)*framing
 target.y+=(4.3-target.y)*framing
 // Supply an explicit forward vector at the pole to avoid roll inversion.
 boomUp(camera.up,yaw,desired.y,dist,room)
 return tunnel*2+clampLens(dist)+dodge*7.9
}
function clampLens(dist:number){
 return 2*180/Math.PI*Math.atan(12.6/max(7,dist))*(1-smooth(17,32,dist))*.39
}
