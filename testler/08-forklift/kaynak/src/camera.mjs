import {V,set,T,pi} from './craft.mjs'
import {world,ramp,clamp} from './sim.mjs'
export function shot(cam,s){
 const t=s.time
 function pt(x,y,z){const p=world(s,x,z);return V(p.x,y,p.z)}
 let eye,aim,fov,iris=3.2,roll=.0018*Math.sin(t*1.593),focus
 if(t<2.42){
  eye=V(3.97-.29*t,1.37-.193*t,12.77+.23*t)
  aim=pt(0,1.03-t*.167,-.04-t*.307);fov=35+t*3.1
 }else if(t<4.14){
  eye=pt(0,.304,-.633);aim=pt(0,.092,-1.94);fov=63;iris=.58
 }else if(t<9.1){
  const k=(t-4.14)/4.96,g=ramp(6.58,8.86,t)
  eye=V(-1.21-.96*k,.163+.052*k+.475*g,12.893-.509*k)
  aim=V(-.205,.144+.32*g+.298*g*g,12.214-.132*k);fov=27+g*11;iris=3.3
 }else if(t<13.6){
  const k=(t-9.1)/4.5
  eye=V(2.21+.139*k,.59+.81*k,8.246+3.205*k)
  aim=pt(0,1.113,-.32+.605*k);fov=38+24*Math.sin(pi*k)
 }else if(t<16.75){
  eye=pt(.047,1.91,.927);aim=pt(.07+Math.sin((t-13.6)*1.22)*.318,1.223,-3.146);fov=76;iris=.4
 }else if(t<21.48){
  let k=(t-16.75)/4.73
  eye=V(-1.962+1.963*k,7.243-.92*k,5.97-5.124*k)
  aim=pt(.37,2.16,-.538);fov=59-5*k
 }else if(t<24.32){
  let k=(t-21.48)/2.84
  eye=V(4.852-k*.77,2.78+.73*k,s.z+4.39)
  aim=pt(-.17,1.496+.605*k,-1.24);fov=42
 }else if(t<28.61){
  let k=(t-24.32)/4.29
  eye=V(-.421-.47*k,.946+.11*k,-9.42-1.44*k)
  aim=pt(0,.957+s.h*.75,-.628);fov=44+6*k
 }else if(t<31.87){
  let k=(t-28.61)/3.26
  eye=V(7.233-.724*k,2.512+.214*k,-11.16+.896*k)
  aim=pt(0,2.327,-.787);fov=41
 }else if(t<36.76){
  let k=(t-31.87)/4.89
  eye=V(1.726-.511*k,2.057+.192*k,-10.998+.396*k)
  aim=V(2.46,2.089,-11.506+.136*k);fov=37+9*k;iris=3
 }else {
  let k=(t-36.76)/3.24
  eye=V(-1.61-.95*k,2.53+.91*k,-7.94-.06*k)
  aim=V(2.852,1.84,-10.14+1.31*k);fov=44+9*k
 }
 focus=eye.distanceTo(aim)
 let j=.0014+.00082*Math.abs(s.v)
 eye.x+=j*Math.sin(t*10.43);eye.y+=j*(Math.sin(t*5.29)+.35*Math.sin(t*33.5))
 aim.y+=j*Math.sin(t*7.55)
 cam.position.copy(eye);cam.lookAt(aim);cam.rotateZ(roll);cam.fov=fov
 return [focus,iris]
}
