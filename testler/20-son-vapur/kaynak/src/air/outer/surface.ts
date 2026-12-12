import {turbulence} from '../../turbulence'
import {smooth, wind} from '../../route'
import {time, type State} from '../../sim'
import type * as T from 'three'

// CPU twin of cloud.ts' two LOD-zero samples. The half texel matters when the
// short crests move past the blades. Use the same field and clock on a seek.
function field() {
 const {width,data}=turbulence().image as {width:number,data:Uint8Array}
 const mask=width-1
 return (u:number,v:number,c:number)=>{
  const x=u*width-.5,y=v*width-.5
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  const lo=(j&mask)*width*4+c,hi=((j+1)&mask)*width*4+c
  const l=(i&mask)*4,r=((i+1)&mask)*4
  return ((data[lo+l]*(1-a)+data[lo+r]*a)*(1-b)+(data[hi+l]*(1-a)+data[hi+r]*a)*b)/255
 }
}
const {cos,sin,hypot,abs,exp,tanh}=Math
export function floats() {
 const sample=field()
 const response={gust:0,left:0,right:0}
 return (g:State,hull:T.Group,x:number,s:number,a:number,phase:number)=>{
  const t=time(g)
  const ca=cos(a),sa=sin(a),cg=cos(g.a),sg=sin(g.a)
  const age=t-g.horn,echo=smooth(0,.28,age)*(1-smooth(2.6,5,age))
  function sea(u:number,v:number){
   const px=x+u*ca+v*sa,pz=-s+u*sa-v*ca
   const dx=px-g.x,dz=pz+g.s
   const side=abs(dx*cg+dz*sg),along=abs(dz*cg-dx*sg)
   const qx=px-t*.23+4*sin(pz*.021+t*.09),qz=pz+t*.86+.44*cos(px*.087+t*.38)
   const red=sample(qx/121,qz/121,0),green=sample(qx/121,qz/121,1)
   const bu=qx/59+.064*red,bv=qz/59+.064*green
   const swell=(red-.5)*3.8+(sample(bu,bv,1)-.5)*1.35+(sample(bu,bv,2)-.55)*.87
   const roll=.12+.88*smooth(8,45,hypot(side,.52*along))
   const way=smooth(0,2,side)*exp(-.16*side-.125*along)
   const wave=hypot(px-g.hx,pz+g.hs)-age*55
   // The pressure front travels at 55 m/s. The hull carries momentum,
   // so it follows a wider, delayed impulse than the visible surface.
   const pulse=echo*(.143*exp(-hypot(wave+1.88,1.8)*.31)-.11*exp(-hypot(wave+5.8,2.1)*.25))
   return -.38+roll*swell+.46*way+pulse
  }
  // Float on an average across the waterplane, with less angular response
  // to the short noisy crests than to the broad roll of the cloud layer.
  let height=0,pitch=0,roll=0
  for(let i=-3;i<=3;i++){
   const left=sea(-.79,i*1.02),right=sea(.79,i*1.02),mid=sea(0,i*1.02)
   const mean=(left+2*mid+right)*.25
   height+=mean
   pitch+=i*mean
   roll+=right-left
  }
  const air=wind(x,s,t-.57)
  const gust=air.x*ca+air.z*sa
  hull.position.set(x,height/7-.023,-s)
  hull.rotation.set(.19*tanh(pitch/(.19*28.56))+.009*sin(1.57*t),-a,
      .156*tanh(roll/(.156*12.5))-.006*gust+.014*cos(1.98*t),'YXZ')
  // Estimate local blade immersion relative to the rocked hull. The hands
  // lower a little for an oncoming crest and lift in the following trough.
  const v=-.12-.704*sin(phase)
  const y=hull.position.y+v*sin(hull.rotation.x),dy=3.36*sin(hull.rotation.z)
  response.left=sea(-3.36,v)-y+dy
  response.right=sea(3.36,v)-y-dy
  response.gust=gust
  return response
 }
}
