import * as T from 'three'
import {turbulence} from './turbulence'
import {time,type State} from './sim'
import {clip,random,smooth,wind} from './route'
import type {lighting} from './light'

const rows=110, pieces=14, particles=2304
const foam=`
uniform sampler2D foam;
uniform float t,density;
varying vec3 point;
varying vec3 ribbon;
varying float energy;
void main(){
 vec2 q=vec2(point.x*.38-t*.18,point.z*.276+t*.083);
 vec4 a=texture2D(foam,q*.14);
 vec4 b=texture2D(foam,q*.57+a.rg*.2);
 vec4 c=texture2D(foam,q*1.7+b.rg*.26);
 float age=ribbon.y;
 float edge=ribbon.x+(a.g-.5)*.22+(b.r-.5)*.165;
 float mass=1.-abs(edge);
 float spread=1.-smoothstep(.0,.98,abs(ribbon.x));
 float swirl=.21+(.42*b.r+.31*a.g+.31*c.g);
 float fringe=1.-smoothstep(.0,.44,abs(edge-.48*(a.r-.5)));
 float filament=1.-smoothstep(.0,.14,abs(edge*.89+(b.b-.52)*.67));
 float threads=.24+smoothstep(.43,.79,b.b*.48+c.g*.52);
 float froth=smoothstep(.38,.76,mass*.57+swirl*.47-age*.46);
 float bubble=smoothstep(.54,.78,c.b*.32+b.a*.68);
 float alpha=energy*spread*(.18+.51*froth+.81*fringe*threads+filament*threads+.66*bubble);
 alpha*=exp(-pow(length(point-cameraPosition)*density,2.));
 vec3 col=mix(vec3(.78,.16,.019),vec3(1.90,.82,.16),smoothstep(.5,1.,swirl+fringe*.085));
 col+=vec3(1.83,.94,.37)*(filament*.37+bubble*.88)*froth;
 gl_FragColor=vec4(col,clamp(alpha,0.,.99));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
const ribbonVertex=`
 attribute vec4 params;
 varying vec3 point;
 varying vec3 ribbon;
 varying float energy;
 void main(){
  point=position;ribbon=params.xyz;energy=params.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`
const sparkVert=`
 attribute vec3 glow;
 varying vec3 light;
 uniform float resolution;
 uniform float density;
 void main(){
 vec4 vp=viewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*vp;
 gl_PointSize=clamp(resolution*glow.x/(-vp.z),1.,28.);
 light=vec3(glow.x,glow.y*exp(-pow(length(vp.xyz)*density,2.)),glow.z);
 }`
const sparkFrag=`
 varying vec3 light;
 void main(){
 vec2 pt=(gl_PointCoord-.5)*2.;
 float r=dot(pt,pt);
 float a=max(0.,1.-r);
 float alpha=light.y*(.68*a*a+.32*exp(-r*17.));
 vec3 col=mix(vec3(1.5,.45,.03),vec3(2.1,1.22,.31),light.z);
 gl_FragColor=vec4(col,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
export function createWake(scene:T.Scene,rig:ReturnType<typeof lighting>){
 const uniforms={t:{value:0},density:rig.uniforms.density,foam:{value:turbulence()},resolution:{value:1080}}
 const width=pieces+1
 const count=width*rows*2
 const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const attrs=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',pos);geom.setAttribute('params',attrs)
 const indices:number[]=[]
 for(let j=0;j<(rows-1)*2;j++)for(let i=0;i<pieces;i++){
  const k=j*width+i
  indices.push(k,k+1,k+width*2,k+1,k+1+width*2,k+width*2)
 }
 geom.setIndex(indices)
 const mat=new T.ShaderMaterial({uniforms,vertexShader:ribbonVertex,fragmentShader:foam,transparent:true,depthWrite:false,side:T.DoubleSide})
 mat.forceSinglePass=true
 const sheet=new T.Mesh(geom,mat);sheet.frustumCulled=false;sheet.renderOrder=5
 scene.add(sheet)
 const sparks=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(particles*3),3).setUsage(T.DynamicDrawUsage)
 const sizes=new T.BufferAttribute(new Float32Array(particles*3),3).setUsage(T.DynamicDrawUsage)
 sparks.setAttribute('position',points);sparks.setAttribute('glow',sizes)
 const dots=new T.Points(sparks,new T.ShaderMaterial({uniforms,vertexShader:sparkVert,fragmentShader:sparkFrag,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 dots.frustumCulled=false;dots.renderOrder=6;scene.add(dots)
 const centers=new Float32Array(rows*2*6)
 const rand=random(2129)
 const specks=Array.from({length:particles},()=>[rand(),rand()-.5,rand(),rand(),rand(),rand()])
 return (g:State,height:number)=>{
  const t=time(g)
  uniforms.t.value=t;uniforms.resolution.value=height
  const amount=Math.min(rows,1+g.wake.length)
  sheet.visible=dots.visible=amount>1
  if(amount<2)return
  const phase=g.n%5
  for(let j=0;j<amount;j++){
   const [x,s,a,v]=j===0?[g.x,g.s,g.a,g.v]:g.wake[j-1]
   const ca=Math.cos(a),sa=Math.sin(a)
   const age=j===0?0:(phase+5*(j-1))/60
   const life=clip(age/(6.7+2.2*g.boost))
   const w=wind(x,s,t-age*.83)
   const drive=smooth(.25,3.6,Math.abs(v))
   const fade=drive*(1-smooth(.13,1,life))
   const force=smooth(1,13,Math.abs(v))
   const expansion=age*(.65+.39*force)
   const surge=.24*Math.sin(x*.41+s*.5-t*1.25)*Math.min(1,age)
   const half=.78+.46*force+Math.min(1.74,age*.39)
   for(let side=0;side<2;side++){
    const sign=side*2-1
    const shift=sign*(2.42+expansion+surge)
    const d=7.55+smooth(0,.59,age)*.67
    const px=x-sa*d+shift*ca+w.x*age*.26
    const pz=-s+ca*d+shift*sa+w.z*age*.142
    const py=.15+force*.12+g.boost*.21*Math.exp(-age)+Math.sin(s*.72+t*2.2)*.1
    const index=(j*2+side)*6
    centers.set([px,py,pz,half,fade,age],index)
    for(let i=0;i<width;i++){
     const k=(j*2+side)*width+i
     const r=2*i/pieces-1
     const dx=r*half*(1+.13*Math.sin(.56*s+1.73*t+side))
     const wave=Math.sin(3.6*r+.24*s+sign*2*t)*.082+Math.cos(3.2*r+.73*s-t)*.072
     pos.setXYZ(k,px+ca*dx,py+wave-.14*r*r,pz+sa*dx)
     attrs.setXYZW(k,r,life,sign,fade*(.74+force*.22)*(.34+.66*smooth(0,.23,age)))
    }
   }
  }
  pos.needsUpdate=attrs.needsUpdate=true
  geom.setDrawRange(0,(amount-1)*2*pieces*6)
  let n=0
  for(let i=0;i<particles;i++){
   const [delay,offset,start,scale,bright,lift]=specks[i]
   const age=(t+delay*6)%6
   const jf=1+(age*60-phase)/5
   const j=Math.floor(jf),mix=jf-j
   if(j<0||j+1>=amount)continue
   const h=(2*j+i%2)*6
   const fade=centers[h+4]
   if(fade<=.01)continue
   const half=centers[h+3]
   const life=age/6
   const x=centers[h]+(centers[h+12]-centers[h])*mix
   const z=centers[h+2]+(centers[h+14]-centers[h+2])*mix
   const y=centers[h+1]+(centers[h+13]-centers[h+1])*mix
   const diffusion=offset*half*(1.8+1.6*life)
   const jump=lift*lift*Math.abs(Math.sin(age*(2.8+scale)))*Math.exp(-.57*age)*(1+.5*g.boost)
   points.setXYZ(n,x+diffusion,y+.015+jump+(start-.5)*.36,z+scale*.4+life*(start-.5)*1.5)
   sizes.setXYZ(n,(.025+scale**3*.185)*(1+.44*g.boost),fade*(1-smooth(.6,1,life))*(.21+.5*bright),bright)
   n++
  }
  points.needsUpdate=sizes.needsUpdate=true
  sparks.setDrawRange(0,n)
 }
}
