// Follow every rendered position at 60 Hz. Keep deliberate C cuts separate.
import fs from 'node:fs'
import * as T from 'three'
import {gameCamera} from '../../src/camera'
import {state,step,time} from '../../src/sim'
import {openPose,overture,firstTicks} from '../../src/opening'
for(const folder of process.argv.slice(2)){
 const {keys,view}=JSON.parse(fs.readFileSync(folder+'/keys.json','utf8'))
 const g=state(),root=new T.Group(),camera=new T.PerspectiveCamera(48,16/9,.12,8600)
 const frame=gameCamera(camera,{root,eye:new T.Vector3(0,6.14,-3.86)},new URLSearchParams())
 const p=new T.Vector3(),q=new T.Quaternion()
 const frames=[],cuts=[]
 let i=0,yaw=0,pitch=0,lens=0,last=false
 for(let n=-firstTicks;n<=keys.length;n++){
  if(n>0){
    while(i<view.length&&view[i][0]<n){yaw=view[i][1];pitch=view[i++][2]}
    step(g,keys[n-1])
  }
  const scene=n<0?overture((n+firstTicks)/60):g
  const t=time(scene)
  root.position.set(scene.x,.17*Math.sin(1.8*t)+scene.boost*.82,-scene.s)
  root.rotation.set(.012*Math.sin(t*1.4),-scene.a,-scene.spin*.17+.014*Math.sin(t),'YXZ')
  if(n<0)openPose(scene,root,camera)
  else frame(scene,yaw,pitch,'play')
  if(n> -firstTicks){
    const sample={n,s:g.s,cam:g.cam,yaw,pitch,m:q.angleTo(camera.quaternion)*180/Math.PI,
       d:p.distanceTo(camera.position),f:Math.abs(lens-camera.fov)}
    if(last!==g.cam)cuts.push(n+firstTicks)
    else frames.push(sample)
  }
  p.copy(camera.position);q.copy(camera.quaternion);lens=camera.fov;last=g.cam
 }
 function metrics(from:number,to:number){
   const strip=frames.filter(k=>k.n>=from&&k.n<to)
   return Object.fromEntries(['m','d','f'].map(k=>{
     const order=[...strip].sort((a,b)=>b[k]-a[k])
     return [k,{max:order[0][k],p999:order[Math.floor(.001*order.length)][k],n:order[0].n}]
   }))
 }
 const result={cuts,transfer:frames.find(k=>!k.n),opening:metrics(-firstTicks,0),helm:metrics(0,keys.length+1),end:metrics(keys.length-780,keys.length+1)}
 fs.writeFileSync(folder+'/continuity.json',JSON.stringify(result,null,2))
 console.log(folder,result.cuts,'helm',result.helm,'end',result.end,'transfer',result.transfer)
}
