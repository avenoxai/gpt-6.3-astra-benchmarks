import * as T from 'three'
import {state,time,type State} from '../sim'
import {random,smooth,wind} from '../route'
import {turbulence} from '../turbulence'
import {young,adult} from './motion'
import type {physique} from './spine'
type Actor=ReturnType<typeof physique>

// Sample points on the actual skin as the spine crosses y=0. The trajectories are
// precomputed in the local frame of the crossing so backward seeking is exact.
export function foam(scene:T.Scene,actor:Actor,big:boolean){
 const seed=random(big?3192:137)
 const g=state()
 g.child=0
 if(big){g.mother=0;g.reunionS=0;g.reunionX=0}
 const a=actor.skin.geometry.attributes
 const dots:number[]=[],vel:number[]=[],meta:number[]=[]
 const points:{x:number,y:number,z:number,last:T.Vector3,limit:number,live:boolean}[]=[]
 for(let i=0;i<a.position.count;i++){
  const kind=a.organ.getX(i)
  if(kind!==0&&kind!==3&&kind!==2)continue
  if(seed()>(big?.096:.052))continue
  points.push({x:a.position.getX(i),y:a.position.getY(i),z:a.position.getZ(i),last:new T.Vector3(),limit:(seed()-.5)*(big?3:.46),live:true})
 }
 const dt=big?6:4,ratio=60/dt
 const width=big?1:.247,rate=big?1:.39
 for(g.n=0;g.n<(big?382:211);g.n+=dt){
  const f=big?adult(g):young(g)
  actor.move(f)
  for(const p of points){
   if(!p.live)continue
   const now=actor.at(p.x,p.y,p.z)
   if(!g.n||now.y<p.limit){p.last.copy(now);continue}
   p.live=false
   const q=(p.limit-p.last.y)/Math.max(.00001,now.y-p.last.y)
   if(q<0||q>1)continue
   const v=now.clone().sub(p.last).multiplyScalar(ratio)
   const origin=p.last.lerp(now,q)
   const start=(g.n+(q-1)*dt)/60
   const side=Math.sign(p.x)
   for(let j=0;j<4;j++){
    const plume=j===0
    const thrust=seed()**1.3,drag=plume?.31:.58
    const d=side*rate*(2.6+10.55*thrust)
    const r=plume?(1.4+4.2*seed()):(.053+.175*seed()**2)
    const opacity=plume?(.025+seed()*.046)*(big?.87:.53):.27+seed()*.62
    dots.push(origin.x+(seed()-.5)*width,origin.y,origin.z+(seed()-.5)*width)
    vel.push(v.x*drag+d*Math.cos(f.heading)+(seed()-.5)*width*9.,
       v.y*(.43+.38*seed())+(plume?6.:14.)*rate*thrust,
       v.z*drag+d*Math.sin(f.heading)+(seed()-.5)*width*10.)
    meta.push(start+seed()*.19,plume?-r*width:r*width,opacity,seed())
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(dots,3))
 geometry.setAttribute('jet',new T.Float32BufferAttribute(vel,3))
 geometry.setAttribute('info',new T.Float32BufferAttribute(meta,4))
 const uniforms={t:{value:0},h:{value:0},flow:{value:new T.Vector2()},field:{value:turbulence()},k:{value:rate}}
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float t,h,k;
   uniform vec2 flow;
   attribute vec3 jet;
   attribute vec4 info;
   varying vec4 grain;
   void main(){
    float u=t-info.x,plume=step(info.y,0.);
    float life=mix(.45,1.,k)*(.92+1.54*info.w)+.9*plume;
    if(u<=0.||u>life){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
    float f=u/life;
    float drag=.51+plume*.39;
    float along=(1.-exp(-drag*u))/drag;
    vec3 p=position+jet*along;
    p.xz+=flow*(u-along)*.58;
    p.y-=mix(4.88,1.59,plume)*u*u;
    vec4 center=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*center;
    float sz=abs(info.y)*h*projectionMatrix[1][1]/max(.3,-center.z);
    sz*=mix(1.,.63+f*1.63,plume);
    gl_PointSize=clamp(sz,1.,512.);
    float gain=smoothstep(-.6,.49,p.y)*smoothstep(.0,.13,f)*(1.-smoothstep(.27,1.,f));
    float size=min(1.,sz);
    grain=vec4(plume,info.z*gain*size*size,info.w,u);
   }`,
  fragmentShader:`
   uniform sampler2D field;
   varying vec4 grain;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float r=length(p);
    float weight=grain.y;
    vec3 col;
    if(grain.x>.5){
     vec4 q=texture2D(field,p*.3+grain.zz+vec2(grain.w*.012,grain.w*.046));
     float mask=1.-smoothstep(.0,.49,r+.23*(q.g-.5));
     mask*=.33+1.24*q.a;
     col=mix(vec3(.03,.095,.22),vec3(.31,.48,.64),q.r);
     weight*=mask;
    }else{
     weight*=1.-smoothstep(.07,.49,r);
     col=mix(vec3(.43,1.01,1.48),vec3(1.31,.81,.38),smoothstep(.68,.93,grain.z));
     col*=.82+sin(grain.z*302.+grain.w*4.05)*.36;
    }
    gl_FragColor=vec4(col,weight);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 const sys=new T.Points(geometry,material)
 sys.name=big?'Açılan bulut':'İlk nefes';sys.frustumCulled=false;sys.renderOrder=4.3
 scene.add(sys)
 const hidden=location.search.includes('nofoam')
 return (s:State,height:number)=>{
  const start=big?s.mother:s.child
  const age=time(s)-start
  sys.visible=!hidden&&start>=0&&age>0&&age<(big?9:6.5)
  if(!sys.visible)return
  const x=big?s.reunionX??-57:.45,y=big?s.reunionS??2070:s.childS??1670
  const w=wind(x,y,time(s)-.21)
  sys.position.set(x,0,-y)
  uniforms.flow.value.set(w.x,w.z)
  uniforms.t.value=age;uniforms.h.value=height
 }
}
