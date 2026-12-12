import * as T from 'three'
import {Block,PI,sin,cos,arch,mahogany,gold,ink,ash,stone} from '../blocks'
import {S} from '../surfaces'

const brass=0xd49644, verdigris=0x285965, clay=0x8c4f3d
const disk=new T.CircleGeometry(.5,32)
const frame=new T.RingGeometry(.416,.5,32)
const dome=new T.LatheGeometry(
  [[.5,0],[.472,.08],[.439,.28],[.404,.45],[.349,.58],[.216,.71],[.131,.782],[.071,.889],[0,1]].map(([x,y])=>new T.Vector2(x,y)),
  20
)
const glass=new T.PlaneGeometry()

// A single two-dimensional chapter ring keeps its hands in every distance band.
// The hour agrees with the two station dials.
const marks=(()=>{
 const p:number[]=[],idx:number[]=[]
 const stroke=(t:number,from:number,to:number,w:number)=>{
   const base=p.length/3
   for(const r of [from,to])for(const u of [-w/2,w/2]){
     p.push((r*sin(t)+u*cos(t))/4,(r*cos(t)-u*sin(t))/4,0)
   }
   idx.push(base,base+1,base+3,base+3,base+2,base)
 }
 for(let i=0;i<60;i++){
   const strong=i%5===0
   stroke(i*PI/30,strong?i%15?1.358:1.25:1.729,1.86,strong?i%15?.139:.228:.054)
 }
 stroke(-.104,-.21,1.156,.224)
 stroke(-PI/3,-.271,1.571,.149)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
})()
function dial(a:Block,x:number,y:number,z:number,angle:number){
 const c=cos(angle),s=sin(angle)
 a.stamp(disk,0xffdea3,x,y,z,4.56,4.56,1,angle,0,S.keystone)
 a.stamp(frame,brass,x+s*.034,y,z+c*.034,4.95,4.95,1,angle,0,S.brass)
 a.stamp(frame,0x34231e,x+s*.049,y,z+c*.049,4.32,4.32,1,angle,0,S.keystone)
 a.stamp(marks,0x22171c,x+s*.087,y,z+c*.087,4,4,1,angle,0,S.keystone)
 a.stamp(disk,0xa94226,x+s*.186,y,z+c*.186,.337,.337,1,angle,0,S.brass)
}

export function cupola(a:Block,x:number,y:number,z:number,w:number,h:number){
 a.frustum(0x936a41,x,y,z,w*1.034,.28,w*1.034,.98,20,S.brass)
 a.stamp(dome,verdigris,x,y,z,w,h,w,0,0,S.copper)
 a.frustum(brass,x,y+h*.914,z,w*.128,h*.225,w*.128,.26,12,S.brass)
 a.frustum(gold,x,y+h*1.035,z,w*.077,h*.121,w*.077,.77,10,S.brass)
 a.frustum(brass,x,y+h*1.153,z,w*.035,h*.122,w*.035,.06,8,S.brass)
}

// South face looks up-channel, the east face looks towards the public fountain.
// The walk at 20.30 m continues from the covered crossing into the stair tower.
export function tower(a:Block){
 const x=-25.7,z=6.16
 const trim=0xc9aa7c,lime=0xc8ad8b
 const band=(y:number,w:number,h:number,paint:number,kind=S.keystone)=>
   a.box(paint,x,y,z,w,h,w,0,kind)
 band(5.37,8.05,7.82,0x745049,S.ashlar)
 band(2.12,8.64,.67,0x8c6f57)
 band(8.91,8.52,.45,stone)
 band(9.34,8.16,.43,clay)
 band(15,7.05,11.18,lime,S.ashlar)
 band(10.08,7.43,.42,ash)
 band(18.68,7.41,.36,clay)
 band(19.141,7.64,.263,trim)
 a.frustum(trim,x,19.62,z,7.45,.76,7.45,1.22,4,S.keystone)
 band(20.12,9.35,.36,stone)
 band(22.68,6.28,4.79,0x634136,S.siding)
 band(24.87,8.45,.434,mahogany,S.plank)
 band(25.19,8.21,.194,gold,S.brass)
 band(28.33,6.76,6.17,0x943628,S.ashlar)
 band(31.51,7.23,.338,ash)
 band(31.79,7.86,.26,mahogany,S.siding)
 a.frustum(verdigris,x,32.31,z,8.76,.987,8.76,.66,4,S.copper)
 a.frustum(verdigris,x,33.07,z,5.7,.697,5.7,.88,12,S.copper)
 cupola(a,x,33.47,z,5.24,4.15)
 const saved=a.frame.clone()
 for(let j=0;j<4;j++){
   const theta=j*PI/2
   a.frame.copy(saved).multiply(new T.Matrix4().makeTranslation(x,0,z)).multiply(new T.Matrix4().makeRotationY(theta))
   dial(a,0,28.312,3.413,0)
   for(const k of [-1,1]){
     a.box(ash,3.12*k,28.345,3.39,.328,5.94,.295,0,S.keystone)
     a.box(clay,3.21*k,14.31,3.496,.601,8.62,.344,0,S.ashlar)
     a.rail(mahogany,[k*3.09,18.212,3.508],[k*3.757,19.977,4.428],.393)
     a.box(ash,k*3.16,18.21,3.528,.691,.347,.755,0,S.keystone)
     a.box(mahogany,k*3.539,22.63,3.628,.39,4.6,.39,0,S.plank)
     a.box(brass,k*3.539,24.15,3.628,.49,.239,.49,0,S.brass)
     a.rail(mahogany,[3.54*k,23.718,3.62],[2.47*k,24.817,3.62],.179)
   }
   if(j!==1){
     a.box(mahogany,0,21.43,4.28,8.51,.14,.21,0,S.plank)
     for(let i=-6;i<=6;i++)a.box(ink,i*.668,20.904,4.28,.097,1.17,.092)
   }
   if(j!==3){
     for(const k of [-1,0,1]){
       a.stamp(glass,0xffb661,k*1.902,22.52,3.158,1.49,2.94,1,0,.88,S.pane+.313)
       a.box(ash,k*1.902,20.968,3.16,1.74,.177,.247,0,S.keystone)
     }
     for(const h of [12.127,16.44]){
       a.box(ash,0,h+1.518,3.633,2.164,.316,.514,0,S.keystone)
       a.box(0xa4674c,0,h+1.816,3.613,1.746,.282,.373,0,S.ashlar)
       a.box(mahogany,0,h,3.562,1.722,2.75,.267,0,S.siding)
       a.stamp(glass,0xffbc73,0,h,3.71,1.364,2.41,1,0,.43,S.pane+.57)
       a.box(trim,0,h-1.446,3.611,2.09,.295,.523,0,S.keystone)
     }
   }
   if(j<2){
     a.box(mahogany,0,4.33,4.1,3.677,4.86,.293,0,S.plank)
     a.stamp(arch,stone,0,5.237,4.309,1.75,1.5,.657,0,0,S.keystone)
     for(const u of [-1,1]){
       a.box(ash,u*1.911,3.611,4.31,.491,3.33,.56,0,S.keystone)
       a.stamp(glass,0xe49e5e,u*.715,4.692,4.297,1.223,2.643,1,0,.458,S.pane+.477)
     }
     a.box(stone,0,7.135,4.32,4.99,.197,1.04,0,S.keystone)
   }
 }
 a.frame.copy(saved)
 // Return around the end of the bridge. Keep the original deck and piers.
 a.box(0x8e6954,-22.99,19.69,2.15,7.52,.95,7.92,0,S.ashlar)
 a.box(stone,-22.95,20.173,2.16,7.69,.249,8.14,0,S.keystone)
 a.box(mahogany,-20.42,21.494,-1.82,4.24,.15,.18)
 for(let j=0;j<7;j++)a.box(ink,-18.56-.59*j,20.9,-1.82,.093,1.24,.087)
}
