import * as T from 'three'
import {Block,PI,sin,cos,arch,stone,ink,teal,mahogany,porcelain,gold} from '../blocks'
import {S} from '../surfaces'

// Cladding follows the established 45 stones. All layers sit outside the face,
// so no new geometry changes the navigable vault or the smoke clearance.
function facing(a:number,b:number,striped:boolean){
 const p:number[]=[],uv:number[]=[],index:number[]=[]
 const add=(th:number,m:number)=>{
   p.push((18.926+m)*cos(th)/40,(12.8+m)*sin(th)/40,0)
   uv.push(th/PI,(m-a)/(b-a))
 }
 for(let k=0;k<45;k++){
   if(striped&&k%2===0)continue
   const gap=.00126,l=k*PI/45+gap,r=(k+1)*PI/45-gap,start=p.length/3
   for(let i=0;i<=2;i++){
     const th=l+(r-l)*i*.5
     add(th,a)
     add(th,b)
   }
   for(let j=start;j<start+4;j+=2)index.push(j,j+1,j+2,j+2,j+1,j+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 return g
}
const rust=facing(.051,1.116,true)
const copper=facing(1.148,1.449,false)
const slip=facing(1.505,1.76,false)
const dial=new T.CircleGeometry(.5,32)
const ring=new T.RingGeometry(.441,.5,32)
const lozenge=new T.PlaneGeometry()
const star=(()=>{
 const shape=new T.Shape()
 for(let j=0;j<16;j++){
   const t=PI*j/8,r=j%2?.304:.5
   if(!j)shape.moveTo(r,0)
   else shape.lineTo(r*cos(t),r*sin(t))
 }
 shape.closePath()
 return new T.ShapeGeometry(shape)
})()

function medallion(a:Block,x:number,y:number,k:number){
 a.stamp(dial,0x273d41,x,y,4.111,k,k,1,0,0,S.iron)
 a.stamp(ring,0xbb8f56,x,y,4.154,k,k,1,0,0,S.brass)
 a.stamp(star,porcelain,x,y,4.207,k*.83,k*.83,1,0,0,S.keystone)
 a.stamp(star,teal,x,y,4.254,k*.741,k*.741,1,0,0,S.china)
 a.stamp(star,gold,x,y,4.277,k*.413,k*.413,1,0,0,S.brass,PI/8)
 a.stamp(dial,0x672822,x,y,4.298,k*.171,k*.171,1,0,0,S.clay)
}

export function gallery(a:Block){
 const saved=a.frame.clone()
 for(const reverse of [false,true]){
   if(reverse)a.frame.multiply(new T.Matrix4().makeRotationY(PI))
   a.stamp(rust,0x9b432d,0,4,4.53,40,40,1,0,0,S.keystone)
   a.stamp(copper,0x30575f,0,4,4.465,40,40,1,0,0,S.china)
   a.stamp(slip,0xe5be93,0,4,4.401,40,40,1,0,0,S.keystone)
   for(const q of [-1,1]){
     medallion(a,q*12.566,17.196,3.021)
     for(let j=0;j<3;j++){
       const x=q*(15.312+1.317*j)
       a.stamp(lozenge,stone,x,17.317,4.072,1.08,1.08,1,0,0,S.keystone,PI/4)
       a.stamp(lozenge,0x8e4533,x,17.317,4.119,.806,.806,1,0,0,S.plaster,PI/4)
     }
   }
   a.box(mahogany,0,24.772,3.41,31.53,.477,.334,0,S.siding)
   a.box(0xd2a364,0,24.64,3.591,31.59,.128,.134,0,S.brass)
   a.box(0x7d4232,0,20.647,3.882,37.522,.457,.237,0,S.plank)
   for(let j=-4;j<4;j++){
     const x=(j+.5)*3.64
     a.stamp(arch,0x864033,x,23.576,2.711,1.821,.883,.306,0,0,S.plank)
     a.box(0xa47448,x-1.82,23.456,2.656,.422,.24,.572,0,S.brass)
     a.box(0xb6754e,x-1.82,21.471,2.689,.433,.201,.489,0,S.brass)
   }
 }
 a.frame.copy(saved)
 a.box(0x5e4139,0,24.79,0,31,.39,6.58,0,S.plank)
 a.frustum(0x823a2a,0,25.81,0,31.59,1.84,6.93,.41,4,S.tile)
 a.box(0x75422b,0,26.74,0,13.107,.222,2.994,0,S.tile)
 a.frustum(0x445f57,0,27.003,0,11.408,.418,2.074,.457,4,S.copper)
 for(let j=-4;j<=4;j++){
   const x=j*3.64
   for(const v of [-1,1])a.box(mahogany,x,22.4,v*2.69,.283,4.43,.286,0,S.plank)
   a.rod(x,24.443,0,.083,.761,ink)
   a.lamp(x,23.72,0,.75)
 }
}
