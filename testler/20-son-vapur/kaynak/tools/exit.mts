import * as T from 'three'
import {gameCamera} from '../src/camera'
import {state,step,time,K} from '../src/sim'
import {adult,young} from '../src/whale/motion'
import {looks} from '../src/light'
import fs from 'node:fs'
const source='qa/r4/lab-g/tide-inner-8.json',root=process.argv[2]||'qa/r7/direction'
fs.mkdirSync(root,{recursive:true})
const {keys}=JSON.parse(fs.readFileSync(source,'utf8'))
const sun=new T.Vector3(...looks.indigo.sun).normalize()
sun.y-=.144;sun.normalize()
const tangent=new T.Vector3().crossVectors(sun,new T.Vector3(0,1,0)).normalize()
const point=new T.Vector3()
const {sin,cos,abs,hypot}=Math
const report=[]
for(const which of (process.argv[3]?.split(',')||['start','west','east','high'])){
 for(const gas of [0,1]){
  const g=state(),camera=new T.PerspectiveCamera(47,16/9,.12,8600),root=new T.Object3D()
  const pose=gameCamera(camera,{root,eye:new T.Vector3()},new URLSearchParams('mother='+which))
  const prior=new T.Quaternion(),last=new T.Vector3()
  let moon=0,ship=0,child=0,spin=0,full=0,best=1e5,peak=0,peakAt=0
  function xy(x:number,y:number,z:number){
   point.set(x,y,z).project(camera)
   return [point.x*960,point.y*540]
  }
  for(const k of keys){
   step(g,gas&&g.mother>=0?K.up:k)
   if(g.mother<0)continue
   const age=time(g)-g.mother
   pose(g,0,0,'play')
   camera.updateMatrixWorld()
   const dir=camera.position.clone().addScaledVector(sun,1000).addScaledVector(tangent,45)
   const px=xy(dir.x,dir.y,dir.z)
   best=Math.min(best,960-px[0])
   if(px[0]>960)moon++
   if(age>0){
    spin=Math.max(spin,prior.angleTo(camera.quaternion)*60*180/Math.PI)
    const speed=camera.position.distanceTo(last)*60
    if(speed>peak){peak=speed;peakAt=age}
   }
   prior.copy(camera.quaternion);last.copy(camera.position)
   const calf=young(g)
   const cc=xy(calf.x,calf.y,calf.z)
   if(abs(cc[0])>910||abs(cc[1])>504)child++
   let out=0
   for(const h of [0,5,10.1])for(const t of [-11,0,11]){
    const a=xy(g.x+t*sin(g.a),h,-g.s-t*cos(g.a))
    if(abs(a[0])>950||abs(a[1])>536)out++
   }
   if(out)ship++
   if(age>=1.25&&age<=5.5){
    const mom=adult(g)
    const a=xy(mom.x,mom.y,mom.z),b=xy(g.x,11.4,-g.s)
    if(a[1]>b[1]+34||abs(a[0]-b[0])>250)full++
   }
  }
  const rec={which,gas,moon,best:Math.round(best),ship,child,peak:peak.toFixed(2),peakAt:peakAt.toFixed(2),spin:spin.toFixed(2),clear:full}
  report.push(rec)
 }
}
console.table(report)
fs.writeFileSync(root+'/track.json',JSON.stringify(report,null,2))
