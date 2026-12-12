import * as T from 'three'
import {District} from '../../city/stone'
import {clip} from '../../route'

const V=T.Vector3,M=T.Matrix4
const {sin,cos}=Math
const cloth=0xb34122,cap=0x272c37,beard=0x402d25,face=0xbd7346
const oval=new T.SphereGeometry(.5,8,5)

// Each blade, sleeve and cuff belongs to a rigid part. Repose this single
// small dynamic batch in boat space from its bind pose on every sample.
export function rower(){
 const a=new District('Kürek',317)
 const parts:{from:number,to:number,m:T.Matrix4}[]=[]
 function part(build:()=>void){
  const from=a.masses.xyz.length/3
  build()
  const m=new M()
  parts.push({from,to:a.masses.xyz.length/3,m})
  return m
 }
 part(()=>{
  a.stamp(oval,cap,0,.87,-.72,.447,.293,.437)
  for(const sign of [-1,1]){
   a.rail(cap,[sign*.116,.914,-.698],[sign*.176,1.029,-.293],.176)
   a.rail(cap,[sign*.176,1.029,-.293],[sign*.211,.57,-.061],.133)
   a.stamp(oval,0x201c1c,sign*.208,.59,-.018,.145,.152,.245)
  }
 })
 const body=part(()=>{
  a.frustum(cloth,0,.231,0,.408,.487,.291,1.12)
  a.stamp(oval,cloth,0,.463,.028,.542,.186,.353)
  a.stamp(oval,0xd49542,0,.528,.034,.416,.115,.34)
  a.rail(0x743729,[-.023,.032,.151],[-.023,.489,.184],.019)
  for(let i=0;i<4;i++)a.stamp(oval,0xcd9156,-.025,.164+i*.087,.167+i*.009,.026,.027,.026)
 })
 const head=part(()=>{
  a.stamp(oval,beard,0,.658,.052,.245,.345,.277)
  a.stamp(oval,face,0,.673,.117,.225,.218,.235)
  a.stamp(oval,face,0,.649,.231,.058,.076,.062)
  a.stamp(oval,cap,0,.769,.082,.306,.159,.333)
  a.stamp(oval,cap,0,.734,.186,.292,.043,.28)
  for(const side of [-1,1]){
   a.stamp(oval,face,side*.123,.665,.06,.048,.081,.05)
   a.stamp(oval,cap,side*.052,.685,.218,.029,.024,.019)
  }
 })
 const limbs=[-1,1].map(side=>{
  const pivot=new V(side*1.182,1.095,.135)
  const blade=part(()=>{
   a.box(0xcd9156,side*.68,0,0,3.46,.066,.062)
   a.stamp(oval,0xe2b873,side*2.291,0,0,1.05,.239,.066)
   a.box(0x397a72,side*2.517,0,0,.112,.22,.071)
   a.box(0x422719,0,0,0,.236,.081,.081)
   a.box(0xeee1a8,-side*.95,0,0,.218,.082,.079)
  })
  const upper=part(()=>a.stamp(oval,cloth,0,0,0,.17,.163,1.24))
  const lower=part(()=>{
   a.stamp(oval,cloth,0,0,0,.14,.152,1.19)
   a.stamp(oval,face,0,0,.5,.091,.113,.432)
   a.frustum(0xd49542,0,0,.27,.125,.084,.156,1,8)
  })
  return {side,pivot,blade,upper,lower}
 })
 const geometry=a.masses.build()
 const {position,normal}=geometry.attributes
 const vertices=position.clone(),normals=normal.clone()
 for(const attr of [position,normal])if(attr instanceof T.BufferAttribute)attr.setUsage(T.DynamicDrawUsage)
 geometry.boundingSphere=new T.Sphere(new V(0,1,0),4.4)
 const tmp=new V(),elbow=new V(),shoulder=new V(),grip=new V()
 const pole=new V(),axis=new V(),normalMatrix=new T.Matrix3()
 const forward=new V(0,0,1),rot=new T.Quaternion(),euler=new T.Euler()
 function arm(m:T.Matrix4,p:T.Vector3,q:T.Vector3){
  const l=tmp.subVectors(q,p).length()
  rot.setFromUnitVectors(forward,tmp.multiplyScalar(1/l))
  m.makeRotationFromQuaternion(rot).scale(tmp.set(1,1,l)).setPosition(tmp.lerpVectors(p,q,.5))
 }
 return {geometry,stroke:(phase:number,drive:number,wave:{left:number,right:number})=>{
  // Power: the blades enter at the bow and run aft as the hands come in.
  const angle=.318*sin(phase)*drive+.026*sin(phase*.7)
  const drop=.292+(.271*cos(phase)+.063)*drive
  body.makeRotationX(.235-.334*sin(phase)*drive+.026*sin(phase*.52)).setPosition(0,.899,-.628)
  head.makeRotationY(.42*sin(phase*.252)+.11*sin(phase*.87)).premultiply(body)
  for(const {side,pivot,blade,upper,lower} of limbs){
   const tide=side===1?wave.right:wave.left
   const pitch=drop-.136*Math.tanh(tide*1.91)*(.46+.54*drive)
   blade.makeRotationFromEuler(euler.set(0,-side*angle,-side*pitch,'YXZ')).setPosition(pivot)
   grip.set(-side*.974,0,0).applyMatrix4(blade)
   shoulder.set(side*.215,.441,.036).applyMatrix4(body)
   elbow.lerpVectors(shoulder,grip,.5)
   const reach=clip(.426**2-.25*shoulder.distanceToSquared(grip),.002,.3)**.5
   axis.subVectors(grip,shoulder).normalize()
   pole.set(side*.72,-.8,-.21)
   pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   elbow.addScaledVector(pole,reach)
   arm(upper,shoulder,elbow);arm(lower,elbow,grip)
  }
  for(const {from,to,m} of parts){
   normalMatrix.getNormalMatrix(m)
   for(let i=from;i<to;i++){
    tmp.fromBufferAttribute(vertices,i).applyMatrix4(m)
    position.setXYZ(i,tmp.x,tmp.y,tmp.z)
    tmp.fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize()
    normal.setXYZ(i,tmp.x,tmp.y,tmp.z)
   }
  }
  position.needsUpdate=normal.needsUpdate=true
 }}
}
