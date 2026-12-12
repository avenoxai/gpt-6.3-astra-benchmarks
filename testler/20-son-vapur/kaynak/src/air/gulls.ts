import * as T from 'three'
import gull from './gull.json'
import {center,wind,clip,smooth,random} from '../route'
import {type State,time} from '../sim'

const {sin,cos,PI}=Math
export function gulls(scene:T.Scene){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(gull.xyz,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(gull.norm,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(gull.rgb,3))
 geo.setIndex(gull.idx)
 const max=48
 const attributes=new T.InstancedBufferAttribute(new Float32Array(max*2),2)
 geo.setAttribute('flight',attributes)
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.81})
 mat.onBeforeCompile=s=>{
  s.vertexShader=`
   attribute vec2 flight;
   vec3 flex(vec3 v,vec3 q,float w){
    float span=abs(q.x);
    if(span<.061||q.z>.198)return v;
    float side=sign(q.x);
    float flap=flight.x;
    float power=flight.y;
    float blend=smoothstep(.061,.155,span)*side;
    float a=(.04+power*.79*sin(flap))*blend;
    float b=(power*.52*sin(flap-1.31)+.10)*blend*smoothstep(.34,.55,span);
    vec2 wing=w*vec2(side*.07,.035);
    vec2 wrist=w*vec2(side*.4,.126);
    v.xy=wrist+mat2(cos(b),sin(b),-sin(b),cos(b))*(v.xy-wrist);
    v.xy=wing+mat2(cos(a),sin(a),-sin(a),cos(a))*(v.xy-wing);
    v.z+=w*power*sin(flap-.7)*.052*span;
    return v;
   }
  `+s.vertexShader
  s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=flex(normal,position,0.);')
   .replace('#include <begin_vertex>','vec3 transformed=flex(position,position,1.);')
 }
 const flock=new T.InstancedMesh(geo,mat,max)
 flock.castShadow=false;flock.frustumCulled=false;flock.name='Karayel • martılar'
 scene.add(flock)
 const r=random(32965)
 const paths=[[-1,25,12,6],[99,28,14,7],[187,23,16,9],[328,41,15.2,7],[612,11,22,4],[953,17,25,4],[1014,33,19,6],[1592,27,24,3],[1812,42,22,4]]
 const gulls=paths.flatMap(([s,width,y,n])=>Array.from({length:n},(_,i)=>({
   s:s+7*r(),x:center(s),y:y+(r()-.5)*6,phase:i*.51+r()*.28,width:width*(.53+.4*r()),rate:(.25+.16*r())*(s<50?-1:1),scale:.82+r()*.47,
   span:12+18*r(),cycle:r()*PI
 })))
 const o=new T.Object3D()
 return (g:State)=>{
  const t=time(g)
  let count=0
  function set(x:number,y:number,z:number,dx:number,dy:number,dz:number,bank:number,scale:number,phase:number,power:number){
   if(count>=max)return
   o.position.set(x,y,z);o.scale.setScalar(scale)
   o.rotation.set(Math.atan2(dy,Math.hypot(dx,dz)),-Math.atan2(dx,-dz),bank,'YXZ')
   o.updateMatrix();flock.setMatrixAt(count,o.matrix)
   attributes.setXY(count++,phase,power)
  }
  for(const b of gulls){
   if(Math.abs(g.s-b.s)>237)continue
   const a=t*b.rate+b.phase,flap=t*16.1+b.cycle,beat=clip((sin(t*1.1+b.phase*4)-.13)*1.78)
   const w=wind(b.x,b.s,t-.61)
   const x=b.x+b.width*cos(a)+w.x*1.1,z=-b.s+b.span*sin(a)+w.z*.53
   const along=(z+g.s)*cos(g.a)-(x-g.x)*sin(g.a)
   const across=(x-g.x)*cos(g.a)+(z+g.s)*sin(g.a)
   // Ride the rising air in the warm plume behind the twin funnels.
   const updraft=(1-smooth(5,29,Math.abs(across-3)))*smooth(4,24,along)*(1-smooth(38,58,along))
   const y=b.y+1.67*sin(1.8*a)+.083*sin(flap)*beat+7*updraft
   const dx=-b.width*b.rate*sin(a),dz=b.span*b.rate*cos(a)
   set(x,y,z,dx,2.8*b.rate*cos(a),dz,-b.rate*(.71+.32*cos(a)),b.scale,flap,beat)
  }
  // A real, near pass between the ship and the pier, with the inner wing folded on the bank.
  if(t> -2&&t<12&&g.s<130){
   for(let i=0;i<3;i++){
    const u=t-i*.62
    const x=31-8.65*u,y=11.47+.56*i-2.31*Math.sin(.69*u),z=9.1-1.37*u*u-1.76*i
    set(x,y,z,-8.65,-1.59*cos(.69*u),-2.74*u,-.19+.24*sin(.64*u),1.17,u*16+i,smoothBeat(u))
   }
  }
  attributes.needsUpdate=true;flock.instanceMatrix.needsUpdate=true;flock.count=count
 }
}
function smoothBeat(t:number){return clip(.62+Math.sin(t*1.57))}
