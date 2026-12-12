import * as T from 'three'
import {District} from '../../city/stone'

const {cos,sin,abs,PI}=Math
const oak=0x935332,tar=0x2e231f,mahogany=0x873020,cream=0xffdfaa,
      rope=0xb1865c,paint=0x247070,iron=0x363139,edge=0xedb566
const beam=new T.BoxGeometry()
const oval=new T.SphereGeometry(.5,10,6)
const fish=new T.SphereGeometry(.5,6,4)
const hoop=new T.TorusGeometry(.5,.036,4,14).rotateX(-PI/2)

// A single double-ended fishing boat. -Z is the long stem, +Z is the low
// afterdeck. Stations have slightly different beam, rake and sheer fore/aft.
function station(u:number,level:number){
 const point=abs(u),flare=.078+.922*(1-u*u)*(1-u*.076)
 return {
  x:(.115+Math.pow(level,.48)*1.09)*flare,
  y:-.86+level*(1.79+point**2.65*(.52-.22*u))+.20*point**4,
  z:u*(3.78+.81*level*point)
 }
}

function planks(a:District) {
 const finish=(c:number)=>new T.Color(c)
 // Include the laps and proud rub rails in the profile so the edges catch
 // the sun at a grazing angle. No thin coplanar overlays on the waterline.
 const levels=[
  [0,.23,tar,0],[.23,.42,0x512f29,0],[.42,.54,mahogany,0],[.54,.64,0x9b3828,0],
  [.64,.73,0x743221,0],[.73,.788,cream,.016],[.788,.88,paint,.01],
  [.88,.926,edge,.043],[.926,.98,0x762f23,0],[.98,1.012,tar,.06]
 ]
 const b=a.masses,n=new T.Vector3(),cross=new T.Vector3()
 const p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3(),s=new T.Vector3()
 function panel(c:T.Color) {
  const base=b.xyz.length/3
  n.subVectors(q,p).cross(cross.subVectors(s,p)).normalize()
  for(const v of [p,q,r,s]){
   b.xyz.push(v.x,v.y,v.z);b.normals.push(n.x,n.y,n.z)
   b.rgb.push(c.r,c.g,c.b);b.finish.push(0,1)
  }
  b.indices.push(base,base+1,base+2,base,base+2,base+3)
 }
 for(const sign of [-1,1]) {
  for(const [i,[lo,hi,color,lap]] of levels.entries()){
   const wood=finish(color)
   for(let j=0;j<20;j++){
    const u=sign*(j-10)/10,v=sign*(j-9)/10
    const l=station(u,lo),m=station(u,hi),h=station(v,hi),k=station(v,lo)
    const x=sign*(lap+.012)
    const prev=i===0?0:levels[i-1][3]
    p.set(sign*l.x+x,l.y,l.z);s.set(sign*k.x+x,k.y,k.z)
    q.set(sign*(l.x+prev),l.y,l.z);r.set(sign*(k.x+prev),k.y,k.z)
    panel(finish(tar))
    q.set(sign*(m.x+lap),m.y,m.z);r.set(sign*(h.x+lap),h.y,h.z)
    panel(wood)
    if(hi>1){
     p.copy(q);s.copy(r);q.x-=sign*.18;r.x-=sign*.18
     panel(finish(edge))
    }
   }
  }
  for(let j=0;j<9;j++){
   const l=station(sign*j/9,1.029),m=station(sign*(j+1)/9,1.029)
   for(const side of [-1,1])a.rail(0x693020,[side*l.x,l.y,l.z],[side*m.x,m.y,m.z],.068)
  }
  const tip=station(sign,1)
  a.rail(oak,[0,-.75,3.74*sign],[0,tip.y+.16,sign*4.69],.197)
  a.box(edge,0,tip.y+.1,4.65*sign,.234,.102,.236)
 }
 // Run the sole between the ribs. Narrower planks toward the ends keep
 // the edges inside the planking, including where the cutwater draws up.
 for(let i=-20;i<20;i++){
  const l=station(i*.05,.71),m=station((i+1)*.05,.71)
  p.set(-l.x,l.y,l.z);q.set(-m.x,m.y,m.z)
  r.set(m.x,m.y,m.z);s.set(l.x,l.y,l.z)
  panel(finish(i%2?oak:0xac6243))
  const k=station(i*.05,0),d=station((i+1)*.05,0)
  p.set(k.x,k.y,k.z);q.set(d.x,d.y,d.z);r.set(-d.x,d.y,d.z);s.set(-k.x,k.y,k.z)
  panel(finish(tar))
 }
 for(let j=-3;j<=3;j++){
  const l=station(j/4,.89),wide=Math.abs(j)===2
  const end=station(Math.abs(j)/4+(wide?.082:.029),.85)
  const half=Math.min(end.x,l.x)*.95
  a.box(wide?paint:0x783b24,0,.764,l.z,half*2,.11,wide?.74:.28)
  for(const side of [-1,1]){
   a.box(tar,half*.785*side,.619,l.z,.092,.251,.142)
   a.frustum(iron,half*.895*side,.822,l.z,.042,.014,.042,1,6)
  }
 }
}

// The mismatched canvas panels bend toward the ridge. The canopy stays low
// enough to leave open sky between the skiff and the background rooftops.
function awning(a:District){
 for(const sign of [-1,1]){
  a.rail(oak,[sign*.87,.76,1.19],[sign*.87,2.07,1.19],.067)
  a.rail(oak,[sign*.44,.76,3.22],[sign*.72,2.03,3.33],.069)
  a.rail(tar,[sign*.97,2,1.05],[sign*.84,2,3.45],.063)
  a.rail(rope,[sign*.96,2.04,1.06],[sign*1.17,.94,.62],.023)
  a.rail(rope,[sign*.82,2.04,3.38],[sign*.244,1.216,4.18],.023)
  for(let i=0;i<10;i++){
   const z=1.185+i*.237,c=i===1||i===8?cream:i%2?0xd47b40:0xc86134
   const edge=.985-i*.014
   const droop=.038*cos(i*PI/4.5)
   a.stamp(beam,c,sign*edge/2,2.167+droop,z,edge*1.069,.08,.239,0,0,0,-sign*.316)
   a.box(c,sign*edge,1.914+droop,z,.055,.258,.249)
   a.box(0x68271b,sign*edge,1.795+droop,z,.071,.035,.249)
  }
 }
 a.rail(oak,[0,2.31,1.04],[0,2.31,3.49],.11)
 // Slung lamp under the front of the roof, with light confined to the wood.
 a.rail(iron,[0,2.327,1.15],[0,1.978,1.15],.035)
 a.beacon(0xff9d39,0,1.801,1.15,.291,.369,3.4)
 a.frustum(iron,0,2.023,1.15,.4,.157,.4,.38)
 a.frustum(tar,0,1.586,1.15,.363,.101,.363,1.1)
 for(const sign of [-1,1])a.box(iron,0,1.8,1.15+sign*.147,.023,.427,.023)
}

function gear(a:District){
 // Fine fibres and individual fish resolve only close to the camera.
 const b=a.masses
 const base=b.indices.concat(b.detail,b.trim)
 b.indices.length=b.detail.length=b.trim.length=0
 for(const [x,z] of [[-.392,-1.91],[.373,-2.09],[.291,2.16],[-.382,1.85]]){
  a.frustum(rope,x,.982,z,.445,.398,.445,1.38,9)
  base.push(...b.trim);b.trim.length=0
  for(let i=0;i<=5;i++){
   const r=.462+i*.036
   a.stamp(hoop,i%2?0x754125:0xd79e69,x,.804+i*.073,z,r,.637,r)
  }
  a.frustum(0x572e23,x,1.193,z,.54,.023,.54,1)
  for(let i=0;i<5;i++){
   const px=x+cos(i*2.7)*.147,pz=z+sin(i*2.7)*.122,y=1.202+.065*a.r(),theta=i*.8+a.r()
   a.stamp(fish,i%2?0x758f9f:0xbcc2bd,px,y,pz,.082,.075,.232,theta)
   a.stamp(fish,0x536571,px+sin(theta)*.129,y,pz+cos(theta)*.129,.097,.034,.064,theta)
   a.stamp(fish,iron,px-sin(theta)*.073,y+.026,pz-cos(theta)*.073,.023,.025,.02)
  }
  b.detail.push(...b.trim);b.trim.length=0
 }
 for(let j=0;j<8;j++){
  a.stamp(hoop,rope,.07+.026*sin(j),.815+j*.039,-3.21,.861,.591,.591,cos(j)*.144)
 }
 b.detail.push(...b.trim);b.trim.length=0
 for(const sign of [-1,1]){
  // Woven fenders under the gunwale.
  for(const u of [-.64,.43]){
   const p=station(u,1)
   a.rail(rope,[sign*(p.x-.126),p.y+.026,p.z],[sign*(p.x+.19),p.y-.065,p.z],.042)
   a.stamp(oval,rope,sign*(p.x+.098),p.y-.275,p.z,.23,.535,.258,0,0,0,-sign*.18)
   a.stamp(hoop,tar,sign*(p.x+.098),p.y-.218,p.z,.232,.418,.24)
  }
  a.frustum(iron,sign*1.182,1.032,.135,.081,.225,.081,1,8)
 }
 b.indices.push(...base,...b.trim);b.trim.length=0
}
export function hull(){
 const a=new District('Sandal',532)
 planks(a);awning(a);gear(a)
 return a.masses.build()
}
