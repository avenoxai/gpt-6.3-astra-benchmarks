import * as T from 'three'
import {clip,smooth} from './route'
import {state,time,type State,DT} from './sim'
import {boomUp} from './shoulder'
import {teaAt,ticks} from './tea'
export const firstTicks=750
export const duration=firstTicks/60
export function overture(seconds=0){
 const g=state()
 g.n=Math.min(0,Math.round(seconds*60)-firstTicks)
 introEvents(g)
 return g
}
export function introEvents(g:State){
 const n=firstTicks+g.n
 g.cue=''
 if(n>=125){
  g.horn=(125-firstTicks)*DT;g.hx=g.hs=0
 }
 if(ticks.some(t=>Math.round(t*60)===n))g.cue='spoon'
 if(n===125)g.cue='horn'
 if(n===266)g.cue='chime'
 if(n===343)g.cue='seagull'
}
type Key=[number,number,number,number,number,number,number,number,number]
const macro=(t:number,x:number,y:number,z:number,y2:number,fov:number,x2=0,z2=0):Key=>
 [t,teaAt.x+x,teaAt.y+y,teaAt.z+z,teaAt.x+x2,teaAt.y+y2,teaAt.z+z2,fov,.014]
const route:Key[]=[
 macro(0,.09,.153,.009,.0965,27.7),
 macro(.58,.085,.156,.008,.0967,27.3),
 macro(1.15,.078,.159,.003,.0967,27),
 macro(1.59,.107,.177,-.004,.092,30),
 macro(2.27,.222,.171,-.026,.073,38),
 macro(2.68,.262,.163,-.044,.071,38),
 macro(2.95,.275,.178,-.046,.085,40,-.012),
 [3.29,-1.122,5.809,-5.283,-1.58,5.771,-5.388,44,.021],
 [3.76,-1.27,5.95,-5.159,-3.52,6.48,-5.37,50,.035],
 [4.06,-1.755,6.04,-5.093,-7.52,7.68,-5.86,54,.04],
 [4.4,-2.61,6.38,-4.66,-9.36,8.45,-6.82,58,.052],
 [4.94,-3.58,6.82,-2.74,-8.99,7.52,-11.75,63,.06],
 [5.47,-3.96,6.94,2.68,-6.8,6.25,-12.4,66,.07],
 [6.12,-4.07,5.72,9.17,-3.1,5.68,-8.37,66,.07],
 [6.59,-2.41,3.85,15.66,1.68,4.4,-5.38,64,.08],
 [6.95,.71,2.18,19.37,.26,4.38,.42,61,.10],
 [7.26,4.71,1.62,21.01,.82,4.56,1.6,59,.1],
 [7.98,17.9,2.82,17.63,-.27,4.64,1.18,52,.12],
 [8.74,24.1,12.62,11.45,1.5,1.86,.11,54,.12],
 [9.55,20.7,26.8,7.63,4.1,-2.29,-.81,54,.12],
 [10.16,15.75,31.71,11.82,3.71,-2.63,-2.,53,.12],
 [10.9,10,25.75,22.6,1.56,-.54,-3.57,52,.12],
 [11.71,8.36,14.97,29.7,1.48,2.15,-5.43,51,.12],
 [12.5,9.4,10.22,31.6,1.645,3.6,-6.5,50,.12]
]
const [,hx,hy,hz]=route[route.length-1]
const handover=boomUp(new T.Vector3(),0,hy,Math.hypot(hx,hy-4.3,hz),1)
// Non-uniform, slope-limited Hermite: a macro lens path and a fly-over cannot use the same tangent length.
export function interpolate(track:number[][],t:number){
 const n=track.length
 const index=track.findIndex(f=>f[0]>=t)
 if(index===0)return track[0].slice(1)
 if(index<0)return track[n-1].slice(1)
 const a=track[index-1],b=track[index],h=b[0]-a[0],q=clip((t-a[0])/h)
 const tangent=(i:number,j:number)=>{
  if(i===0||i===n-1)return 0
  const p=track[i-1],v=track[i],r=track[i+1]
  const l=(v[j]-p[j])/(v[0]-p[0]),u=(r[j]-v[j])/(r[0]-v[0])
  if(l*u<=0)return 0
  return 2*l*u/(l+u)
 }
 return a.slice(1).map((from,i)=>{
  const j=i+1,m=tangent(index-1,j),k=tangent(index,j)
  return from+(b[j]-from)*q*q*(3-2*q)+h*q*(1-q)*((1-q)*m-q*k)
 })
}
export function localShot(root:T.Object3D,key:number[],camera:T.PerspectiveCamera){
 const [x,y,z,tx,ty,tz,fov,near]=key
 camera.position.set(x,y,z)
 camera.fov=fov;camera.near=near
 camera.up.set(0,1,0);camera.lookAt(tx,ty,tz)
 camera.quaternion.premultiply(root.quaternion)
 root.localToWorld(camera.position)
 camera.updateProjectionMatrix()
 return [...camera.position.toArray(),...camera.quaternion.toArray(),fov,near]
}
const axes=route.map(([t,x,y,z,a,b,c,fov,near])=>{
 const yaw=Math.atan2(a-x,z-c)
 const slope=Math.atan2(b-y,Math.hypot(a-x,z-c))
 return [t,x,y,z,yaw,slope,fov,near]
})
export function openPose(g:State,root:T.Group,camera:T.PerspectiveCamera){
 const sec=duration+time(g)
 const key=interpolate(route,sec)
 const [_,x,y,z,yaw,slope]=[sec,...interpolate(axes,sec)]
 if(sec>3.16){
  const w=smooth(3.16,3.27,sec),d=Math.hypot(key[3]-x,key[4]-y,key[5]-z)
  const h=d*Math.cos(slope)
  const point=[x+h*Math.sin(yaw),y+d*Math.sin(slope),z-h*Math.cos(yaw)]
  for(let i=0;i<3;i++)key[3+i]+=w*(point[i]-key[3+i])
 }
 return stabilizedPose(key,root,camera,smooth(4.2,6.8,sec),smooth(10.7,duration,sec))
}
function stabilizedPose(key:number[],root:T.Group,camera:T.PerspectiveCamera,stabilized:number,settle=0){
 const [x,y,z,tx,ty,tz,fov,near]=key
 const pos=new T.Vector3(x,y,z),aim=new T.Vector3(tx,ty,tz)
 const top=new T.Vector3(0,1,0).lerp(handover,settle).normalize()
 camera.position.copy(root.localToWorld(pos.clone()).lerp(pos,stabilized))
 camera.up.copy(top).applyQuaternion(root.quaternion).lerp(top,stabilized).normalize()
 camera.lookAt(root.localToWorld(aim.clone()).lerp(aim,stabilized))
 camera.fov=fov;camera.near=near;camera.updateProjectionMatrix()
 return [...camera.position.toArray(),...camera.quaternion.toArray(),fov,near]
}

// A second lens path on the same twelve and a half seconds, for the film.
// Both silhouettes subtend 29 degrees at frame 125. The handle and the fore hinge break the circle.
const teaShot:Key[]=[
 macro(0,.09,.153,.009,.0965,27.7),
 macro(.61,.085,.156,.008,.0967,27.3),
 macro(1.16,.075,.161,.003,.0967,27),
 macro(1.51,.063,.174,.001,.0967,29),
 macro(1.96,.013,.203,.00017,.0967,35.27),
 macro(125/60,.0045,.2052,.00003,.0965,36),
 macro(2.26,.002,.207,0,.0965,37.4)
]
const brassShot:Key[]=[
 [1.94,4.058,1.28,-1.32,3.11,1.28,-1.32,36,.04],
 [125/60,4.092,1.28,-1.32,3.11,1.28,-1.32,36,.04],
 [2.45,4.246,1.315,-1.28,3.11,1.28,-1.32,39,.04],
 [2.91,5.072,1.47,-1.062,3.11,1.294,-1.354,43,.064],
 [3.47,7.79,2.64,.28,2.96,1.78,-1.62,47,.072],
 [4.15,12.78,4.29,4.25,2.06,3.56,-1.81,49,.083],
 [4.77,16.55,4.16,9.06,1.36,4.78,-1.92,51,.094],
 [5.58,17.95,2.73,13.45,.82,4.79,-1.1,52,.10],
 [6.31,17.47,1.06,14.74,.2,4.86,0,55,.092],
 [6.81,17.34,.69,15.46,.12,4.91,0,55,.092],
 [7.38,18.48,1.43,16.68,-.24,4.53,1.14,54,.10],
 [7.96,20.67,3.24,16.53,-.27,4.64,1.18,52,.12],
 [8.74,24.1,12.62,11.45,1.5,1.86,.11,54,.12],
 [9.55,20.7,26.8,7.63,4.1,-2.29,-.81,54,.12],
 [10.16,15.75,31.71,11.82,3.71,-2.63,-2.,53,.12],
 [10.9,10,25.75,22.6,1.56,-.54,-3.57,52,.12],
 [11.71,8.36,14.97,29.7,1.48,2.15,-5.43,51,.12],
 [12.5,9.4,10.22,31.6,1.645,3.6,-6.5,50,.12]
]
export function filmPose(g:State,root:T.Group,camera:T.PerspectiveCamera){
 const sec=duration+time(g)
 const path=g.n<-625?teaShot:brassShot
 return stabilizedPose(interpolate(path,sec),root,camera,smooth(2.51,4.35,sec))
}
