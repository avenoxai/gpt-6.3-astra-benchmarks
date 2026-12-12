import * as T from './three.module.js'
import {V,PI} from './form.js'
const rad=PI/180
// Time-parametrized cubic Hermite tracks. The path is expressed in the floating show's frame.
function curve(a,t){
 let i=0;while(i<a.length-2&&t>a[i+1][0])i++
 let A=a[Math.max(i-1,0)],B=a[i],C=a[i+1],D=a[Math.min(i+2,a.length-1)],d=C[0]-B[0],x=Math.max(0,Math.min(1,(t-B[0])/d))
 return B.slice(1).map((b,j)=>{j++;return b+(C[j]-b)*x*x*(3-2*x)+d*x*(1-x)*((1-x)*(C[j]-A[j])/(C[0]-A[0])-x*(D[j]-b)/(D[0]-B[0]))})
}
const flight=[
 [-1,-291,28,1375,3],[0,-280,26,1310,12],[2.9,-238,18,1116,23],[6,-202,38,907,-28],[8,-160,66,761,-41],[11,-105,74,555,8],[14,-81,47,385,24],[17,-69,34,257,8],[19.5,-61,36,155,-8],[22,-60,39,39,6],[25,-77,42,-107,26],[27,-104,56,-190,33],[30,-169,92,-280,49],[33,-254,147,-337,11],[36,-348,192,-351,-18],[38,-416,225,-346,-29],[40,-483,255,-352,-37],[41,-515,269,-360,-25]]
const chase=[ // camera azimuth, elevation, radius, lens, focus displacement, roll
 [0,18,13,20.2,30,0,.47,-.18,-4],
 [2.7,36,7,21.9,30,.5,.55,-.28,3],
 [5.9,84,6,25.3,29,0,.26,-.69,-2],
 [7.8,113,12,24.9,32,0,.04,-1,-6],
 [10.6,55,24,23,32,0,1,-1,-1],
 [13,6,13,22.4,34,2.4,1.22,-1.2,4],
 [16.8,-4,10,24,36,4.5,1.26,-1.9,2],
 [18.35,-13,9,24,37,5.81,.97,-3.1,0],[20.8,-26,9,27,39,9,.47,-3.9,-4]]
const deck=[ // xyz & point of interest
 [17.9,-66,41,228,-24,25,141,40,-3],[19.3,-36,38,179,-2,23,123,41,-3],
 [20.45,-6,32,143,13,21,113,42,1],
 [21.93,1,29.1,114,16.6,21.43,98,43,3],
 [23.35,2.04,24.8,91,16.53,21.6,80,44,0],
 [24.93,1.37,25.8,69,16,21.5,55,45,-2],[25.95,.3,29.5,53,18,21.4,47,43,-2],
 [26.8,-.3,32.1,42,18,21.8,48,42,-4]]
const rise=[
 [26.8,-112,8,24.3,30,1,.1,.27,1],
 [28.5,-123,13.8,23,32,1.6,-.37,.77,5],
 [30.5,-138,22,24,35,1.22,.19,-.58,7],
 [33,-148,26,28,32,1.52,1.27,-.28,4],
 [36,-143.8,24,32.5,28,2.98,2.28,-1.86,-3],
 [40,-137.1,26.3,39,26,3.79,2.18,-2.54,-4]]
export function pose(t,ship,hero,camera,play){
 const theta=(20-t)*.0092
 ship.position.set(953*(1-Math.cos(theta)),.18*Math.sin(.726*t),953*Math.sin(theta))
 ship.rotation.set(.00195*Math.sin(.75*t),theta,.0039*Math.cos(t*.58),'YXZ')
 function where(t){
 let [x,y,z]=curve(flight,t)
 return V(x,y,z).applyAxisAngle(V(0,1,0),theta).add(ship.position)
 }
 let pos=where(t),diff=where(t+.013).sub(where(t-.013))
 let roll=curve(flight,t)[3]*rad,yaw=Math.atan2(-diff.x,-diff.z),pitch=Math.atan2(diff.y,Math.hypot(diff.x,diff.z))
 if(play){pos.copy(play.pos);roll=play.roll;yaw=play.yaw;pitch=play.pitch}
 hero.position.copy(pos);hero.rotation.set(pitch+.03,yaw,roll,'YXZ')
 let eye,aim,bank,lens
 if(play?.cam===3||(!play&&t>=17.9&&t<26.8)){
 let [x,y,z,u,v,w,f,h]=curve(deck,play?21.8+3*Math.sin(t*.38):t)
 eye=V(x,y,z).applyQuaternion(ship.quaternion).add(ship.position)
 aim=V(u,v,w).applyQuaternion(ship.quaternion).add(ship.position)
 bank=h;lens=f
 if(!play&&t<20.45){
 let [a,e,r,l,s,j,k,b]=curve(chase,t)
 a=a*rad+yaw;e*=rad
 const ease=T.MathUtils.smootherstep(t,17.9,20.45)
 let eye1=pos.clone().add(V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(r))
 let aim1=pos.clone().add(V(s,j,k).applyAxisAngle(V(0,1,0),yaw))
 let look=aim1.sub(eye1).normalize().lerp(aim.sub(eye).normalize(),ease)
 eye=eye1.lerp(eye,ease);aim=eye.clone().add(look)
 bank=b+(h-b)*ease;lens=l+(f-l)*ease
 }
 }else{
 let [a,e,r,f,x,y,z,h]=play?(play.cam===2?[138,10,22,34,0,.31,0,0]:play.cam===1?[59,16,24,31,0,.74,-.8,1]:[0,12,22.7,36,0,1.58,-1,0]):curve(t<19?chase:rise,t)
 let angle=a*rad+(t<19||play?yaw:theta)
 e*=rad
 eye=pos.clone().add(V(Math.sin(angle)*Math.cos(e),Math.sin(e),Math.cos(angle)*Math.cos(e)).multiplyScalar(r))
 aim=pos.clone().add(V(x,y,z).applyAxisAngle(V(0,1,0),t<19||play?yaw:theta))
 bank=h;lens=f
 }
 camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim)
 camera.rotateZ(bank*rad);camera.fov=lens;camera.updateProjectionMatrix()
}
