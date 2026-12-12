import * as T from 'three'
import {random} from '../route'
import {Block,PI,cos,sin,ink,wood,stone,mahogany,ash,gold,teal} from './blocks'
import {S} from './surfaces'

const sash=new T.PlaneGeometry()
const bough=new T.IcosahedronGeometry(.53)
const cypress=new T.SphereGeometry(.5,12,15).toNonIndexed()
const crown=cypress.getAttribute('position')
for(let i=0;i<crown.count;i++){
  const t=crown.getY(i)+.5,q=Math.atan2(crown.getZ(i),crown.getX(i))
  const radial=(1.64-1.02*t)*(.94+.12*sin(t*59+q*3)+.05*sin(7*q-42*t))
  crown.setXYZ(i,crown.getX(i)*radial+.145*t*t,crown.getY(i),crown.getZ(i)*radial)
}
cypress.computeVertexNormals()
const slab=new T.DodecahedronGeometry(.5)
const slate=[0x49424b,0x55494a,0x4b4b56,0x46444c,0x393c49]
const greens=[0x344332,0x1f3532,0x425333,0x344938,0x2d3f33]
const tungsten=[0xffbf7b,0xffb568,0xe29f66,0xffd8a1]

// Make the trees and individual houses independent of the district random stream.
function tree(a:Block,x:number,y:number,z:number,h:number,r:()=>number,broad=false){
  a.frustum(0x3b2d26,x,y+.33*h,z,h*.061,h*.71,h*.061,.45,6,S.plank)
  const shades=broad?[0x344835,0x486143,0x5d642e,0x455633,0x394e31]:greens
  const paint=()=>shades[Math.floor(r()*shades.length)]
  if(!broad){
    const angle=r()*PI
    const radius=h*.105
    a.stamp(cypress,0x22372c,x,y+.592*h,z,1.93*radius,h*.829,radius*1.83,angle,0,S.leaf,.036*r()-.018)
    for(let i=0;i<32;i++){
      const u=.073+i/39,k=i*2.388
      const offset=(1.42-u)*Math.sqrt(u*(1-u))*radius
      const w=radius*(.747+r()*.38)*(1.21-u)
      a.stamp(bough,paint(),x+offset*cos(k),y+h*(.172+u*.825),z+offset*sin(k),w,.147*h*(1.33-u),w*.86,k,0,S.leaf,r()*.38-.19)
    }
    return
  }
  const w=.57
  a.stamp(bough,paint(),x,y+.629*h,z,w*h,h*.43,w*h,r(),0,S.leaf)
  for(let i=0;i<10;i++){
    const k=i*2.4,at=.27+.45*r()
    const u=.541+r()*.27
    const width=.51*(1.5-u)
    const px=x+h*w*at*cos(k),pz=z+h*w*at*sin(k)
    a.rail(mahogany,[x,y+h*.3,z],[px,y+u*h,pz],.114)
    a.stamp(bough,paint(),px,y+u*h,pz,h*w*width,h*.21,h*w*width,r(),0,S.leaf,.21*r()-.105)
  }
}

function facing(a:Block,x:number,y:number,z:number,angle:number,w:number,h:number,r:()=>number){
  const k=r()<.57?0:.12+.52*r()
  const color=tungsten[Math.floor(r()*tungsten.length)]
  a.box(mahogany,x,y,z,w+.28,h+.26,.124,angle,S.siding)
  a.stamp(sash,color,x+.078*sin(angle),y,z+.078*cos(angle),w,h,1,angle,k,S.pane+.07+.87*r())
  a.box(ash,x,y-h*.5-.15,z,w+.4,.15,.37,angle,S.keystone)
}

// This elevation becomes the foreground when the outer pilot turns back towards
// the old city. Some houses have a timber gallery, others end in a stone garden.
export function rearCourt(a:Block,w:number,n:number,h:number,c:number,i:number,seed:number){
  const r=random(3041+seed*175)
  const lattice=i%4===1
  const porch=i%3===0
  const main=r()<.51?0x995e44:c
  const trim=r()<.58?0x506454:0x453433
  const bays=Math.max(3,Math.floor(w/3.58))
  const shift=w/bays
  a.box(0x695551,0,3.39,-16.52,w+.19,4.06,.31,0,S.ashlar)
  a.box(0xc4a986,0,5.49,-16.55,w+.28,.29,.53,0,S.keystone)
  a.box(trim,0,h,-16.71,w+.34,.52,.72,0,S.siding)
  for(const side of [-1,1]){
    a.box(trim,side*(w/2-.22),(h+5.33)/2,-16.57,.247,h-5.33,.18,0,S.plank)
  }
  for(let k=0;k<=n;k++){
    const y=3.52+3.38*k
    const bay=k>0&&k<n&&lattice
    const z=k===0?-16.72:bay?-17.68:-16.55
    if(bay){
      a.box(main,0,y,-17.07,w-.86,3.38,1.14,0,S.siding)
      a.box(trim,0,y-1.64,-17.12,w-.72,.192,1.35,0,S.plank)
      if(k===n-1){
        a.box(mahogany,0,y+1.6,-17.24,w-.17,.26,1.64)
        a.frustum(0x7a3d33,0,y+2,-17.16,w-.12,.8,2.19,.73,4,S.tile)
      }
    }
    for(let j=0;j<bays;j++){
      const x=(j-(bays-1)*.5)*shift
      const door=k===0&&j===0
      if(door){
        a.box(mahogany,x,3.17,z,1.83,3.1,.24,0,S.siding)
        facing(a,x,3.68,z-.15,PI,1.41,1.58,r)
      }else{
        facing(a,x,y,z,PI,bay?1.86:1.34,2.06,r)
        if(k===n&&i%3!==1)for(const s of [-1,1]){
          a.box(trim,x+s*1.02,y,z-.04,.41,2.19,.174,s*.22,S.siding)
        }
      }
    }
  }
  if(porch){
    a.box(mahogany,0,4.96,-17.71,w-.53,.31,3.1,0,S.siding)
    a.frustum(trim,0,5.44,-17.61,w-.3,.81,3.8,.72,4,S.copper)
    for(let j=0;j<=bays;j++){
      const x=(j/bays-.5)*(w-1.38)
      a.box(wood,x,3.24,-18.98,.22,3.11,.21,0,S.plank)
      a.box(stone,x,2.01,-18.98,.34,.66,.36,0,S.keystone)
      a.box(gold,x,4.56,-18.98,.27,.14,.27,0,S.brass)
    }
  }else{
    const x=(i%2?.32:-.32)*w
    a.box(stone,x,2.09,-18.71,2.11,.91,1.92,0,S.ashlar)
    a.box(ash,x,2.48,-18.71,2.35,.18,2.08,0,S.keystone)
    tree(a,x,2.4,-18.71,5.55+4*r(),r,i%3===2)
  }
  a.box(0x53463c,0,2.48,-20.53,w+.13,.123,.122)
  for(let k=0;k<8;k++)a.box(ink,w*(k/8-.5),2.14,-20.53,.076,.71,.086)
  const shelf=3.8+1.72*r()
  a.box(0x845d47,0,1.04,-21.48,shelf,.291,3.18,0,S.plank)
  for(const s of [-1,1]){
    a.frustum(0x45362f,s*(shelf*.5-.32),-.7,-22.9,.44,6.93,.44,.84,7,S.plank)
    a.frustum(ash,s*(shelf*.5-.32),2.67,-22.9,.44,.14,.44,1,7,S.keystone)
  }
  if(n>3)for(const side of [-1,1]){
    for(const z of [-6.27,-9.7,-13.17]){
      facing(a,side*(.5*w+.179),h-1.72,z,side*PI/2,1.24,1.88,r)
    }
  }
}

// Short flights descend to the cloud line. The toe recedes from the fairway
// at a channel mouth, so the silhouette tapers without tightening the route.
export function landing(a:Block,side:number,w:number,seed:number){
  const r=random(8282+seed*17)
  const x=side*w*.5
  for(let i=0;i<9;i++){
    const z=-2.39-2.12*i
    const offset=.62+Math.min(4.1,i*.78)+r()*.6
    const h=(i>=2&&i<=4?2.8:6)+2.3*r()
    a.stamp(slab,slate[Math.floor(r()*5)],x+side*offset,-2.42-i*.061,z,3.4+1.8*r(),h,3.87+r(),r(),0,S.rock,r()*.54-.27)
  }
  for(let i=0;i<7;i++){
    const run=.77+i*.38
    const rise=1.54-.21*i
    a.box(i%2?ash:stone,x+side*run,rise-.503,-8,.41,1.1,5.23,0,S.keystone)
    if(i%2===0)for(const edge of [-1,1])a.box(ink,x+side*run,rise+.47,-8+edge*2.53,.112,1,.103)
  }
  for(const edge of [-1,1])a.rail(ink,[x+side*.77,2.48,-8+edge*2.53],[x+side*3.05,1.22,-8+edge*2.53],.112)
  a.box(0x695752,x+side*.18,-1.74,-11.94,.744,6.31,16.88,0,S.granite)
  a.box(ash,x+side*.23,1.522,-11.86,.766,.284,17.16,0,S.keystone)
  // Leave a border around the stairs where the stone meets the garden.
  for(const edge of [-1,1]){
    const z=edge===-1?-15.21:-3.6
    const pad=edge===-1?8.14:2.83
    a.box(0x786052,x+side*2.65,-1.71,z,pad*.55,7.19,pad,0,S.granite)
    a.box(ash,x+side*2.65,1.84,z,pad*.55+.32,.34,pad+.26,0,S.keystone)
  }
  tree(a,x+side*2.27,1.79,-14.07,11.3+r()*3,r)
  tree(a,x+side*3.98,1.85,-17.32,7.56+r()*4,r)
  tree(a,x+side*1.97,1.85,-11.94,6.4+r()*1.5,r,true)
  for(const z of [-13.25,-17.75]){
    a.box(ash,x+side*4.75,.92,z,.83,2.11,.92,0,S.keystone)
    a.box(teal,x+side*5.18,1.16,z,.17,.78,.55,0,S.china)
  }
}
