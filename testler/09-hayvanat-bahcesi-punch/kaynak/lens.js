import * as T from 'three';
import {C,V,stamp,ss,K,S,mix} from './kit.js';

export function lens(){
 const renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false,alpha:false,preserveDrawingBuffer:true});
 renderer.setSize(WIDTH,HEIGHT);document.body.appendChild(renderer.domElement);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const target=new T.WebGLRenderTarget(WIDTH,HEIGHT,{type:T.HalfFloatType,samples:NAA,depthTexture:new T.DepthTexture(WIDTH,HEIGHT,T.UnsignedIntType)});
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const tribute=stamp(1920,1080,(ctx,w,h)=>{
  ctx.textAlign='center';ctx.fillStyle='#fff4d7';ctx.shadowColor='rgba(51,14,17,.65)';ctx.shadowBlur=12;ctx.shadowOffsetY=4;
  ctx.font='italic 82px Baskerville, Georgia, serif';ctx.fillText('Punch’ın anısına',1370,521);
  ctx.font='500 26px Avenir Next, Helvetica Neue, sans-serif';ctx.letterSpacing='3px';ctx.fillText('26 TEMMUZ 2025   ·   11 ARALIK 2026',1370,592);
 });
 let o={frame:target.texture,depthTex:target.depthTexture,tribute,tm:0,focus:1,defocus:0,aperture:0,sun:new T.Vector2(),shine:0,exposure:1,near:.05,far:350,sz:new T.Vector2(WIDTH,HEIGHT)};
 let U=Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{value:v}]));
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:U,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 v;
 uniform sampler2D frame,depthTex,tribute;uniform float tm,focus,defocus,aperture,shine,exposure,near,far;uniform vec2 sun,sz;
 float depth(vec2 p){return near*far/(far-(far-near)*texture2D(depthTex,p).r);}
 vec3 film(vec3 x){return clamp((x*(1.92*x+.085))/(x*(1.78*x+.69)+.205),0.,1.);}
 float noise(vec2 f){return fract(52.982*fract(dot(f,vec2(.06711056,.00583715))));}
 void main(){
 vec2 rel=(v-.5)*vec2(1.77778,1.);vec2 tex=1./vec2(1920.,1080.);float z=depth(v);
 float a=noise(gl_FragCoord.xy),dof=smoothstep(.09,1.,abs(1.-focus/z))*defocus;
 vec3 c=texture2D(frame,v).rgb,base=c;float ao=0.,w=1.;vec3 bloom=vec3(0);
 vec2 rot=vec2(cos(a*6.28),sin(a*6.28));
 for(int i=0;i<16;i++){
  rot=mat2(-.73737,.67549,-.67549,-.73737)*rot;
  float q=(float(i)+.5)/16.;
  float dz=(z-depth(v+rot*tex*(1.+q*16.)))/z;
  ao+=smoothstep(.0015,.012,dz)*(1.-smoothstep(.02,.14,dz));
  vec2 r=rot*tex*sqrt(q);vec3 b=texture2D(frame,v+r*(3.+q*26.)).rgb;bloom+=max(b-.64,0.);
  if(dof>.2){vec2 pt=v+r*dof;float f=smoothstep(.52,.98,depth(pt)/z);vec3 k=texture2D(frame,pt).rgb;f*=1.+min(2.,dot(k,vec3(.37)));c+=k*f;w+=f;}
 }
 c=c/w*max(.45,1.-ao*.052)+min(bloom*.013,vec3(.25));
 vec2 ds=(v-sun)*vec2(1.77778,1.);
 float dist=length(ds);float ray=0.;
 for(int i=0;i<10;i++){vec2 sp=mix(v,sun,(float(i)+a)*.049);ray+=smoothstep(65.,155.,depth(sp));}
 c+=vec3(1.,.47,.13)*shine*(exp(-dist*5.)*.53+ray*.021*exp(-dist*2.8));
 float hit=max(exp(-14.*abs(tm-30.02)),exp(-11.*abs(tm-37.04)));
 if(hit>.01){
  vec3 trail=vec3(0.);vec2 shift=(v-.5)*hit*dot(rel,rel)*.14;
  for(int i=0;i<10;i++){trail+=texture2D(frame,v-shift*float(i)/10.).rgb;}
  c=mix(c,trail*.10,hit*.74);
  c+=vec3(.24,.126,.033)*hit*exp(-length(rel)*4.);
 }
 c=film(c*exposure);
 c=pow(c,vec3(.465));c=mix(vec3(.027,.038,.085),vec3(1.01,1.,.984),c);
 c*=1.-.28*dot(rel,rel);
 c+=.016*(noise(gl_FragCoord.xy+vec2(13.*tm,31.*tm))-.5);
 float black=smoothstep(43.1,44.,tm)*(1.-smoothstep(44.,44.9,tm));
 c=mix(c,vec3(.06,.029,.055),black);
 float tt=smoothstep(55.1,56.25,tm);
 c*=1.-.54*tt*smoothstep(.42,.68,v.x);
 vec4 ink=texture2D(tribute,v-vec2(0.,-.014*(1.-tt)));
 c=mix(c,pow(ink.rgb,vec3(.455)),ink.a*tt);
 c*=1.-smoothstep(58.65,60.,tm);
 gl_FragColor=vec4(c,1.);
 }`}));
 scene.add(mesh);
 return (s,c,t,focus,blur,shine=1,exposure=1)=>{
 let a=s.userData.sun.clone().add(c.position);a.project(c);
 U.sun.value.set(a.x*.5+.5,a.y*.5+.5);U.shine.value=a.z<1?shine:0;U.exposure.value=exposure;
 U.tm.value=t;U.focus.value=focus;U.defocus.value=blur;U.near.value=c.near;U.far.value=c.far;
 renderer.setRenderTarget(target);renderer.render(s,c);renderer.setRenderTarget(null);renderer.render(scene,cam)
 };
}
export function world(kind){
 let s=new T.Scene(),final=kind===2,arena=kind===1;
 let dir=V(final?.37:-.49,final?.118:arena?.44:.48,-1).normalize();
 s.userData.sun=dir.clone().multiplyScalar(190);
 s.fog=new T.FogExp2(final?'#ffa781':arena?'#ecb990':'#b6e2de',final?.034:arena?.0145:.010);
 const hemi=new T.HemisphereLight(final?'#ffd7cd':'#e2f0ff',final?'#fb926c':'#f1b089',final?1.33:1.27);s.add(hemi);
 let light=new T.DirectionalLight(final?'#ffdfaa':arena?'#ffd395':'#ffedba',final?1.85:arena?3.5:2.65);
 let ext=final?4:arena?17:40;
 light.position.set(...(final?[-4,5,5]:arena?[-10,15,-9]:[-21,30,14]));light.castShadow=true;
 light.shadow.mapSize.set(2048,2048);Object.assign(light.shadow.camera,{left:-ext,right:ext,bottom:-ext,top:ext,near:.1,far:final?24:100});
 light.shadow.bias=-.00032;light.shadow.normalBias=final?.006:arena?.023:.055;light.shadow.radius=2.3;
 s.add(light,light.target);s.userData.key=light;
 let rim=new T.DirectionalLight(final?'#ffb854':arena?'#fff1d5':'#ffe2b3',final?4.9:arena?1.55:1.13);rim.position.set(...(final?[2.8,2.2,-4]:arena?[4,3,6]:[2,1,-5]));s.add(rim);
 const sky=new T.Mesh(new T.SphereGeometry(260,44,25),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sun:{value:dir},bot:{value:C(final?'#ffa579':arena?'#ffce8e':'#c9f6ef')},mid:{value:C(final?'#f37669':arena?'#72c4c4':'#53c6e5')},top:{value:C(final?'#513766':'#2060ac')},radius:{value:final?.066:.038}},
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform vec3 sun,bot,top,mid;uniform float radius;
 void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 sky=mix(mix(bot,mid,smoothstep(0.,.32,y)),top,smoothstep(.18,.86,y));float a=length(d-sun);
 sky+=vec3(1.,.6,.23)*(.66*exp(-a*4.)+1.6*exp(-a*13.)+4.*(1.-smoothstep(radius-.002,radius,a)));gl_FragColor=vec4(sky,1.);}`}));
 s.add(sky);s.userData.sky=sky;return s;
}
