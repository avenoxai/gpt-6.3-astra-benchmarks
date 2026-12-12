import * as T from 'three'
import {wind,fairway,smooth,random} from '../../route'
import {type State,time,echo,mist} from '../../sim'

// Each parcel lives in world space. Absolute time and cell seed determine
// its birth and advection, so a replay can seek directly to any frame.
const vertex=`
attribute vec4 origin;
attribute vec4 motion;
attribute vec4 style;
uniform float height;
uniform float density;
varying vec4 tint;
varying vec3 shape;
void main(){
 float u=position.x,v=position.y;
 float phase=motion.w;
 vec3 fwd=normalize(vec3(motion.x,0.,motion.y));
 vec3 right=vec3(-fwd.z,0.,fwd.x);
 vec3 up=vec3(0.,1.,0.);
 vec3 p=origin.xyz;
 float d=distance(p,cameraPosition);
 float a=origin.w*smoothstep(2.2,6.,d)*exp(-d*d*density*density);
 vec3 col;
 if (style.z<.5){
   // A streak close to the lens must never draw over the whole hull.
   float lag=(1.-u)*motion.z*mix(.48,1.,smoothstep(6.,19.,d));
   a*=smoothstep(5.,15.,d);
   p-=fwd*lag;
   p+=right*(.29*(sin(phase-lag*.88)-sin(phase))+.08*lag*cos(phase));
   p.y+=.29*(sin(phase*1.42-lag*.78)-sin(phase*1.42));
   vec3 eye=normalize(cameraPosition-p);
   vec3 lateral=cross(eye,fwd);
   float span=length(lateral);
   float pix=d/(height*projectionMatrix[1][1]);
   float width=max(style.y,3.6*pix);
   float twist=.31*sin(phase*2.1+u*9.)*sin(3.14159*u);
   p+=lateral/max(.035,span)*(v+twist)*width;
   a*=mix(.47,1.,smoothstep(0.,.64,span))*sqrt(min(1.,style.y/width));
   col=mix(vec3(2.35,1.14,.25),vec3(.42,1.79,1.5),style.x);
 }else{
   // A cupped petal with a curled edge. Angular speed varies by seed.
   float roll=phase*2.24+sin(phase*1.9);
   float pitch=.37+.71*sin(phase);
   vec3 side=cos(roll)*right+sin(roll)*up;
   vec3 normal=cross(side,fwd);
   vec3 travel=fwd*cos(pitch)+normal*sin(pitch);
   float arc=pow(max(.0,sin(3.14159265*u)),.61)*(.235+.31*u);
   p+=motion.z*((u-.5-.072*exp(-v*v*18.)*u*u*u)*travel+arc*v*side+normal*(.19*v*v*arc-.16*sin(3.14159*u)));
   float glint=abs(dot(normal,normalize(cameraPosition-p)));
   col=mix(vec3(1.18,.27,.25),vec3(1.7,.87,.82),style.y)*(.67+.62*glint);
   col*=1.-.21*u;
 }
 shape=vec3(u,v,style.z);
 tint=vec4(col,a);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
const fragment=`
varying vec4 tint;
varying vec3 shape;
void main(){
 float u=shape.x,v=abs(shape.y);
 vec4 c=tint;
 if(shape.z<.5){
   float along=(1.-u)*10.;
   float head=exp(-along*along);
   float fibre=exp(-v*v*13.)*.77+exp(-v*v*3.8)*.19;
   float edge=(v-.47)*7.;
   fibre+=.14*exp(-edge*edge)*sin(u*3.141592);
   c.a*=smoothstep(.01,.89,u)*(1.-smoothstep(.965,1.,u))*fibre*(.64+.55*head);
   c.rgb+=vec3(.57,.33,.19)*head;
 }else{
   c.rgb+=vec3(.32,.14,.09)*exp(-v*12.);
   c.a*=1.-smoothstep(.83,1.,v);
 }
 gl_FragColor=c;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`

export function currents(scene:T.Scene,params:URLSearchParams){
 const mode=params.get('current')??'both'
 if(mode==='off')return (_g:State,_height:number)=>{}
 const leaves=mode!=='silk', threads=mode!=='petal'
 const cap=640
 const geometry=new T.InstancedBufferGeometry()
 const coords:number[]=[],indices:number[]=[]
 for(let i=0;i<=10;i++){
  for(let j=-1;j<2;j++)coords.push(i/10,j,0)
  if(i)for(let j=0;j<2;j++){
   const k=3*(i-1)+j
   indices.push(k,k+1,k+3,k+1,k+4,k+3)
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));geometry.setIndex(indices)
 function attribute(key:string){
  const data=new T.InstancedBufferAttribute(new Float32Array(4*cap),4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute(key,data);return data
 }
 const origin=attribute('origin'),motion=attribute('motion'),style=attribute('style')
 const uniforms={height:{value:1080},density:{value:.005}}
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,
   transparent:true,depthWrite:false,side:T.DoubleSide})
 material.forceSinglePass=true
 const field=new T.Mesh(geometry,material)
 field.name='Zakkum • rüzgar izleri';field.frustumCulled=false;field.renderOrder=6
 scene.add(field)
 const rand=random(142539)
 type Seed={petal:boolean,lateral:number,altitude:number,wobble:number,rate:number,age:number,size:number,shine:number,span:number}
 const cells:{s:number,x:number,seeds:Seed[],outer:boolean}[]=[]
 for(const outer of [false,true]){
  for(let s=62;s<1620;s+=6.5){
   if(outer&&(s<342||s>1060))continue
   const seeds=[]
   for(let j=0;j<7;j++){
    const petal=j>2
    const spread=petal?12:10.5
    seeds.push({petal,lateral:(2*rand()-1)*spread,altitude:petal?1.8+9*rand():1.6+3.9*rand(),
      wobble:rand()*Math.PI*2,rate:rand()*.95+1.3,age:rand(),size:rand(),shine:rand(),
      span:2.6+rand()*3.25})
   }
   cells.push({s,x:fairway(s,outer),seeds,outer})
  }
 }
 return (g:State,height:number)=>{
   const t=time(g)
   field.visible=g.s>-30&&g.s<1710&&t>=0
   if(!field.visible)return
   const obscured=mist(g),reply=echo(g)
   uniforms.height.value=height
   uniforms.density.value=(scene.fog as T.FogExp2).density
   const ca=Math.cos(g.a),sa=Math.sin(g.a),departure=smooth(0,1.5,t)
   let n=0
   for(const cell of cells){
    if(Math.abs(cell.s-g.s)>136||Math.abs(cell.x-g.x)>145) continue
    for(const seed of cell.seeds){
     const {petal,rate,age,wobble,span,shine,size}=seed
     if(petal ? !leaves : !threads)continue
     const f=(t/span+age)%1
     const life=smooth(0,.18,f)*(1-smooth(.72,1,f))
     if(life<.002)continue
     // Midpoint quadrature follows the same wind field as the hull and windsocks.
     const dt=(f-.5)*span
     const phase=t*rate+wobble
     const x0=cell.x+seed.lateral
     const v0=wind(x0,cell.s,t-dt)
     const w=wind(x0+.5*dt*v0.x,cell.s-.5*dt*v0.z,t-.5*dt)
     const x=x0+dt*w.x+(petal ? .61:.28)*Math.sin(phase*.84)
     const s=cell.s-dt*w.z
     const range=Math.hypot(x-g.x,s-g.s)
     if(range>102)continue
     const y=seed.altitude+(petal ? .64:.36)*Math.sin(phase*1.42)-(petal ? .57*dt:0)
     const separation=(x-g.x)*ca-(s-g.s)*sa
     const beam=smooth(10,19,range)
     const clear=beam+(1-beam)*smooth(3.6,5.6,Math.abs(separation))
     const coast=smooth(10,68,s)*(1-smooth(1540,1620,s))
     const lifeAtSea=(1-smooth(72,102,range))*clear*life*coast*departure
     const pulse=t-g.horn-Math.hypot(x-g.hx,s-g.hs)/55
     const lit=smooth(-.1,.25,pulse)*(1-smooth(1.4,3.2,pulse))
     const speed=Math.hypot(w.x,w.z)
     const drive=smooth(3.8,6.9,speed)
     const fork=smooth(284,330,s)*(1-smooth(389,436,s))
     const accent=1+obscured*(.52*lit+.19*reply-.22)+.35*fork
     const alpha=lifeAtSea*(petal ? .91:(.32+drive*.155+lit*.17)*accent)*(.57+.43*shine)
     if(alpha<.003||n>=cap)continue
     const len=petal ? .138+.142*size:speed*(.28+.49*size)*(1+.27*fork)
     origin.setXYZW(n,x,y,-s,alpha)
     motion.setXYZW(n,w.x,w.z,len,phase)
     const cool=cell.outer?smooth(330,356,s)*(1-smooth(1030,1075,s)):0
     style.setXYZW(n,cool,petal?shine:.057+.072*shine,petal?1:0,0)
     n++
    }
   }
   geometry.instanceCount=n
   origin.needsUpdate=motion.needsUpdate=style.needsUpdate=true
 }
}
