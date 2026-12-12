import * as T from 'three';
import {V,X,Y,Z,sub,mul,ss,cl,rad,eq,sun,moon,earthR,BODIES,LY,AU,H} from './core';
const vert='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const quad=new T.PlaneGeometry(2,2);
function screen(f,values,transparent=false){const m=new T.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}])),vertexShader:vert,fragmentShader:'varying vec2 v;\n'+f,transparent,depthTest:false,depthWrite:false});let q=new T.Mesh(quad,m);q.frustumCulled=false;return q}
export const noise=`
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){
 vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return .51*n3(p)+.27*n3(p*2.13)+.14*n3(p*4.36)+.08*n3(p*9.27);}
`;
const bodyF=noise+`
uniform mat3 rot,orient;
uniform vec2 size;
uniform vec3 cen,light,eclipse;
uniform float r,bright,ft,showDot;
uniform int kind;
uniform sampler2D tex,cloud,night;
const float PI=3.14159265;
vec2 coords(vec3 a){return vec2(.5+atan(a.y,a.x)/6.2831853,.5+asin(clamp(a.z,-1.,1.))/PI);}
void main(){
 vec2 xy=(v-.5)*size/size.y;
 vec3 ray=normalize(rot*vec3(xy,-ft));
 float h=dot(ray,cen);if(h<0.)discard;
 vec3 off=ray*h-cen;
 float l=length(off),px=1./(size.y*ft),di=l-r,unit=di/px,q=l/r;
 float limb=sqrt(max(0.,1.-q*q));vec3 n=normalize(off/r-limb*ray+vec3(1e-9));float lam=dot(n,light);
 float alpha=(1.-smoothstep(-.65,.65,unit))*smoothstep(.0,.77,r/px);
 vec3 col=vec3(0.),glow=vec3(0.);
 if(kind==10){
  float s=max(.0,di)/max(.001,r);
  float angle=atan(dot(off,rot[1]),dot(off,rot[0]));
  float beam=.55+ .7*fb(normalize(off)*14.)+.23*n3(normalize(off)*88.);
  float radius=max(l,px*.8);
  glow=bright*(vec3(1.4,.46,.09)*(exp(-s*4.3)*.79+exp(-s*1.1)*.20)*beam+vec3(1.,.63,.31)*.092/(.004+radius*19.));
  float axis=abs(dot(off,rot[1]));
  glow+=vec3(1.,.62,.3)*bright*.48*exp(-axis*1050.)*exp(-l*6.);
  glow+=vec3(1.,.59,.26)*bright*.014/(.003+l)*pow(abs(cos(5.*angle+.1)),95.);
  if(alpha>.0){
    float gran=fb(n*41.+fb(n*8.)*3.)*.64+fb(n*317.)*.36;
    col=mix(vec3(1.,.21,.022),vec3(2.,1.51,.69),smoothstep(.23,.82,gran))*(.69+.6*limb);
    col+=vec3(1.,.83,.55)*smoothstep(0.,16.,16.-r/px)*2.;
  }
  glow*=1.-alpha*.92;
 }else if(kind==999){
  if(q>1.16)discard;
  float f=1.-smoothstep(.15,1.,r);
  float rim=abs(q-1.);
  float lace=fb(n*13.+fb(n*5.)*3.);
  float fine=fb(n*56.+lace*5.);
  vec3 edge=mix(vec3(.13,.53,1.),vec3(1.,.65,.23),smoothstep(-.57,.58,dot(normalize(off),normalize(vec3(.2,.9,-.45)))));
  float hot=length(normalize(off)-normalize(rot[0]*.752+rot[1]*.659));
  vec3 fire=vec3(1.,.57,.16)*(.074/(.028+hot))*(exp(-rim*76.)+.26*exp(-rim*10.));
  glow=f*(fire+edge*(.62*exp(-rim*315.)+.18*exp(-rim*27.)+.66*exp(-rim*1100.))+
   alpha*vec3(.17,.45,.9)*(.22+1.15*pow(q,4.))*pow(lace,2.)+alpha*vec3(.88,.49,.25)*pow(fine,5.)*2.1);
  alpha=0.;
 }else{
  if(di>max(10.*px,r*(kind==699?1.415:.105)))discard;
  if(kind==399){
   float alt=max(0.,q-1.);
   float tw=smoothstep(-.22,.19,lam);
   vec3 atm=mix(vec3(1.3,.24,.055),vec3(.16,.55,1.25),smoothstep(-.11,.12,lam));
   glow=atm*(.30*exp(-alt*96.)+1.0*exp(-alt*390.))*(.035+tw)*(1.-alpha)*smoothstep(.0,115.,r/px);
  }
  if(alpha>0.){
   vec3 sphere=orient*n;
   vec2 uv=coords(sphere);vec3 albedo=texture2D(tex,uv).rgb;
   if(kind==399){
    float sea=smoothstep(.01,.18,albedo.b-albedo.r);
    float m=texture2D(cloud,uv).r;
    float shadow=texture2D(cloud,coords(normalize(orient*(n+.004*light)))).r;
    float cloudMix=clamp(m*1.13,0.,1.);
    float terminator=smoothstep(-.12,.25,lam);
    vec3 base=mix(albedo*vec3(.99,1.03,1.08),vec3(.008,.089,.21)+albedo*.28,sea);
    vec3 ice=vec3(.99,.995,1.04)*(.85+.19*m);
    float diff=pow(max(0.,lam),.42);
    vec3 air=vec3(.046,.23,.53)*pow(1.-limb,2.4)+vec3(.011,.05,.08);
    vec3 day=mix(base*(1.-shadow*.46),ice,cloudMix);
    day+=sea*(1.-cloudMix)*vec3(1.,.83,.63)*pow(max(0.,dot(n,normalize(light-ray))),140.)*.91;
    day=(day+air)*(.23+.86*diff);
    vec3 cities=texture2D(night,uv).rgb*vec3(1.96,1.42,.9);
    cities*=.98-.62*cloudMix;
    vec3 dark=vec3(.008,.015,.039)+base*.053+cloudMix*vec3(.076,.11,.172)+cities;
    col=mix(dark,day,terminator);
    vec3 lunar=eclipse-n;
    float sep=length(cross(lunar,light));
    col*=.16+.84*smoothstep(.007,.55,sep);
    col+=mix(vec3(1.,.28,.085),vec3(.22,.61,1.11),smoothstep(-.08,.11,lam))*(.022+smoothstep(-.22,.13,lam))*pow(1.-limb,5.0);
   }else{
    col=albedo*(.047+1.12*pow(max(.0,lam),.59));
    if(kind==301)col*=1.21;
    if(kind>400)col+=vec3(.29,.41,.54)*pow(1.-limb,4.)*max(0.,lam);
   }
  }
  if(kind==699&&r>px*2.){
   vec3 pole=normalize(vec3(.17,.896,-.414));
   float denom=dot(ray,pole);
   float si=dot(cen,pole)/denom;
   vec3 rc=(si*ray-cen)/r;
   float rho=length(rc);
   if(si>0.&&rho>1.282&&rho<2.412&&(si<h-limb*r||q>1.)){
    float k=clamp(.72+.18*sin(132.*rho)+.09*sin(310.*rho)+.064*sin(604.*rho),0.,1.);
    float shadow=dot(rc,light)<0. ? smoothstep(.96,1.02,length(cross(rc,light))):1.;
    float a=rho<1.58?.32:rho<2.019?.94:rho<2.098?.068:rho<2.348?.72:rho<2.395?.0:.41;
    a*=smoothstep(1.282,1.32,rho);
    col=(col*alpha*(1.-a)+vec3(1.,.87,.68)*k*a*(.21+.79*shadow))/max(.0001,alpha+(1.-alpha)*a);
    alpha=alpha+(1.-alpha)*a;
   }
  }
  glow+=showDot*vec3(1.,.84,.63)*(.83*exp(-l*l/(px*px*2.))+.105*exp(-l*l/(px*px*21.)));
 }
 gl_FragColor=vec4(col*alpha+glow,alpha);
}`;
export function worlds(renderer,cam,maps){
 const q=screen(bodyF,{rot:null,orient:null,size:null,cen:null,light:null,r:0,tex:null,cloud:maps.earth_clouds,night:maps.earth_nightmap,kind:0,bright:1,ft:1,showDot:0,eclipse:mul(moon,1/earthR)},true);
 q.material.premultipliedAlpha=true;
 const glm=new T.Matrix3(),u=q.material.uniforms;
 const pole=eq(Z),green=eq(V(Math.cos(107*rad),Math.sin(107*rad),0)),east=pole.clone().cross(green);
 return (a,size,ft,mark)=>{
 u.size.value=size;u.ft.value=ft;u.rot.value=glm.setFromMatrix4(a.rot);
 const bodies=[...BODIES,{id:999,p:V(),r:H}].map(o=>({...o,d:o.p.distanceTo(a.cam)})).sort((o,b)=>b.d-o.d);
 for(let o of bodies){
  let rel=mul(sub(o.p,a.cam),1/o.d),r=o.r/o.d,px=r*size.y*ft;
  if(o.id==999&&r>.99||o.id!=999&&o.id!=10&&o.d>1.3e14||o.id==10&&o.d>1e19)continue;
  if(o.id!=10&&px<.25&&!mark)continue;
  if(rel.dot(a.b)>.0)continue;
  if(o.id!==10&&o.id!==999&&r<.15&&-rel.dot(a.b)<.42)continue;
  u.kind.value=o.id;u.r.value=r;u.cen.value=rel;u.tex.value=maps[o.map]||maps.moon;
  u.light.value=sub(sun,o.p).normalize();u.bright.value=(.42+.58*ss(.04,.006,r))*(1-ss(14.21,18.65,Math.log10(o.d)));
  u.showDot.value=mark?(1-ss(.55,2.5,px))*(1-ss(12.88,14.05,Math.log10(o.d))):0;
  u.orient.value=o.id==399?new T.Matrix3().set(...green.toArray(),...east.toArray(),...pole.toArray()):new T.Matrix3().set(1,0,0,0,0,-1,0,1,0);
  renderer.render(q,cam)
 }
 }
}
export function fx(renderer,camera){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
 const make=(w,h,depth=false)=>new T.WebGLRenderTarget(w,h,{type:hdr,depthBuffer:depth});
 let main=make(1,1,true),levels=Array.from({length:5},()=>make(1,1));
 let blur=screen(`uniform sampler2D tex;uniform vec2 stepUV;void main(){
 vec3 c=texture2D(tex,v).rgb*4.;vec2 s=stepUV;
 c+=2.*(texture2D(tex,v+vec2(s.x,0.)).rgb+texture2D(tex,v-vec2(s.x,0.)).rgb+texture2D(tex,v+vec2(0.,s.y)).rgb+texture2D(tex,v-vec2(0.,s.y)).rgb);
 c+=texture2D(tex,v+s).rgb+texture2D(tex,v-s).rgb+texture2D(tex,v+vec2(s.x,-s.y)).rgb+texture2D(tex,v+vec2(-s.x,s.y)).rgb;
 gl_FragColor=vec4(c/16.,1.);
 }`,{tex:null,stepUV:new T.Vector2()});
 let pass=screen(`uniform sampler2D m,a,b,c,d,e;uniform float t;
 void main(){
 vec3 core=texture2D(m,v).rgb;
 vec3 haze=.085*texture2D(a,v).rgb+.102*texture2D(b,v).rgb+.115*texture2D(c,v).rgb+.14*texture2D(d,v).rgb+.146*texture2D(e,v).rgb;
 float k=dot(v-.5,v-.5);
 vec3 z=core*.91+haze*.61+max(vec3(0.),haze-.18)*.39;
 z+=vec3(.004,.009,.024);
 z=(1.-.53*k)*z;
 z=mix(z,vec3(1.)-.32*exp(-3.125*(z-.68)),step(.68,z));
 float gr=fract(52.982*fract(dot(gl_FragCoord.xy+fract(t*vec2(135.51,41.451))*51.,vec2(.06711056,.00583715))));
 gl_FragColor=vec4(z+(gr-.5)*.010,1.);
 }`,{m:main.texture,...Object.fromEntries(levels.map((q,i)=>['abcde'[i],q.texture])),t:0});
 return {start(size){main.setSize(size.x,size.y);renderer.setRenderTarget(main);renderer.clear()},end(t){let prev=main;for(let r of levels){r.setSize(Math.ceil(prev.width/2),Math.ceil(prev.height/2));blur.material.uniforms.tex.value=prev.texture;blur.material.uniforms.stepUV.value.set(1.13/prev.width,1.13/prev.height);renderer.setRenderTarget(r);renderer.render(blur,camera);prev=r}renderer.setRenderTarget(null);pass.material.uniforms.t.value=t;renderer.render(pass,camera)}}
}
