import * as T from 'three'
import {random,wind} from '../route'
import {time,type State} from '../sim'
import {young,adult} from './motion'
import type {physique} from './spine'

// Follow two points on the trailing edge, including the final bend in the flukes.
// Reconstruct in world space, so skips and repeated edits do not change the spray.
export function glints(scene:T.Scene,actor:ReturnType<typeof physique>,big:boolean){
 const seed=random(big?422:505)
 const size=big?10.15:1.35
 const period=big?2.63:1.57
 const history=Array.from({length:42},()=>new T.Vector3())
 const mode=new URLSearchParams(location.search).get('tail')
 const gain=mode==='bare'?0:mode==='fire'?1:.46
 const uniforms={history:{value:history},amp:{value:gain},k:{value:size},t:{value:0},span:{value:period},res:{value:0},wind:{value:new T.Vector2()}}
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 uniform vec3 history[42];
 uniform float k,t,span,res,amp;
 uniform vec2 wind;
 attribute vec4 drift;
 varying vec4 flare;
 void main(){
   float age=fract(position.x+t/span);
   float sec=age*span;
   int side=int(position.y)*21;
   float a=19.999*age;
   int b=side+int(floor(a));
   vec3 p=mix(history[b],history[b+1],fract(a));
   vec3 jet=drift.xyz;
   float th=jet.z*4.1+6.*age;
   float phase=sin(th);
   vec2 curl=vec2(cos(th),phase)*(.13+.31*age);
   p+=k*((jet*.19+vec3(curl,curl.y*.53))*(.19+age*1.76));
   p.y+=k*(.5*age-.96*age*age);
   p.xz+=wind*(sec*age*.39);
   vec4 mv=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mv;
   float point=step(.24,position.z);
   float px=res*projectionMatrix[1][1]*k/max(.34,-mv.z);
   float r=px*mix(.52+age*.72,.014+.027*drift.w*drift.w,point);
   gl_PointSize=clamp(r,1.,320.);
   float pulse=.65+.35*sin(t*6.+jet.x*24.);
   float gain=amp*smoothstep(.0,.072,age)*(1.-smoothstep(.07,1.,age));
   gain*=smoothstep(0.,1.,t-sec)*smoothstep(.0,2.3,p.y);
   gain*=pulse*min(1.,r*r)*mix(.029,.91,point);
   flare=vec4(gain,point,smoothstep(.36,.75,jet.y),position.z);
 }`,fragmentShader:`
 varying vec4 flare;
 void main(){
   vec2 p=gl_PointCoord-.5;
   float m=1.-smoothstep(.008,.495,dot(p,p)*2.+.41*length(p));
   float fade=m*m*flare.x;
   vec3 col=mix(vec3(.065,.47,1.13),vec3(1.1,.62,.18),flare.z);
   gl_FragColor=vec4(col,fade);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`})
 const geo=new T.BufferGeometry()
 const pos=[],drift=[]
 for(let i=0;i<(big?1800:1300);i++){
  pos.push(seed(),i%2,seed())
  drift.push(seed()*2-1,seed()*2-1,seed()*2-1,seed())
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('drift',new T.Float32BufferAttribute(drift,4))
 const points=new T.Points(geo,mat)
 points.name='Kuyruk pırıltısı'
 points.frustumCulled=false;points.renderOrder=4.2
 scene.add(points)
 const swim=big?adult:young
 function update(g:State,height:number,age:number){
   points.visible=gain>0
   if(!points.visible){actor.move(swim(g));return}
   for(let j=20;j>=0;j--){
     const f=swim(g,period*j/20)
     actor.move(f)
     const bend=.33*Math.cos(f.phase-4.05)
     const y=.06-.99*Math.sin(bend)
     const z=6.31+.99*Math.cos(bend)
     history[j].copy(actor.at(-1.78,y,z))
     history[j+21].copy(actor.at(1.78,y,z))
   }
   const w=wind(actor.skin.position.x,-actor.skin.position.z,time(g)-.7)
   uniforms.wind.value.set(w.x,w.z)
   uniforms.t.value=age;uniforms.res.value=height
 }
 return Object.assign(update,{hide(){points.visible=false}})
}
