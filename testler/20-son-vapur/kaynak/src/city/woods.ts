import * as T from 'three'
import {District} from './stone'
import {random} from '../route'

const {PI,cos,sin}=Math
const leaves=[0x355547,0x3b583e,0x4a5346,0x516440,0x2b494b,0x475547,0x74723c]
const asphalt=[0x50474a,0x493e42,0x453f45,0x514c50,0x484a53]
const weed=new T.IcosahedronGeometry(.53)
const shard=new T.DodecahedronGeometry(.51)

function foliage(spire:boolean){
  const g=new T.SphereGeometry(.5,7,spire?8:6)
  const p=g.getAttribute('position')
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=Math.atan2(x,z)
    const roll=1+.14*sin(3*t+17*y)+.072*cos(2*t-44*y)
    const k=spire?1.09-y*.98:1
    p.setXYZ(i,roll*k*x+.12*y,(1+.21*sin(6*x-9*z))*y,roll*k*z+.076*cos(8*y))
  }
  g.computeVertexNormals()
  return g
}
const point=foliage(true),crown=foliage(false)

export function tree(a:District,x:number,y:number,z:number,h:number,spire:boolean,offset:number){
  const r=random(offset),pick=()=>leaves[Math.floor(r()*leaves.length)]
  a.frustum(0x42352d,x,y+h*.22,z,.048*h,.832*h,h*.048,.42,5)
  if(spire){
    const angle=r()*PI
    a.stamp(point,0x243e35,x,y+h*.589,z,h*.21,h*.882,h*.19,angle,0,3,r()*.085-.042)
    for(let j=0;j<6;j++){
      const k=j*2.378+angle,t=.36+.065*j,w=.141-.007*j
      a.stamp(weed,j%2?0x324d3d:0x334636,x+.068*h*sin(k),y+t*h,z+.07*h*cos(k),w*h,h*.268,w*h,k,0,3,.23*r()-.11)
    }
    return
  }
  const radius=h*(.49+r()*.23)
  const height=h*(.39+r()*.23)
  const angle=r()*PI
  a.stamp(crown,pick(),x,y+.615*h,z,radius,height,radius,angle,0,3,r()*.43-.21)
  for(let j=0;j<5;j++){
    const th=j*2.39996+angle,rad=radius*(.25+.23*r())
    const px=x+rad*sin(th),pz=z+rad*cos(th)
    const yy=y+h*(.54+.25*r())
    const w=(.42+.31*r())*radius
    if(j<3)a.rail(0x4b372d,[x,y+h*.26,z],[px,yy,pz],h*.024)
    a.stamp(weed,pick(),px,yy,pz,w,h*(.24+.109*r()),w*.85,th,0,3,r()*.4-.2)
    if(j%2)a.stamp(weed,pick(),px+.16*w,yy+.1*h,pz+.14*w,w*.85,.17*h,.59*w,th,0,3)
  }
}

// An eroded, offset ridge rather than a flat cap. The same height function
// determines the surface mesh and the footing of each trunk.
export function promontory(a:District,R:number,h:number,seed:number,signal:boolean){
  const r=random(seed)
  const theta=r()*2*PI
  const pick=()=>asphalt[Math.floor(r()*asphalt.length)]
  const sx=R*.943,sz=R*.785
  const at=(q:number,t:number)=> {
    const swing=sin(t-theta)
    const top=.16+(1-q*q)*(.72+.39*q*swing)+q*.09*sin(3*t+theta)+.05*q*sin(19*q+t)
    return [sx*q*cos(t)+sx*.11*(1-q)*sin(theta),top*h,sz*q*sin(t)+sz*.15*(1-q)*cos(theta)]
  }
  const xyz:number[]=[],indices:number[]=[]
  const slices=29,rings=9
  for(let i=0;i<=rings;i++)for(let j=0;j<slices;j++){
    const [x,y,z]=at(i/rings,2*PI*j/slices)
    xyz.push(x/(2*sx),y/h-.5,z/(2*sz))
    const first=i*slices+j,next=i*slices+(j+1)%slices
    if(i>0)indices.push(first-slices,first,next,next,next-slices,first-slices)
  }
  // Front faces point skyward.
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setIndex(indices.reverse())
  g.computeVertexNormals()
  a.stamp(g,0x515846,0,h/2,0,2*sx,h,2*sz,0,0,3)
  // Break the coast with separate basalt fins and two shallow, rocky beaches.
  for(let j=0;j<36;j++){
    const th=j*PI/18
    const toe=.39+.61*Math.max(0,cos(2*th+theta))**2
    const [x,y,z]=at(.88+.058*r(),th)
    const size=R*(.126+.15*r())
    const shift=.1*R*(.46+r())*toe
    const drop=7+r()*6.2
    a.stamp(shard,pick(),x,y-drop*.341,z,size*1.27,drop,size*1.12,r()*PI,0,1,r()*.45-.225)
    if(j%2===0){
      a.stamp(shard,pick(),x+shift*cos(th),.46+r()*.4,z+shift*sin(th),size*.92,size*.58,size*.71,th,0,1,.16-r()*.43)
      if(j%4===0)a.stamp(weed,0x384635,x,y-.27,z,size*.82,1.61,size*.79,th,0,3)
    }
  }
  const m=R>42?39:28
  for(let i=0;i<m;i++){
    const t=2.39996*i+theta
    const q=Math.sqrt((.4+i)/m)*.83
    const [x,y,z]=at(q,t)
    const glade=signal&&q<.31
    if(glade)continue
    const h0=(5+8*r())*(1.1-q*.42)*(.92+.33*cos(t-theta))
    tree(a,x,y-.92,z,h0,r()<.25,seed+43*i)
    if(q>.48){
      const w=R*(.106+.071*r())
      a.stamp(crown,leaves[Math.floor(r()*leaves.length)],x-1,y-.7,z+1,w*1.53,w*.7,w*1.24,t,0,3,.13)
    }
  }
  if(signal){
    const [x,y,z]=at(0,0)
    // A timber belvedere framed by two lone cypresses.
    a.frustum(0x8f7358,x,y-1.6,z,8.7,5,8.7,.85,8,1)
    a.frustum(0x5c372e,x,y+1.05,z,8.1,.52,8.1,1,8)
    a.frustum(0x743f38,x,y+6.44,z,10.62,3.81,10.62,.109,8,2)
    a.frustum(0xce9569,x,y+8.42,z,.49,2.17,.49,.12,5)
    for(let j=0;j<8;j++){
      const k=PI*j/4
      a.box(0x61422f,x+3.37*cos(k),y+3,z+3.37*sin(k),.36,3.64,.34,k)
    }
    a.beacon(0xfbbc68,x,y+3.31,z,1.28,1.93,.85)
    tree(a,x-6,y-2.43,z-2,8.5,true,seed+91)
    tree(a,x+7,y-1.91,z-4,12.5,true,seed+126)
  }
}
