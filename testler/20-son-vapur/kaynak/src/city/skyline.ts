import * as T from 'three'
import { District,makeArch } from './stone'
import { random } from '../route'
import {tree,promontory} from './woods'
const { PI,cos,sin }=Math
const chalk=0xc4aa8c, sandstone=0x95826c,lead=0x425164,gilt=0xc79250
const slate=[0x343748,0x3b3d4c,0x51505a,0x444555,0x4e5057]
const walls=[0xbb8661,0xaf7054,0xb49d7a,0x966452,0x8b6656,0xaba196,0x7f9290,0x695764,0x725460,0x9c6e60,0x8d5241]
const roofs=[0x4a3137,0x793d2f,0x853f34,0x643335,0xa45742,0x54424a]
const warm=[0xffbb6f,0xffcc81,0xffdd99,0xfb9156]
const arch=makeArch()
// Slanted, split cap. No sharp peak when viewed at water level.
const basalt=new T.CylinderGeometry(.39,.47,1,5,1).toNonIndexed()
const cap=basalt.getAttribute('position')
for(let i=0;i<cap.count;i++){
  const x=cap.getX(i),z=cap.getZ(i)
  if(cap.getY(i)>.1)cap.setXYZ(i,x+.085,.42+.13*x-.075*z,z-.05)
}
basalt.computeVertexNormals()
const rubble=new T.IcosahedronGeometry(.5)
const dome=new T.SphereGeometry(.5,18,7,0,2*PI,0,PI/2)
const smallDome=new T.SphereGeometry(.5,10,4,0,2*PI,0,PI/2)
export function pine(a:District,x:number,y:number,z:number,h:number,cypress=false){
  tree(a,x,y,z,h,cypress,Math.floor((x*.347+z)*4029))
}

// A broad outcrop plus tapering sections below preserve actual volume in a flyby.
// The irregular angular rim is broken up into buttresses and detached shards.
export function cliff(a:District,x:number,y:number,z:number,w:number,d:number,drop:number){
  const r=a.r
  const rw=w*.5,rd=d*.5
  const strike=random(Math.floor((y*d+w)*34273))
  for(let i=0;i<31;i++){
    const alpha=(i+strike()*.41)*PI*2/31
    const rr=.885+strike()*.16
    const px=x+cos(alpha)*rw*rr,pz=z+sin(alpha)*rd*rr
    const breadth=Math.min(.15*Math.min(w,d),3+6*strike())
    const top=y*(.54+.49*strike())
    const height=.30*drop+strike()*Math.min(19,drop*.37)
    a.stamp(basalt,slate[Math.floor(strike()*slate.length)],px,top-height*.415,pz,breadth*1.33,height,breadth*1.36,strike()*PI,0,1,strike()*.23-.115)
    if(i%3===0){
      // Moss sits inside rock seams instead of floating beyond the vertical face.
      a.stamp(rubble,0x394333,x+(px-x)*.9,top*.76,z+(pz-z)*.9,breadth*1.42,breadth*.48,breadth*.96,alpha,0,3)
    }
  }
  a.frustum(0x383848,x,y-drop*.43,z,w*.48,drop*.86,d*.48,1.95,14,1)
  a.frustum(0x514c50,x,y-drop*.17,z,w*.84,drop*.335,d*.84,1.19,16,1)
  a.frustum(0x534e43,x,y-.46,z,w,.92,d,.96,16,1)
  for(let j=0;j<22;j++){
    const alpha=j*2*PI/22
    const size=Math.min(w,d)*(.088+.127*r())
    const h=drop*(.36+.61*r())
    const px=x+cos(alpha)*rw*.84,pz=z+sin(alpha)*rd*.84
    a.rough(a.pick(slate),px,y-h*.54-r()*1.7,pz,size,h,size*.9,false,r()*.24-.12)
    if(r()>.65)a.rough(a.pick(slate),px,y-h*.77,pz,size*.47,h*.61,size*.54,false,r()*.26-.13)
  }
}

function mosque(a:District,y:number,k:number,towers:number){
  const block=(x:number,h:number,z:number,w:number,H:number,d:number)=>a.box(chalk,x*k,y+h*k,z*k,w*k,H*k,d*k,0,1)
  const cupola=(x:number,h:number,z:number,r:number)=> {
    a.frustum(sandstone,x*k,y+h*k,z*k,r*2*k,r*.32*k,r*2*k,.99,14,1)
    a.frustum(0x3d414f,x*k,y+(h+.17*r)*k,z*k,2.14*r*k,r*.065*k,2.14*r*k,1,16)
    a.stamp(r>6?dome:smallDome,lead,x*k,y+(h+.2*r)*k,z*k,r*2.06*k,r*1.65*k,r*2.06*k)
    a.frustum(gilt,x*k,y+(h+1.135*r)*k,z*k,.095*r*k,r*.4*k,r*.095*k,.08,6)
  }
  block(0,4.5,0,29,9,28)
  block(0,11,0,21,6.7,21)
  cupola(0,14.35,0,10.95)
  for(const side of [-1,1]){
    cupola(side*10.4,9.5,0,5.2)
    cupola(0,9.5,side*10.4,5.2)
    for(const corner of [-1,1])cupola(side*10.1,9.4,corner*10.1,3.65)
    for(let j=0;j<13;j++){
      const px=(j-6)*2.07*k
      const glow=(a.r()*.35+.32)
      a.pane(0xffaf58,px,y+6.5*k,side*14.08*k,1.05*k,2.06*k,glow,side===1?0:PI)
      a.pane(0xffbc67,side*14.57*k,y+6.5*k,px,1.05*k,2.04*k,glow,side*PI/2)
    }
  }
  for(let i=0;i<towers;i++){
    const px=((i%2)?17:-17)*k,pz=((i<2)?13:-13)*k
    const h=(i<2?43:39)*k
    a.frustum(sandstone,px,y+5*k,pz,k*3.6,k*10,k*3.6,.78,8,1)
    a.frustum(chalk,px,y+.4*h,pz,k*2.38,h*.8,k*2.38,.56,10,1)
    for(const offset of [.44,.60,.75]){
      const h0=y+h*offset
      a.frustum(sandstone,px,h0-.65*k,pz,1.85*k,1.35*k,k*1.85,1.63,10)
      a.frustum(0x46505a,px,h0,pz,3.5*k,k*.23,k*3.5,1,10)
      a.beacon(0xffb564,px,h0+k*.27,pz,k*3.05,k*.35,.53)
    }
    a.frustum(lead,px,y+h*.883,pz,k*1.93,h*.214,k*1.93,.015,10)
    a.frustum(gilt,px,y+h*.995,pz,k*.18,h*.085,k*.18,.35,6)
  }
}

function watchtower(a:District,y:number,k:number){
  const cy=(h:number)=>y+h*k
  const course=(c:number,h:number,r:number,l:number,ratio=1)=>a.frustum(c,0,cy(h),0,r*k,l*k,r*k,ratio,20,1)
  course(0x997763,14,13,28,.97)
  for(const h of [5,12,18,24,27])course(0xb89973,h,13.3,.42)
  course(0x7f6458,28,12.8,2,1.15)
  course(chalk,30.5,14.6,4.5)
  for(let i=0;i<20;i++){
    const p=PI*2*i/20
    for(const h of [9,15,21,25.5,30.6]){
      // Keep the lit drum clear of the wall at the far end of the channel.
      const r=(h>27?7.36:6.49)*k
      const light=h>27?.56:a.r()>.62?.28:0
      a.pane(light>0?0xffb762:0x292738,sin(p)*r,cy(h),cos(p)*r,h>27?1.59*k:.9*k,h>27?2.5*k:1.9*k,light,p)
    }
  }
  course(0x35414c,32.9,16,.75)
  course(lead,39,15.6,12,.07)
  course(gilt,46,1.41,4,.05)
}

export function neighbourhood(a:District,x:number,s:number,R:number,h:number,kind:'tower'|'dome'|'grove'|'houses',yaw=0){
  const r=a.r
  a.origin(x,s,yaw)
  if(kind==='grove'){
    cliff(a,0,h*.162,0,1.76*R,1.411*R,h+43)
    promontory(a,R,h,Math.floor((x+s*177)*37),s===977)
    return
  }
  cliff(a,0,h*.47,0,2*R,1.65*R,h+43)
  a.frustum(0x484c45,0,h*.72,0,R*1.89,h*.55,R*1.54,.48,15,1)
  const k=Math.min(1.23,R/46)
  if(kind==='dome')mosque(a,h,k,R>41?4:2)
  if(kind==='tower')watchtower(a,h,k*1.16)
  for(let ring=0;ring<2;ring++){
    const n=Math.floor((ring===0?3.5:5)*R/10)
    for(let j=0;j<n;j++){
      const p=(j+.55*r())*2*PI/n
      const radius=R*((ring===0?.57:.818)+.076*r())
      const px=radius*sin(p),pz=radius*cos(p)*.805
      const y=h*(ring===0?.82:.555)-r()*.73
      if(r()>.76){
        pine(a,px,y,pz,6+r()*10,r()>.66)
        continue
      }
      const w=7+r()*5,d=6+r()*4.3,ht=6+r()*9
      const roofC=a.pick(roofs),slope=p+r()*.34-.17
      if(ring===1){
        const base=y*.5
        a.box(0x686466,px,base-1,pz,w+.82,y+2,d+.86,slope,1)
        a.box(0xb89c80,px,y,pz,w+.89,.31,d+.96,slope)
        for(let q=-1;q<=1;q++){
          const dx=(d*.5+.48)*sin(slope)+q*w*.29*cos(slope)
          const dz=(d*.5+.48)*cos(slope)-q*w*.29*sin(slope)
          a.pane(0x313342,px+dx,y*.57,pz+dz,1.24,2.29,0,slope)
        }
      }
      a.box(a.pick(walls),px,y+ht/2,pz,w,ht,d,slope,1)
      a.box(0x4f3d39,px,y+ht,pz,w+1.12,.37,d+.75,slope)
      a.box(0x815c4b,px,y+ht-3.44,pz,w+.25,.17,d+.25,slope)
      for(const side of [-1,1]){
        const dx=side*(w*.5+.052)*cos(slope),dz=-side*(w*.5+.052)*sin(slope)
        const lap=side<0&&j%3===0
        a.pane(lap?0xffbc75:0x2c2d36,px+dx,y+ht-1.86,pz+dz,1.33,1.74,lap?.39:0,slope+side*PI/2)
      }
      a.frustum(roofC,px,y+ht+1.32,pz,w+1.3,2.8,d+.88,.23,4,2,slope)
      if(r()>.35)a.box(0x6a4c3f,px+1.1,y+ht+2,pz,1.06,3.6,.82,slope)
      for(let q=-1;q<=1;q++)for(let g=0;g<Math.floor(ht/3.3);g++){
        const dx=(d*.5+.03)*sin(slope)+q*w*.29*cos(slope)
        const dz=(d*.5+.03)*cos(slope)-q*w*.29*sin(slope)
        const on=r()>.5
        const py=y+ht-1.78-g*3.17
        a.pane(0x353039,px+dx,py,pz+dz,1.65,2.19,0,slope)
        a.pane(on?a.pick(warm):0x222633,px+dx+.044*sin(slope),py,pz+dz+.044*cos(slope),1.26,1.79,on?.23+.49*r():0,slope)
        if(on)a.pane(0x372d31,px+dx+.08*sin(slope),py,pz+dz+.08*cos(slope),.114,1.84,0,slope)
      }
    }
  }
}

export function viaduct(a:District,x:number,s:number,yaw:number,n:number){
  a.origin(x,s,yaw)
  const c=0x94826e
  const w=16.2
  for(let i=0;i<=n;i++){
    const q=w*(i-n/2)
    a.frustum(c,q,-1,0,4.6,26,6,.63,4,1)
    a.box(0xb19776,q,11.7,0,3.77,.61,6.3)
    if(i===n)break
    a.stamp(arch,c,q+w*.5,11.9,0,8.11,7.7,5.6,0,0,1)
    for(const side of [-1,1]){
      for(let j=0;j<12;j++){
        const p=(j+.5)/12*PI
        a.stamp(newBlock,0xc8ac82,q+w*.5+cos(p)*7.96,11.9+sin(p)*8,side*2.81,1,2.14,.34,0,0,1,p)
      }
    }
  }
  for(const side of [-1,1]){
    const x=side*(w*n*.5+6)
    a.box(0x766550,x,10,0,11.5,23,6.12,0,1)
    a.box(0x5e554d,x,21.94,0,12,.57,6.53)
  }
  a.box(0x423d40,0,21.89,0,w*n+5,.62,6.72)
  for(const side of [-1,1])a.box(0xb29b75,0,22.84,side*2.94,w*n+4,1.38,.56)
  for(let j=-n;j<=n;j++){
    const q=j*w*.5
    a.box(0x433d3e,q,24.2,2.86,.11,3.5,.11)
    a.frustum(0x624436,q,25.54,2.86,.32,.39,.32,2.52,6)
    a.beacon(0xffb168,q,26.07,2.86,.67,.91,9+n+j)
    a.frustum(0x423d40,q,26.68,2.86,1.04,.38,1.04,.29,6)
    a.frustum(0x985f31,q,26.91,2.86,.14,.38,.14,.45,5)
  }
}
const newBlock=new T.BoxGeometry()
