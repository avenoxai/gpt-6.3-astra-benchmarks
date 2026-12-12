import {berths,center,clip,rocks,smooth,width} from './route'
import type {State} from './sim'

const {sin,cos,hypot,abs,max,min}=Math
// Forward offset, support radius in metres. The narrower pier test allows the
// rubber fenders to deform. Side tests also protect the raised bow and the stern.
export const keel=[[9.63,2.43],[5.52,3.23],[0,3.36],[-5.47,3.33],[-7.64,3.26],[-9.02,3.04]] as const
const obstacles=[
 [3.75,418.65,1.52],[42.8,453,1.52],
 ...rocks.map(([s,x,r])=>[center(s)+x,s,r])
]
const gates=berths.map((s,i)=>{
 const a=Math.atan((center(s+1)-center(s-1))*.5)
 return {x:center(s),s,cs:cos(a),sn:sin(a),half:i?18.59:17.49}
})
// Both sides of the fork remain valid as long as the two fairways overlap.
// Evaluate the union, including while reversing, to avoid switching walls.
function lane(x:number,s:number,r:number){
 const bias=.62*(1.-smooth(221,262,s)+smooth(410,430,s)*(1-smooth(960,976,s)))
 const a=width(s)-abs(x-center(s))-bias
 if(s<=309||s>=1090)return a-r
 const broad=smooth(310,366,s)*(1-smooth(1022,1090,s))
 const b=(width(s)*(1-broad)+57*broad)-abs(x-center(s,true))
 return max(a,b)-r
}
export type Touch='channel'|'quay'|'stone'|'post'|'gate'|'limit'
type Gap={x:number,s:number,depth:number,lever:number,kind:Touch}
export function survey(g:Pick<State,'x'|'s'|'a'|'arrival'>){
 const ca=cos(g.a),sa=sin(g.a)
 const best:Gap={x:0,s:0,depth:-Infinity,lever:0,kind:'channel'}
 function consider(d:number,nx:number,ns:number,lever:number,kind:Touch){
  if(d<=best.depth)return
  const l=hypot(nx,ns)||1
  best.depth=d;best.x=nx/l;best.s=ns/l;best.lever=lever;best.kind=kind
 }
 const pier=g.s<53||abs(g.s-1680)<46
 const seaward=g.s<53?-1:1
 const quay=g.s<53?6:1680
 // Segment against a finite quay. Project all four corners onto the straight
 // part of the topsides, closing the gaps between the round supports.
 function fender(u:number,r:number){
  const lx=(g.x+u*sa)*seaward
  const ls=g.s+u*ca-quay
  const dx=(lx-clip(lx,4.008,23.03))*seaward
  const dz=ls-clip(ls,-20.36,20.36)
  consider(r-hypot(dx,dz),dx,dz,u,'quay')
 }
 if(pier){
  fender(7.72,3.035)
  for(const cx of [4.008,23.03])for(const ds of [-20.36,20.36]){
   const u=(cx*seaward-g.x)*sa+(ds+quay-g.s)*ca
   fender(clip(u,-7.79,5.72),3.292)
  }
 }
 if(g.s>390&&g.s<1580){
  for(const [ox,os,rad] of obstacles){
   if(abs(os-g.s)>rad+15)continue
   const u=clip((ox-g.x)*sa+(os-g.s)*ca,-7.72,5.51)
   const dx=g.x+u*sa-ox,ds=g.s+u*ca-os
   consider(rad+3.36-hypot(dx,ds),dx,ds,u,os<1000?'post':'stone')
  }
 }
 for(const [u,r] of keel){
  const x=g.x+u*sa,s=g.s+u*ca
  const q=-lane(x,s,r)
  if(q>best.depth){
   const dx=lane(x+.025,s,r)-lane(x-.025,s,r)
   const dy=lane(x,s+.025,r)-lane(x,s-.025,r)
   const slope=clip(hypot(dx,dy)/.05,1,2.4)
   consider(q/slope,dx,dy,u,'channel')
  }
  if(pier)fender(u,min(3.292,r))
  if(s>390&&s<1579){
   for(const [ox,os,rad] of obstacles){
    if(abs(os-s)>rad+8)continue
    const dx=x-ox,ds=s-os
    consider(rad+r-hypot(dx,ds),dx,ds,u,os<1000?'post':'stone')
   }
   for(const h of gates){
    if(abs(h.s-s)>35||abs(h.x-x)>35)continue
    const dx=x-h.x,ds=s-h.s
    const along=dx*h.sn+ds*h.cs,side=dx*h.cs-ds*h.sn
    const a=along-clip(along,-4.565,4.565)
    const b=-Math.sign(side)*max(0,h.half-abs(side))
    consider(r-hypot(a,b),a*h.sn+b*h.cs,a*h.cs-b*h.sn,u,'gate')
   }
  }
 }
 consider(-32-g.s,0,1,0,'limit')
 // While carrying the calf, backing away from the empty pier is safe, but she
 // cannot be taken kilometres back into the masonry behind the fog.
 if(g.arrival>=0)consider(1668.6-g.s,0,1,0,'limit')
 return best
}
export function hullContact(g:State){
 // Sequential normal impulses on the hull keep the tangential travel. Each
 // solver pass is bounded by the distance a ship's end could sweep in one tick.
 const initial=survey(g)
 if(initial.depth<=0)return null
 let q=initial
 for(let i=0;i<8;i++){
  const lever=q.lever*(q.x*cos(g.a)-q.s*sin(g.a))
  const inertia=1+lever*lever/62
  const amount=(min(.49,q.depth)+.0003)/inertia
  g.x+=q.x*amount;g.s+=q.s*amount;g.a+=lever*amount/62
  if(q.kind==='channel'&&!q.x&&!q.s)break
  q=survey(g)
  if(q.depth<=0)break
 }
 return initial
}
