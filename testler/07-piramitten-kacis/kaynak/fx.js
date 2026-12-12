import {T,scene,cam,gl,u,PI,vec,rand,rr,sin,cos,smooth,clamp,mix} from './engine.js'
import {falls,wall,first,hall,tower} from './world.js'
import {drop,slabs,water} from './sim.mjs'
import {group,box,bake,cyl,gold,fire,brass,lapis} from './shape.js'
let bank=[]
function cloud(n,origin,logic,blend=T.NormalBlending){
 let geo=new T.BufferGeometry(),ar=[],as=[]
 for(let i=0;i<n;i++){ar.push(...origin(i));as.push(rand(),rand(),rand(),rand())}
 geo.setAttribute('position',new T.Float32BufferAttribute(ar,3));geo.setAttribute('seed',new T.Float32BufferAttribute(as,4))
 let shader=new T.ShaderMaterial({uniforms:u,vertexShader:`
 attribute vec4 seed;uniform float time, sandY,outdoor,ss;
 uniform vec3 hero;varying vec3 tint; varying float opa;
 float sat(float x){return clamp(x,0.,1.);}
 void main(){
 float t=time;vec3 w=position;vec4 r=seed;float size=.034;opa=1.;tint=vec3(1.);
 `+logic+`
 vec4 mv=modelViewMatrix*vec4(w,1.);
 opa*=smoothstep(.28,1.36,-mv.z);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(ss*size/max(.01,-mv.z),1.,136.);
 }`,fragmentShader:`
 varying vec3 tint;varying float opa;
 void main(){vec2 p=gl_PointCoord*2.-1.;float a=max(0.,1.-dot(p,p));gl_FragColor=vec4(tint,opa*a*a);}
 `,transparent:true,blending:blend,depthTest:true,depthWrite:false})
 let o=new T.Points(geo,shader);scene.add(o);o.layers.set(1);o.frustumCulled=false;bank.push(o);return o
}
u.ss={value:1080}
const dust=cloud(13800,()=>[rr(-15,15),rr(-8,16),rr(-25,25)],`
 w.z=mod(w.z-hero.z+25.,50.)-25.+hero.z;
 w.y=mod(w.y-hero.y+t*(r.x+.05)+8.,24.)-8.+hero.y;
 w.x+=.6*sin(w.y+r.y+t)+.73*sin(t*.8+r.x*20.);
 float l=pow(max(0.,sin(w.z*.398+w.x*.31+w.y*.263+sin(w.z*.163)*.71+t*.052)),3.);
 tint=mix(vec3(.39,.53,.55),vec3(1.6,.94,.36),.14+.86*l);
 size=(.014+.053*r.w*r.w);opa=(.18+.72*r.z)*(.37+.69*l)*(1.-outdoor);
 `,T.AdditiveBlending)
const curtain=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`
 varying vec2 c;varying vec3 w;
 uniform float time;
 void main(){c=uv;w=(modelMatrix*vec4(position,1.)).xyz;w.x+=.23*sin(w.y*.71+time*5.5+c.x*1.4);w.z+=.142*sin(w.y*.32+time*3.6+c.x*31.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`
 varying vec2 c;varying vec3 w;uniform float time,sandY;uniform sampler2D grainMap;
 void main(){
 float h=w.z<-96.?sandY:-11.;
 float t=time,a=w.z<-96.?14.8:.91;
 float wave=w.y+t*10.+sin(w.x*32.+time*3.)*1.74;
 vec4 v=texture2D(grainMap,vec2(c.x*.74,wave*.054));
 vec4 f=texture2D(grainMap,vec2(c.x*1.83,wave*.21));
 float cover=smoothstep(.15,.38,.57-abs(c.x-.5)+.48*(v.r-.5)+.24*(f.r-.5));
 cover*=smoothstep(0.,3.,t-a)*smoothstep(-1.,.2,w.y-h);
 cover*=smoothstep(0.,5.,(t-a)*14.-(1.-c.y)*36.+1.8*f.r);
 float d=distance(cameraPosition,w);
 vec3 col=mix(vec3(.77,.385,.13),vec3(1.48,1.06,.5),v.g*.71+f.r*.32);
 col*=.86+.23*sin(w.z*.38+w.x*.41+w.y*.31);
 col=mix(col,vec3(.157,.239,.31),1.-exp(-d*.023));
 gl_FragColor=vec4(col,cover*(.53+.53*f.a));
 }`})
const curtains=[]
for(let [x,y,z,h,w] of falls){
 let g=new T.Mesh(new T.PlaneGeometry(w,h-y,16,42),curtain)
 g.position.set(x,(y+h)/2,z);g.rotation.y=x>0?-.756:.754;g.layers.set(1);scene.add(g);curtains.push(g)
}
const grains=cloud(48000,i=>falls[i%falls.length].slice(0,3),`
 bool late=w.z<-96.;float h=late?sandY:-11.;
 float a=late?14.65:1.;float top=late?57.:27.;
 float cycle=fract(r.x+(t-a)*(.26+.1*r.y));
 float y=top-cycle*(top-h);
 w.y=y;float width=1.97+.74*cycle;
 w.x+=(r.z-.5)*width+.33*sin(r.y*24.+time*6.);
 w.z+=(r.w-.5)*1.7;
 float enabled=late?smoothstep(14.,16.,t)*(1.-smoothstep(29.,31.,t)):1.-smoothstep(11.,13.9,t);
 opa=enabled*smoothstep(0.,3.,(t-a)*14.-(top-y)+4.*r.w)*.76;
 size=.026+.093*r.w;tint=vec3(1.14,.713,.25)*(.68+r.y*.57);
 `)
const plumes=cloud(2400,i=>falls[i%falls.length].slice(0,3),`
 bool late=w.z<-96.;float h=late?sandY:-11.;
 float s=fract(r.y+t*(.33+r.z*.45)),a=late?16.8:3.3;
 float enabled=late?smoothstep(16.,19.,t)*(1.-smoothstep(28.,31.,t)):smoothstep(2.,4.,t)*(1.-smoothstep(10.7,13.,t));
 w.x+=sin(r.x*527.)*(1.+5.*s);w.z+=cos(r.x*527.)*(2.+3.*s);
 w.y=h+s*(2.3+3.*r.w);
 size=(1.+3.3*s)*(.78+.5*r.z);opa=enabled*(1.-s)*.21;
 tint=vec3(.97,.63,.321);
 `)
const skid=cloud(2700,()=>[0,0,0],`
 float age=fract(r.x+t*(.9+r.y)),h=age*(6.8+r.z*7.);
 w=hero+vec3((r.y-.5)*(.54+age*4.),.76*h+.083+sin(age*3.14)*r.z*1.09,h);
 opa=smoothstep(189.,192.,-hero.z)*(1.-age)*.91;
 size=(.009+.047*r.z);
 if(r.w<.15){size=.55+age*1.41;opa*=.078;}
 tint=vec3(1.48,.88,.37)*(.61+.7*r.w);
 `)
let collapse=[]
for(let i=1;i<=5;i++){
 let [a,b,x,w]=slabs[i]
 for(let j=0;j<2;j++)collapse.push([x+(j?1:-1)*(w/2+.02),b/7.6,-(a+b)/2])
}
const flakes=cloud(4200,i=>collapse[i%collapse.length],`
 float age=(t-w.y+.67-r.w*.62);
 w.z+=(r.x-.5)*8.;
 w.x+=age*(r.y-.5)*2.;
 w.y=age*r.z*4.-age*age*8.;
 opa=smoothstep(0.,.16,age)*(1.-smoothstep(.52,1.58,age));size=.042+.116*r.y;
 tint=vec3(1.38,.83,.34)*(.52+.68*r.z);
 if(r.z<.16){size=1.+r.y;opa*=.14;}
 `)
const flareMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:u,vertexShader:`
 varying vec2 c;varying float vis;void main(){c=uv;vis=smoothstep(0.3,5.5,-(modelViewMatrix*vec4(position,1.)).z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`varying vec2 c;varying float vis;void main(){
 vec2 d=(c-.5)*2.;float glow=pow(max(0.,1.-dot(d,d)),4.);
 gl_FragColor=vec4(vec3(1.,.56,.19),glow*.7*vis);
 }`})
function glow(parent,x,y,z,w,h){
 let m=new T.Mesh(new T.PlaneGeometry(w,h),flareMat);parent.add(m);m.layers.set(1);m.position.set(x,y,z);return m
}
const gapGlow=glow(hall,0,52,-180.17,19,24),lockGlow=glow(wall,0,1.04,-4.76,8,8)
lockGlow.rotation.x=-PI/2
const opening=group(wall,0,-.72,-36.6)
for(let d of [-1,1]){box(opening,0,0,d*.72,24,.25,.49,brass,.063,1)}
let seam=box(opening,0,.31,0,21,.4,1.16,0xfff5be,.082,3)
let lightVeil=glow(opening,0,.32,0,29,11);lightVeil.rotation.x=-PI/2
let rubble=[]
for(let j=0;j<112;j++){
 let x=rr(3.68,6.47)*(j%2?-1:1),z=-rr(10,82),w=rr(.048,.517)
 let rock=box(scene,x,0,z,w,w*1.6,w*.82,j%5===0?brass:0xc79b63,.025)
 rubble.push({rock,x,z,a:-z/7.6-rr(.37,2.87)})
}
export function fx(p){
 let t=p.t;u.ss.value=gl.domElement.height
 for(let g of curtains)g.visible=g.position.z<-96?t>14.5&&t<31:t<12.95&&t>.88
 for(let {rock,x,z,a} of rubble){
 let age=t-a;rock.visible=age>=0&&age<2.086;
 if(rock.visible){rock.position.y=13-age*age*6.7;rock.rotation.set(3.5*age,a,2*age)}
 }
 lockGlow.visible=t<14.4;lockGlow.scale.setScalar(1.18-.98*smooth(12,14.39,t))
 seam.scale.z=1-.956*smooth(1.1,6,t);opening.position.y=-.34-3.7*smooth(12.1,14.1,t);opening.visible=t<14.1;lightVeil.scale.y=1-.97*smooth(1.28,6.4,t)
 gapGlow.position.y=53;gapGlow.scale.x=.9-.68*smooth(25.5,30.5,t)
 dust.visible=t<31;skid.visible=p.s>188;flakes.visible=t<12;plumes.visible=grains.visible=t<30.6
}
