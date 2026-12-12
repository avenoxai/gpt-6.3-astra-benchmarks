import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {fairway,center,wind,clip,smooth,rocks,random} from './route'
import {echo,mist,time,type State} from './sim'

const V=T.Vector3, C=T.Color
const metal=new T.MeshStandardMaterial({color:0x9e6642,metalness:.67,roughness:.33})
function glowMaterial(){
 return new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`
  varying vec3 col;
  varying vec2 pt;
  uniform float density;
  void main(){
   vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
   float radius=length(instanceMatrix[0].xyz);
   p.xy+=position.xy*radius;
   gl_Position=projectionMatrix*p;
   pt=uv*2.-1.;
   col=instanceColor*exp(-pow(length(p.xyz)*density,2.));
  }`,
 fragmentShader:`
  varying vec3 col;
  varying vec2 pt;
  void main(){
   float r=length(pt);float a=1.-smoothstep(.04,1.,r);
   gl_FragColor=vec4(col,(.82*exp(-r*6.9)+.14*a*a)*a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
 uniforms:{density:{value:.006}}
 })
}
function lamp(){
 const ribs:T.BufferGeometry[]=[]
 for(const sign of [-1,1]){
  ribs.push(new T.CylinderGeometry(.205,.205,.11,10).translate(0,sign*.46,0))
  for(let i=0;i<3;i++){
   const r=.32*Math.sqrt(1-((i+.5)*.282)**2)
   ribs.push(new T.TorusGeometry(r,.012,4,16).rotateX(Math.PI*.5).translate(0,sign*(i+.5)*.15,0))
  }
 }
 ribs.push(new T.CylinderGeometry(.05,.028,.39,6).translate(0,-.68,0))
 const frame=mergeGeometries(ribs.map(g=>g.index?g.toNonIndexed():g))
 const paper=new T.SphereGeometry(.32,14,10).scale(1,1.65,1)
 return {frame,paper}
}
export function lanterns(scene:T.Scene){
 const total=80,{frame,paper}=lamp()
 const cage=new T.InstancedMesh(frame,metal,total)
 const lamps=new T.InstancedMesh(paper,new T.MeshBasicMaterial(),total)
 const halo=new T.InstancedMesh(new T.PlaneGeometry(2,2),glowMaterial(),total)
 const sheen=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`varying vec3 tint;varying vec2 coord;void main(){tint=instanceColor;coord=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 tint;varying vec2 coord;void main(){gl_FragColor=vec4(tint,.16*exp(-5.*dot(coord,coord)));}`
 }),total)
 for(const batch of [lamps,halo,sheen])batch.setColorAt(0,new C())
 for(const batch of [cage,lamps,halo,sheen]){
  batch.frustumCulled=false;scene.add(batch)
 }
 halo.renderOrder=7;sheen.renderOrder=4
 const anchors:{x:number,s:number,phase:number,outer:boolean}[]=[]
 const rng=random(34843)
 for(const outer of [false,true]){
  for(let s=44;s<2030;s+=outer?22:s>1060&&s<1580?13:24){
   if(outer&&(s<345||s>1065))continue
   if(s>1634&&s<1760)continue
   const x=fairway(s,outer)
   anchors.push({x,s,phase:rng()*Math.PI*2,outer})
  }
 }
 const lampPos=new T.Object3D()
 const color=new C(),fire=new C(),at=new V()
 return (g:State)=>{
  const t=time(g),obscured=mist(g),pulse=echo(g)
  const range=210-110*obscured*(1-pulse)
  halo.material.uniforms.density.value=(scene.fog as T.FogExp2).density
  // Lift the fog lights together, keeping their depth order through the bridge windows.
  const age=t-g.horn
  const pass=smooth(1110,1235,g.s)*(1-smooth(1552,1597,g.s))
  const rise=g.cam ? .54 : 1.45+2.15*smooth(1492,1535,g.s)
  const crest=pass*rise*smooth(.72,2.26,age)*(1-smooth(2.75,4.18,age))
  let n=0
  function place(x:number,y:number,z:number,tint:number,light:number,scale:number,roll:number,tilt:number){
   if(n>=total||scale<.01)return
   const p=lampPos
   p.position.set(x,y,z);p.rotation.set(tilt,0,roll);p.scale.setScalar(scale);p.updateMatrix()
   cage.setMatrixAt(n,p.matrix);lamps.setMatrixAt(n,p.matrix)
   fire.set(tint).multiplyScalar(.28+light)
   color.copy(fire).lerp(new C(.98,.71,.29),clip(light-1)*.27)
   lamps.setColorAt(n,color)
   p.scale.setScalar((2.11+.22*light)*scale);p.updateMatrix()
   halo.setMatrixAt(n,p.matrix);halo.setColorAt(n,fire.multiplyScalar(.35))
   p.position.y=.11;p.scale.set(2.75*scale,1,5.26*scale);p.rotation.set(0,0,0);p.updateMatrix()
   sheen.setMatrixAt(n,p.matrix);sheen.setColorAt(n,fire)
   n++
  }
  for(const {x,s,phase,outer} of anchors){
   const d=s-g.s
   if(d<9||d>range||(g.route&&outer!==(g.route===2)&&s>375&&s<1050))continue
   const rangeFade=smooth(10,22,d)*(1-smooth(range*.72,range,d))
   const w=wind(x,s,t-.45)
   const hit=t-g.horn-Math.hypot(g.hx-x,g.hs-s)/55
   const answer=smooth(-.045,.17,hit)*(1-smooth(1.12,3.4,hit))
   const scale=rangeFade*(1-.94*obscured*(1-answer))*(s>1740?smooth(1682,1735,g.s)*.8:1)
   const reach=smooth(15,80,d)
   const drift=(.43*Math.sin(phase+t*1.6)+.4*w.x)*(1.-.69*obscured)
   const lift=crest>0&&s<=1634 ? crest*smooth(-.1,.5,hit)*smooth(9,18,d)*(1-.36*smooth(41,70,d)) : 0
   const y=1.82+.3*Math.sin(t*1.25+phase)+lift
   const steep=.18+.08*Math.cos(phase+t*2.01)
   place(x+drift,y,-s,outer?0x76decf:0xffae41,(.36+answer*3.6+reach*.61+(outer?.7:0))*rangeFade,scale*(.69+.42*reach),-.052*w.x,steep)
  }
  // Red beacons breathe above the exposed rock line, only while an echo reaches them.
  for(const [s,dx,r] of rocks){
   if(s<g.s-6||s>g.s+155)continue
   const a=t-g.horn-Math.abs(s-g.hs)/55
   const strength=smooth(-.15,.3,a)*(1-smooth(1.,3.2,a))
   if(strength>0)place(center(s)+dx,r*1.52,-s,0xfd5331,3*strength,.9*strength,0,.08)
  }
  for(const b of [lamps,cage,halo,sheen]){
   b.count=n;b.instanceMatrix.needsUpdate=true
   if(b.instanceColor)b.instanceColor.needsUpdate=true
  }
 }
}
