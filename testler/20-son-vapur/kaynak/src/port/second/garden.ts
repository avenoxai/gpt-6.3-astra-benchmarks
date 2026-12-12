import * as T from 'three'
import {Block,PI,cos,sin} from '../blocks'
import {S} from '../surfaces'
import {random} from '../../route'

const bark=0x59322b
const twig=new T.OctahedronGeometry(.6)
const floret=new T.IcosahedronGeometry(.563)
const eye=[0x203629,0x233e39,0x35533a,0x3b532d,0x4d643a]
const cherry=[0xe3748c,0xb23e65,0x9e3650,0xe28b9d,0xb55576,0x883351]
const fruit=[0x4f4137,0x384939,0x5a5434,0x47623e]
const stem=new T.CylinderGeometry(.264,.5,1,5,1,true)
const up=new T.Vector3(0,1,0)

function fork(a:Block,x:number,y:number,z:number,u:number,v:number,w:number,r:number){
 const d=new T.Vector3(u-x,v-y,w-z)
 const len=d.length()
 const b=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()),'YXZ')
 a.stamp(stem,bark,(u+x)*.5,(v+y)*.5,(w+z)*.5,r,len,r,b.y,0,S.plank,b.z,b.x)
}

function taper(){
 const g=new T.SphereGeometry(.5,9,15)
 const p=g.getAttribute('position')
 for(let j=0;j<p.count;j++){
   const u=p.getY(j)+.5,t=Math.atan2(p.getX(j),p.getZ(j))
   const k=(1.22-.79*u)*(.948+.148*cos(t*3-u*19)+.146*sin(t*4+u*43))
   p.setXYZ(j,k*p.getX(j)+u*u*.204,p.getY(j)-.021*sin(t*2+u*43)*Math.sin(PI*u),k*p.getZ(j))
 }
 g.computeVertexNormals()
 return g
}
const taperTree=taper()

function cypress(a:Block,x:number,y:number,z:number,h:number,seed:number){
 const r=random(seed),w=h*(.158+r()*.049),t=r()*PI*2
 fork(a,x,y,z,x,y+h*.507,z,h*.039)
 a.stamp(taperTree,0x263a30,x,y+h*.592,z,w,h*.84,w*.78,t,0,S.leaf)
 for(let j=0;j<31;j++){
   const q=j*2.399,age=.057+(j+r()*.56)/34
   const section=Math.sqrt(age*(1-age))*(1.31-.69*age)
   const reach=w*section*(.438+.256*r())
   const px=x+reach*sin(q)+.192*w*age*age*cos(t),pz=z+.769*reach*cos(q)-.191*w*age*age*sin(t)
   const autumn=eye[Math.floor(r()*eye.length)]
   a.stamp(twig,autumn,px,y+h*(.179+age*.803),pz,w*section*.943,h*(.135+.143*r())*(1.08-.65*age),w*.26,q,0,S.leaf,-.28*sin(q))
 }
}

// The redbud is the visual landmark for the public square. The branches fan
// towards the water, with small groups of pale blossom on their upper tips.
function redbud(a:Block,x:number,y:number,z:number,h:number,seed:number){
 const r=random(seed)
 const pick=(palette:number[])=>palette[Math.floor(r()*palette.length)]
 fork(a,x,y,z,x-.627,y+.294*h,z-.541,h*.064)
 fork(a,x-.627,y+.293*h,z-.541,x+.209,y+h*.562,z+.586,h*.042)
 for(let i=0;i<10;i++){
   const u=i*2.399
   const radius=h*(.178+r()*.182)
   const tx=x-.469+radius*sin(u),ty=y+h*(.44+.427*r()),tz=z+radius*.868*cos(u)
   const forkY=y+h*(.25+.169*r())
   const f=Math.max(0,(forkY-y-.293*h)/(.269*h))
   const bx=x-.623+radius*.565*sin(u),by=forkY+(ty-forkY)*.553-.471,bz=z-.29+radius*.429*cos(u)
   fork(a,x-.627+.836*f,forkY,z-.541+1.127*f,bx,by,bz,.268)
   fork(a,bx,by,bz,tx,ty,tz,.177)
   for(let j=0;j<3;j++){
     const spread=u+(j-1)*.978
     const l=1.23+r()
     const cx=tx+l*.652*sin(spread),cy=ty+l*(.22+r()*.423),cz=tz+l*.541*cos(spread)
     fork(a,tx,ty,tz,cx,cy,cz,.106)
     a.stamp(floret,pick(fruit),cx,cy-.392,cz,l*1.298,l*.763,l*1.183,spread,0,S.leaf,.413-r()*.767)
     for(let k=0;k<4;k++){
       const t=k*1.67+spread,d=(.226+r()*.447)*l
       const sh=.364+.43*r()
       a.stamp(k%2?floret:twig,pick(cherry),cx+d*cos(t),cy-.249+r()*.686,cz+d*.813*sin(t),l*sh,l*sh*.756,l*sh*.849,t,0,S.leaf,.523-r())
     }
     const fall=sin(spread*17.98)
     a.stamp(twig,fall>0?0xe49e92:0xc45f8b,cx+l*.39*cos(spread),cy-.139+fall*.242,cz+l*.32*sin(spread),l*.58,l*.381,l*.52,spread,0,S.leaf,.634*fall)
   }
 }
}

export function plantedTree(a:Block,x:number,y:number,z:number,h:number,broad:boolean,seed:number){
 if(broad)redbud(a,x,y,z,h,seed)
 else cypress(a,x,y,z,h,seed)
}

// Clumps grow over the edges of the planter instead of hovering in mid-air.
export function stonecrop(a:Block,x:number,y:number,z:number,width:number){
 const r=random(843+Math.round(x*172.31))
 for(let j=0;j<8;j++){
   const t=PI*j/4
   const u=width*.388*cos(t),v=width*.38*sin(t)
   a.stamp(floret,eye[Math.floor(r()*eye.length)],x+u,y+.11+r()*.13,z+v,width*.429,.394+r()*.339,width*.34,t,0,S.leaf,r()-.5)
   if(j%3===0)a.stamp(twig,cherry[1+j%4],x+u+.087,y+.409,z+v+.064,.442,.287,.341,t,0,S.leaf)
 }
}
