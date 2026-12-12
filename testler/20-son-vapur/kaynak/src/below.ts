import { installLowerGate, type Openings } from './footprint'
import * as T from 'three'
import {random,smooth,clip} from './route'
import {type State,time} from './sim'
import {turbulence} from './turbulence'

const pi=Math.PI, sin=Math.sin,cos=Math.cos
const level=-2140,extent=11000
// A second, distant strait. Both road lamps and building footprints follow its bends.
function strait(z:number){return 660*sin(z*.00135)+297*sin(z*.0025+1.8)-270}
function bank(z:number,side:number){return strait(z)+side*(279+111*cos(z*.0033+.31)+52*sin(z*.0066+side)+26*sin(z*.016))}
function hill(x:number,z:number){
 return (40+74*cos(x*.0031+z*.0018)+96*Math.sin(z*.0023-x*.00081))*smooth(388,1600,Math.abs(x-strait(z)))+13
}
const vertex=`
varying vec3 tint;
varying vec3 w;
varying vec3 norm;
void main(){
 tint=instanceColor;
 w=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 norm=mat3(instanceMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`
const fragment=`
 varying vec3 tint;
 varying vec3 w;
 varying vec3 norm;
 uniform float t;
 uniform sampler2D field;
 void main(){
 vec3 n=normalize(norm);
 float lit=.56+.35*dot(n,normalize(vec3(.4,1.,.15)));
 float win=step(.48,fract(w.y*.22))*step(.52,fract((w.x+w.z)*.19));
 float detail=texture2D(field,w.xz/400.).g;
 vec3 col=tint*lit*.64;
 if(n.y<.9)col+=vec3(.64,.19,.021)*win*smoothstep(.52,.72,detail)*.27;
 col=mix(col,vec3(.026,.037,.079),smoothstep(1970.,8180.,length(w-cameraPosition)));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function underworld(scene:T.Scene){
 const rng=random(8736)
 const uniforms={field:{value:turbulence()},t:{value:0}}
 const geom=new T.PlaneGeometry(extent*2,extent*2).rotateX(-pi*.5)
 const land=new T.Mesh(geom,new T.ShaderMaterial({uniforms,
 vertexShader:`varying vec3 w;void main(){
  w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 }`,
 fragmentShader:`
 varying vec3 w;uniform sampler2D field;uniform float t;
 void main(){
  float z=w.z;
  float dx=w.x-(660.*sin(z*.00135)+297.*sin(z*.0025+1.8)-270.);
  float shore=abs(dx)-(279.+111.*cos(z*.0033+.31)+52.*sin(z*.0066+sign(dx))+26.*sin(z*.016));
  vec4 a=texture2D(field,w.xz/7400.);
  vec4 b=texture2D(field,w.xz/970.+a.rg*.11);
  float glow=smoothstep(.46,.81,b.r)*smoothstep(.05,.6,a.r);
  vec3 night=vec3(.008,.016,.053)+vec3(.018,.036,.08)*a.g;
  vec3 blue=vec3(.009,.044,.085)*(.42+.66*b.b);
  vec3 stone=night*.38+vec3(.12,.055,.012)*glow*.41;
  vec3 col=mix(blue,stone,smoothstep(-6.,6.,shore));
  col+=vec3(.13,.048,.018)*exp(-abs(shore)*.0057)*b.b;
  col=mix(col,vec3(.015,.021,.048),smoothstep(2410.,6790.,length(w-cameraPosition)));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}))
 land.position.y=level;land.renderOrder=9;scene.add(land)
 const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms})
 const houses=new T.InstancedMesh(new T.BoxGeometry(),mat,23500)
 const roofs=new T.InstancedMesh(new T.ConeGeometry(.71,1,4).rotateY(pi/4),mat,23500)
 const o=new T.Object3D(),shade=new T.Color()
 const lights:number[]=[],colors:number[]=[],weight:number[]=[]
 const amber=new T.Color(0xffbb62),white=new T.Color(0xffebbf),blue=new T.Color(0x76deff)
 function lamp(x:number,y:number,z:number,c:T.Color,size:number){
  lights.push(x,y+level,z);colors.push(c.r,c.g,c.b);weight.push(size)
 }
 let count=0
 for(const side of [-1,1])for(let z=-5430;z<3920;z+=42+rng()*32){
  const coast=bank(z,side)
  const tangent=Math.atan2(bank(z+75,side)-bank(z-75,side),150)
  const quarter=Math.floor(z/334)
  for(let i=0;i<71;i++){
   const x=coast+side*(42+i*49+rng()*35+sin(.0019*z+i*.26)*21)
   const y=hill(x,z)
   const courtyard=Math.sin(x*.008+z*.006)*Math.cos(.012*z+.23*quarter)
   if(courtyard>.58||(i%12===4&&quarter%2===0))continue
   if(rng()<.22||y<0)continue
   const angle=tangent*.56+.67*sin(z*.0045+x*.002)+rng()*.43-.26
   const h=Math.min(y,78)+8+rng()**3*27,dx=11+rng()*27,dz=12+rng()*25
   const pz=z+rng()*41+sin(x*.012)*54+31*sin(i*.13+quarter)
   o.position.set(x,level+h/2,pz);o.scale.set(dx,h,dz);o.rotation.y=angle;o.updateMatrix()
   shade.setHSL(.6+rng()*.09,.22,.102+rng()*.096)
   houses.setMatrixAt(count,o.matrix);houses.setColorAt(count,shade)
   o.scale.set(dx+1,5+rng()*6,dz+1);o.position.y=level+h+o.scale.y*.49;o.updateMatrix()
   roofs.setMatrixAt(count,o.matrix);roofs.setColorAt(count,shade.multiplyScalar(.74))
   if(rng()>.41)lamp(x+dx*.51,h+4,pz+dz*.51,rng()<.89?amber:white,2.1+rng()*3.44)
   if(i%4===0){
    for(let j=0;j<3;j++)lamp(x+dx*.57,h+1,pz+j*13-19,amber,.68+rng()*1.85)
   }
   if(++count>=23500)break
  }
  if(count>=23500)break
 }
 houses.count=roofs.count=count
 for(const batch of [houses,roofs]){batch.renderOrder=10;scene.add(batch)}
 for(let j=0;j<32;j++){
  const side=j%2?1:-1
  const z0=-4120+(j>>1)*490
  for(let i=0;i<201;i++){
   const z=z0+113*sin(i*.044+j)+i*1.13+122*sin(i*.012)
   const x=bank(z,side)+side*(16+i*14)
   const y=Math.max(9,Math.min(97,hill(x,z)+16))
   lamp(x,y,z,amber,2.14+rng()*2.64)
   if(i%7===0)lamp(x+2,y+2,z+11,white,3)
  }
 }
 for(const s of [-1,1])for(let z=-6340;z<4650;z+=12){
  const x=bank(z,s)
  lamp(x,9,z,rng()<.83?amber:white,2+rng()*3.22)
  lamp(x+11*s,10,z,amber,1+rng()*1.52)
  if(rng()<.44)lamp(x+27*s,12,z+5,blue,1+rng()*1.4)
 }
 // Rows of suspension lamps hang at real heights. They drift in parallax through the opening.
 for(const z of [-3740,-1930,-320,1530,2980]){
  const x0=bank(z,-1)-88,x1=bank(z,1)+88
  const length=x1-x0
  for(let i=0;i<=130;i++){
   const p=i/130,x=x0+p*length
   for(const s of [-1,1]){
    const pz=z+13*s
    lamp(x,61,pz,white,2.45)
    lamp(x,68+97*(2*p-1)**2,pz,blue,2.65)
   }
  }
  for(const x of [x0,x1])for(let i=0;i<19;i++)lamp(x,56+i*7,z,amber,3.6)
 }
 for(let j=0;j<82;j++){
  const z=rng()*7000-4400,x=strait(z)+rng()*318-160
  lamp(x,8,z,white,3.82);lamp(x,8,z+9,amber,2.75)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(lights,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('weight',new T.Float32BufferAttribute(weight,1))
 const res={value:1080}
 const points=new T.Points(g,new T.ShaderMaterial({uniforms:{...uniforms,res},vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
   attribute float weight;uniform float res,t;varying vec3 tint;
   void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    float d=length(view.xyz);
    gl_Position=projectionMatrix*view;
    float fade=1.-smoothstep(3000.,7500.,d);
    gl_PointSize=clamp(res*weight*4.5/max(-view.z,50.),1.,32.);
    float flicker=.95+.05*sin(t*2.+position.x*.01+position.z);
    tint=color*fade*flicker*mix(.68,4.5,smoothstep(1.,4.4,weight));
   }`,fragmentShader:`
   varying vec3 tint;
   void main(){
    vec2 q=(gl_PointCoord-.5)*2.;
    float s=dot(q,q);
    gl_FragColor=vec4(tint,(.17*exp(-s*4.2)+.93*exp(-s*29.))*(1.-smoothstep(.36,1.,s)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 scene.add(points);points.renderOrder=2
 const gate=installLowerGate(scene,houses,roofs)
 return (g:State,height:number,open:boolean,apertures:Openings)=>{
  uniforms.t.value=time(g);res.value=height
  points.visible=land.visible=open
  gate(open,g.child>=0||g.mother>=0,apertures)
 }
}
