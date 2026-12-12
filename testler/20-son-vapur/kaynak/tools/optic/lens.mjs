import * as T from 'three'
import {actor} from './frame.mjs'
import {states,azimuth} from './states.mjs'
import {smooth} from '../../src/route.ts'

const {sin,cos,PI}=Math,rad=PI/180
const V=T.Vector3
const centre=new V(.634,5.762,-5.148)
const camera=new T.PerspectiveCamera(39,16/9,.025,8600)
export function needle(g,depth=-.01){
 const a=azimuth(g.v),end=new V(-.176*sin(a),.176*cos(a),depth)
 const center=centre.clone()
 return {a,end:end.add(center),center}
}
export function dial(g,t,params){
 const tr=actor(g),d=needle(g)
 const u=.69*t+.31*smooth(-.16,1.16,t)
 const [theta,delta,r0,dr,h,dh,tx,ty,follow,roll,bank,fov]=params
 const yaw=(theta+delta*u)*rad
 const radius=r0+dr*u
 const p=centre.clone().add(new V(sin(yaw)*radius,h+dh*u,cos(yaw)*radius))
 const aim=centre.clone().add(new V(tx,ty,0)).lerp(d.end,follow)
 camera.position.copy(p)
 camera.lookAt(aim);camera.rotateZ((roll+bank*u)*rad)
 camera.position.applyQuaternion(tr.q).add(tr.xyz)
 camera.quaternion.premultiply(tr.q)
 return [...camera.position.toArray(),...camera.quaternion.toArray(),fov,.025]
}
export const variants=[
 {n:163,p:[-32,27,.793,-.151,.097,-.028,.008,.027,.109,-3.7,3.1,34]},
 {n:64,p:[41,-20,.625,-.132,.121,-.036,-.028,.005,.157,3.1,-5.2,34.5]},
 {n:110,p:[-43,21,.646,-.115,.065,.011,-.022,.017,.293,-5,4,31.5]},
 {n:187,p:[24,-32,.818,-.208,.144,-.06,.006,.036,.218,3.2,-4,35.5]},
]
