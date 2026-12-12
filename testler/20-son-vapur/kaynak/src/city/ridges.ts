import * as T from 'three'
import {District} from './stone'
import {tree} from './woods'

const {PI,sin,cos}=Math
const roofline=[0x774639,0x663936,0x7a5b53,0x753728,0x46434c]
const lime=[0x997966,0x8a6147,0xd8bc94,0xc09c79,0xa46854,0x976653,0x8a6d64,0x746e66]
const ledge=[0x433c49,0x47414c,0x675452,0x4c4049,0x534e53]
const torch=[0xffc170,0xf1a64f,0xf4c48b,0xffedb4]
const shoulder=new T.DodecahedronGeometry(.53)
const dome=new T.SphereGeometry(.5,12,5,0,PI*2,0,PI*.5)

function opening(a:District,x:number,y:number,z:number,angle:number,color:number,level:number){
  const sn=sin(angle),cs=cos(angle)
  function plane(front:number,lift:number,w:number,h:number,c:number,emit=0){
    a.pane(c,x+sn*front,y+lift,z+cs*front,w,h,emit,angle)
  }
  plane(0,0,1.54,2.21,0x47312c)
  plane(.075,0,1.21,1.894,color,level)
  a.nearby=true
  plane(.112,0,.099,1.91,0x382c2b)
  plane(.119,.39,1.23,.119,0x382c2b)
  a.box(0xb69a79,x+sn*.09,y-1.147,z+cs*.09,1.79,.172,.56,angle)
  a.nearby=false
}

// Staggered streets drape over one side of a ridge. Each landing is part of the
// slope beneath its house, with level lintels and no windows buried in the hill.
export function ridge(a:District,x:number,s:number,yaw:number,length:number,height:number,rows:number,lookout=false){
  const r=a.r
  a.origin(x,s,yaw)
  const phase=r()*PI
  for(let level=0;level<rows;level++){
    const grade=.22+.76*level/Math.max(1,rows-1)
    const frontage=length*(1-.17*grade)
    const setback=-level*10.6
    let left=-frontage*.5
    while(left<frontage*.5-4.5){
      const width=6.7+r()*5.8
      const X=left+.5*width
      left+=width+.42
      const Z=setback+(r()-.5)*3.3+sin(X*.062+phase)*3.41
      const Y=Math.max(1.92,height*grade*(1.04-1.83*(X/frontage)**2)+2.26*sin(.093*X+phase)+2*r())
      const depth=7+r()*3.2,angle=(r()-.5)*.26
      const span=width+2.55
      a.frustum(a.pick(ledge),X,(Y-16)*.5,Z-4.21,span*.91,Y+15.23,10.94,1.02,8,1,angle)
      a.stamp(shoulder,a.pick(ledge),X,Y-9.48,Z-3.47,span*1.27,15.78,14.81,r(),0,1,.14-r()*.28)
      a.box(0x766455,X,Y*.5-.18,Z-3.88,span,Y-.37,10.79,angle,1)
      a.box(0xb99977,X,Y-.16,Z-3.81,span+.206,.34,10.91,angle,1)
      if(level===0){
        const p=sin(2.27*X+phase)
        for(const side of [-1,1]){
          const local=width*.33*side
          const toe=Z+1.32-local*sin(angle)
          a.frustum(0x695c58,X+local,Y*.38-1.3,toe,1.36,Y*.88+3.26,1.67,.77,5,1)
          a.box(0xb39878,X+local,Y*.82+.24,toe,1.24,.29,1.36,angle,1)
          a.stamp(shoulder,side>0?0x494555:0x55515b,X+local,-1.21,toe+.82,width*.41,4.13+1.72*p,3.56,p,0,1,side*.233)
        }
        if(p>.09){
          a.box(0x6f584b,X,Y+.312,Z+.54,width*.89,.68,.72,angle,1)
          a.box(0xa38c79,X,Y+.69,Z+.54,width*.89,.12,.82,angle,1)
        }
      }
      const c=a.pick(lime)
      if(r()>.84){
        for(let j=0;j<3;j++){
          const ht=6.2+r()*7.83
          const dx=X+(j-1)*.29*width
          tree(a,dx,Y-.18,Z-1-j*1.55,ht*(j===0?.62:1),j!==0,Math.floor(44*X+79*j))
          if(j===1) a.box(0x6b5751,X,Y+.23,Z+.94,width,.56,.31,0,1)
        }
        continue
      }
      const floors=Math.round(2+r()*1.36)
      const H=floors*3.13+.91
      const wall=Z-depth/2-.75
      a.box(c,X,Y+.5*H,wall,width,H,depth,angle,r()<.5?4:0)
      a.box(0x553a39,X,Y+H,wall,width+.95,.28,depth+.92,angle)
      a.frustum(a.pick(roofline),X,Y+H+1.03,wall,width+1.04,2.21,depth+1.1,.35,4,2,angle)
      if(r()<.63)a.box(0x544046,X+width*.25,Y+H+1.15,wall,.8,3.5,.86,angle)
      if(level===0){
        for(const sign of [-1,1])a.box(0x6a5146,X+width*.49*sign,Y+H*.46,wall,.38,H*.93,depth+.38,angle)
      }
      const n=Math.floor(width/2.52)
      for(const side of [-1,1]){
        const dx=side*(width*.5+.074)*cos(angle),dz=-side*(width*.5+.074)*sin(angle)
        for(const u of [-.203,.203]){
          const px=X+dx+u*depth*sin(angle),pz=wall+dz+u*depth*cos(angle)
          opening(a,px,Y+H-1.95,pz,angle+side*PI*.5,u<0?0x403939:0xd8a46d,u<0?0:.49)
        }
        a.box(0x76574a,X+dx*.973,Y+H-.27,wall+dz*.973,.292,.34,depth+.12,angle)
      }
      if(level===0){
        a.box(0x805e4e,X,Y+3.68,wall,width+.26,.231,depth+.39,angle)
        const px=X+(depth*.5-.33)*sin(angle),pz=wall+(depth*.5-.33)*cos(angle)
        a.box(0x523831,px,Y+H-.19,pz,width+.91,.29,1.76,angle)
        if((Math.floor(X)+s)%3===0){
          const faceZ=wall+cos(angle)*(depth*.5+1.08)
          const faceX=X+sin(angle)*(depth*.5+1.08)
          const wy=Y+H-3.38
          a.box(0x795342,faceX-.49*sin(angle),wy,faceZ-.49*cos(angle),width*.75,.22,1.33,angle)
          a.box(0x383434,faceX,wy+.99,faceZ,width*.75,.119,.096,angle)
          for(let j=-4;j<=4;j++){
            const u=width*.089*j
            a.box(0x383434,faceX+u*cos(angle),wy+.55,faceZ-u*sin(angle),.088,.946,.083,angle)
          }
        }
      }
      for(let i=0;i<n;i++){
        const pos=((i+.5)/n-.5)*width
        const px=X+pos*cos(angle)+(depth*.5+.05)*sin(angle)
        const pz=wall-pos*sin(angle)+(depth*.5+.05)*cos(angle)
        for(let storey=0;storey<floors;storey++){
          const on=r()>.67
          opening(a,px,Y+H-1.95-storey*3.13,pz,angle,on?a.pick(torch):0x302b34,on?.169+.55*r():0)
        }
      }
    }
  }
  if(lookout){
    const y=height+11,z=8-10.6*rows
    a.frustum(0x8d746b,-4,y*.5,z,8.92,y,9.1,.8,8,1)
    a.frustum(0x4c3940,-4,y+.36,z,9.19,.72,9.2,.952,8)
    a.frustum(0xbda285,-4,y+2.47,z,8.46,3.62,8.45,1,8)
    for(let j=0;j<8;j++){
      const k=j*PI/4
      a.pane(0xffbf65,-4+3.95*sin(k),y+2.41,z+3.95*cos(k),1.77,2.35,.66,k)
    }
    a.stamp(dome,0x34455a,-4,y+4.3,z,9.14,9.5,9.09)
    a.frustum(0x936c4a,-4,y+9.96,z,.42,3.46,.42,.14,6)
  }
}
