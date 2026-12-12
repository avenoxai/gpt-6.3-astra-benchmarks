import * as T from 'three'
import {sin,cos} from '../blocks'
import {smooth} from '../../route'
import {Actor} from './workshop'

const ginger=0xda803c,cream=0xffe8c4,tawny=0x924027,rose=0xca7057,ink=0x302526
const white=new T.Color(cream),copper=new T.Color(ginger),chestnut=new T.Color(tawny)
const egg=new T.SphereGeometry(.5,28,20)
const eye=new T.SphereGeometry(.5,14,10)
const ear=new T.ConeGeometry(.5,1,7).rotateY(Math.PI/7)

// Pigmentation belongs to the coat, including the brow and darker cheek stripes.
function coat(a:Actor,x:number,y:number,z:number,w:number,h:number,d:number,kind:number,rx=0){
  const p=egg.getAttribute('position'),draft=new T.Color(),base=a.masses.rgb.length
  a.stamp(egg,ginger,x,y,z,w,h,d,0,0,0,0,rx)
  for(let i=0;i<p.count;i++){
    const u=Math.abs(p.getX(i)),v=p.getY(i),q=p.getZ(i)
    const blaze=kind===1?Math.max(.089-.157*v-u,-v-.011-.66*u*u):.206-u-.168*v
    const light=smooth(-.045,.023,blaze)*smooth(-.24,.28,q)
    const stripe=kind===1?
      (v>.07?sin(35*u+2.8*v):cos(46*v+3*q)):
      sin(33*v+6*q*q+3*u)
    const dark=.82*smooth(.25,.94,stripe)*smooth(.06,.25,u)*smooth(.405,.221,q)
    draft.copy(copper).lerp(chestnut,dark).lerp(white,light)
    draft.multiplyScalar(.926+.128*v).toArray(a.masses.rgb,base+3*i)
  }
}

// Ring cuts share one continuous skin so the tail cannot separate while flexing.
function tail(a:Actor,rest:T.Bone){
  const guide=new T.CatmullRomCurve3([
    [.052,.051,-.076],[.151,.023,-.084],[.249,.005,-.061],
    [.295,-.043,-.047],[.317,-.12,-.05],[.323,-.197,-.059],
    [.311,-.241,-.065],[.292,-.255,-.067]
  ].map(q=>new T.Vector3(...q)))
  const tube=new T.TubeGeometry(guide,36,.023,12,false)
  const p=tube.getAttribute('position'),c=new T.Vector3(),v=new T.Vector3()
  const base=a.masses.xyz.length/3
  a.joint(rest,0,0,0)
  for(let ring=0;ring<=36;ring++){
    const u=ring/36
    guide.getPointAt(u,c)
    const diameter=(1-.261*u)*(1-.953*smooth(.935,1,u))
    for(let j=0;j<=12;j++){
      const at=ring*13+j
      v.fromBufferAttribute(p,at).sub(c).multiplyScalar(diameter).add(c)
      p.setXYZ(at,v.x,v.y,v.z)
    }
  }
  a.stamp(tube,ginger,0,0,0,1,1,1)
  for(let k=0;k<p.count;k++){
    const row=Math.floor(k/13)
    const color=row>31?white:row>8&&row%6>=3?chestnut:copper
    color.toArray(a.masses.rgb,3*(base+k))
  }
  let prev=rest
  const tip:T.Bone[]=[]
  const offset=new T.Vector3()
  for(let row=17;row<35;row+=3){
    guide.getPointAt(row/36,c)
    const joint=a.joint(prev,c.x-offset.x,c.y-offset.y,c.z-offset.z,base+row*13)
    offset.copy(c)
    tip.push(joint)
    prev=joint
  }
  tube.dispose()
  return tip
}

export function cat(mat:T.Material){
  const a=new Actor('İki Balık • Tekir')
  const rest=a.joint(null,0,0,0)
  coat(a,0,.152,-.023,.201,.309,.269,0,.321)
  coat(a,0,.232,.031,.162,.224,.161,0,.289)
  a.round(cream,0,.201,.064,.13,.202,.109,0,.235)
  for(const side of [-1,1]){
    coat(a,.052*side,.084,-.038,.126,.162,.194,0)
    a.round(cream,.076*side,.033,.006,.066,.053,.137)
    a.tube(cream,.034*side,.031,.113,.049*side,.196,.078,.049)
    a.round(cream,.036*side,.023,.124,.057,.046,.074)
  }
  const head=a.joint(rest,0,.343,.064)
  coat(a,0,0,0,.207,.171,.187,1)
  a.round(cream,0,-.046,.04,.143,.086,.111)
  for(const k of [-1,1]){
    a.stamp(ear,ginger,k*.065,.073,-.007,.092,.118,.084,0,0,0,-k*.29)
    a.stamp(ear,rose,k*.069,.081,.007,.062,.084,.052,0,0,0,-k*.29,.01)
    a.stamp(eye,ink,k*.037,.008,.084,.042,.035,.019,k*.369,0,0,.14*k)
    a.stamp(eye,0xb2b35d,k*.038,.008,.086,.034,.03,.019,k*.369,.105)
    a.stamp(eye,ink,k*.039,.008,.093,.014,.028,.007,k*.369)
    a.round(cream,k*.038+.004,.014,.097,.008,.009,.008,0,0,.36)
    a.round(cream,k*.022,-.027,.091,.056,.051,.047)
    for(const q of [-1,0,1])a.tube(cream,k*.027,-.026,.107,k*.108,-.024+q*.015,.121,.00135)
  }
  a.round(rose,0,-.018,.113,.024,.015,.016)
  const tip=tail(a,rest)
  const figure=a.skin(mat)
  figure.position.set(-4.35,3.747,12)
  figure.rotation.y=1.236
  return {figure,move:(t:number)=>{
    head.rotation.set(-.137+.12*sin(t*1.299),.079+.573*sin(t*1.352-1.533),.076*cos(t*3.177))
    for(let i=0;i<tip.length;i++){
      tip[i].rotation.z=.084*cos(t*3.261-i*.498)
      tip[i].rotation.x=.135*sin(t*3.305-i*.603)
    }
  }}
}
