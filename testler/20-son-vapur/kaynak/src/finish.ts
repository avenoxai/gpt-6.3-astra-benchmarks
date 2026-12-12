import {banks,bank} from './air/seaMist'
import {turbulence} from './turbulence'
import {passage} from './whale/shadow'
import * as T from 'three'

const full=`
 varying vec2 co;
 void main(){
  co=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
 }`
const depth=`
 uniform sampler2D zbuf;
 uniform sampler2D beauty;
 uniform vec2 px;
 uniform vec2 rangeZ;
 uniform vec3 solar;
 uniform vec3 beam;
 uniform vec2 invScale;
 varying vec2 co;
 float viewZ(vec2 uv){
  float depth=texture2D(zbuf,uv).x;
  return rangeZ.x*rangeZ.y/(rangeZ.y-depth*(rangeZ.y-rangeZ.x));
 }
 vec3 at(vec2 pos){
  vec2 uv=(floor(pos/px)+.5)*px;
  return vec3((2.*uv-1.)*invScale,-1.)*viewZ(uv);
 }
`
const horizon=depth+`
 // Contact shade in view space. Use the shallower derivative on edges to avoid dark outlines.
 float contact(vec3 p,vec2 loc){
  vec2 dx=vec2(px.x,0.);
  vec2 dy=vec2(0.,px.y);
  vec3 l=p-at(loc-dx),r=at(loc+dx)-p,b=p-at(loc-dy),a=at(loc+dy)-p;
  vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(a.z)?b:a));
  float radius=clamp(-p.z*.042,.013,1.25);
  float occ=.0;
  float angle=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  vec2 dir=vec2(cos(angle),sin(angle));
  vec2 stride=vec2(radius)/max(.00001,-p.z)*.5/invScale;
  for(int j=0;j<12;j++){
   dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
   float d=(float(j)+1.)/12.;
   vec3 diff=at(loc+dir*(d*d+.03)*stride)-p;
   float dist=length(diff);
   float u=clamp(dot(n,diff)/max(.000001,dist)-.115,.0,1.);
   occ+=u*(1.-smoothstep(.0,radius,dist));
  }
  return 1.-min(.57,occ*.198);
 }
 void main(){
  vec2 loc=co+.45*px;
  vec3 p=at(loc);
  float ao=p.z< -140.?1.:contact(p,loc);
  vec3 sum=vec3(.0);
  for(int i=0;i<4;i++){
   vec2 duv=vec2(float(i%2),float(i/2))-.5;
   vec3 rgb=texture2D(beauty,co+duv*px).rgb;
   float hi=max(rgb.r,max(rgb.g,rgb.b));
   sum+=min(rgb,vec3(6.))*smoothstep(.75,2.8,hi);
  }
  vec2 delta=solar.xy-co;
  float r=length(delta);
  float cone=solar.z*(1.-smoothstep(.07,.85,r));
  vec3 rays=vec3(.0);
  if(cone>.0005&&p.z< -10.){
   float glow=0.;
   float offset=fract(dot(gl_FragCoord.xy,vec2(.754877,.56984)));
   for(int i=0;i<15;i++){
    float along=(float(i)+offset)/15.;
    vec2 atUV=co+delta*along*.89;
    float z=viewZ(atUV);
    float openness=smoothstep(130.,450.,z);
    glow+=openness*(1.-along*.48);
   }
   rays=beam*glow*cone*.081*smoothstep(10.,132.,abs(p.z));
  }
  gl_FragColor=vec4(sum*.25+rays,ao);
 }`
const blur=`
 uniform sampler2D src;
 uniform vec2 d;
 varying vec2 co;
 void main(){
  vec4 c=texture2D(src,co)*.227027;
  c+=(texture2D(src,co+d*1.384615)+texture2D(src,co-d*1.384615))*.316216;
  c+=(texture2D(src,co+d*3.230769)+texture2D(src,co-d*3.230769))*.070270;
  gl_FragColor=c;
 }`
const final=depth+passage+`
 uniform sampler2D detail;
 uniform sampler2D glow;
 uniform float strength;
 uniform float haze;
 uniform float dim;
 uniform float shutter;
 uniform vec2 macro;
 ${bank}
 // Macro focus only within the real glass and saucer scale. Feather distant edges behind the rim.
 vec3 gather(vec2 uv,vec3 center,float z){
   float blur=macro.y*smoothstep(.16,.82,1.-macro.x/z);
   if(blur<.52)return center;
   vec3 result=center;
   float total=1.;
   vec2 axis=vec2(1.,0.);
   for(int j=0;j<24;j++){
     axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
     vec2 sampleAt=uv+axis*px*blur*sqrt((float(j)+1.)/24.);
     float d=viewZ(sampleAt);
     float w=.05+.95*smoothstep(.024,.26,1.-macro.x/d);
     vec3 col=texture2D(beauty,sampleAt).rgb;
     result+=col*w;
     total+=w;
   }
   return mix(center,result/total,smoothstep(.52,1.6,blur));
 }
 void main(){
  vec3 col=texture2D(beauty,co).rgb;
  vec4 broad=texture2D(glow,co);
  float z=viewZ(co);
  col=cover(col,z);
  if(macro.y>.5)col=gather(co,col,z);
  vec4 tight=vec4(0.);
  float w=0.;
  for(int j=-1;j<=1;j++){
   for(int i=-1;i<=1;i++){
    vec2 u=co+vec2(float(i),float(j))*px*1.65;
    float rel=abs(viewZ(u)-z)/max(z,.001);
    float k=(1.-smoothstep(.0,.023,rel))*(i==0&&j==0?1.7:1.);
    tight+=texture2D(detail,u)*k;w+=k;
   }
  }
  tight/=max(w,.001);
  float locality=exp(-haze*haze*z*z)*(1.-smoothstep(37.,94.,z));
  col*=mix(1.,tight.a,strength*locality);
  col+=max(broad.rgb-.04*tight.rgb,vec3(0.))*.117;
  vec2 ndc=2.*co-1.;
  float edge=1.-smoothstep(.31,1.9,dot(ndc,ndc))*.145;
  col=mistBank(col,z);
  col*=edge*dim;
  col=mix(col,vec3(dot(col,vec3(.2126,.7152,.0722))),.064);
  // Mild cool toe and honey highlights, without a clipped vignette.
  float l=dot(col,vec3(.2126,.7152,.0722));
  col+=vec3(.00092,.00184,.00423)*exp(-l*6.);
  col*=mix(vec3(.98,1.,1.026),vec3(1.012,1.,.959),smoothstep(.046,.84,l));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  gl_FragColor.rgb=(gl_FragColor.rgb+noise/349.)*shutter;
 }`
export function finish(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,params:URLSearchParams,sky:{sunDir:{value:T.Vector3},night:{value:number},fogAmount:{value:number}},shadow:Record<string,T.IUniform>){
 const supported=renderer.extensions.has('EXT_color_buffer_float')
 const active=supported&&!params.has('raw')
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),screen=new T.Scene()
 const depthBuffer=new T.DepthTexture(1,1,T.UnsignedIntType)
 const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:depthBuffer,samples:params.has('single')?0:4})
 const target=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
 const ao=target(),temp=target(),glow=target(),air=target()
 const uniforms={...shadow,
  mistLayers:{value:air.texture},mistTile:{value:turbulence()},mistFlow:{value:new T.Vector4()},mistEye:{value:camera.matrixWorld},mistLight:sky.sunDir,
  haze:{value:0},macro:{value:new T.Vector2()},solar:{value:new T.Vector3()},beam:{value:new T.Color(0xffac6f)},beauty:{value:rt.texture},zbuf:{value:depthBuffer},px:{value:new T.Vector2()},invScale:{value:new T.Vector2()},rangeZ:{value:new T.Vector2()},
  detail:{value:ao.texture},glow:{value:glow.texture},strength:{value:params.has('noao')?0:.86},shutter:{value:1},dim:{value:1}
 }
 function pass(fragmentShader:string,extra:Record<string,T.IUniform>={}){
  return new T.ShaderMaterial({vertexShader:full,fragmentShader,uniforms:{...uniforms,...extra},depthTest:false,depthWrite:false})
 }
 const contact=pass(horizon),dx=new T.Vector2(),dy=new T.Vector2()
 const horiz=pass(blur,{src:{value:ao.texture},d:{value:dx}}),vert=pass(blur,{src:{value:temp.texture},d:{value:dy}})
 const mix=pass(final),stratus=pass(banks)
 // The optional film shutter integrates light in a half-float buffer.
 // The display curve and dither must be applied only once after summing.
 let exposure:ReturnType<typeof target>|undefined,index=0,count=0
 const weight={value:1.}
 const fragment=final.slice(0,final.indexOf('  #include <tonemapping_fragment>'))+' gl_FragColor.rgb*=weight; }'
 const collect=pass('uniform float weight;\n'+fragment,{weight})
 collect.blending=T.AdditiveBlending
 collect.transparent=true
 const negative:T.IUniform={value:null}
 const develop=pass(`
  varying vec2 co;
  uniform sampler2D negative;
  uniform float shutter;
  void main(){
    gl_FragColor=vec4(texture2D(negative,co).rgb,1.);
    ${final.slice(final.indexOf('  #include <tonemapping_fragment>'))}`,{negative})
 function expose(i:number,total:number){
  if(!active||!params.has('capture')||!Number.isInteger(total)||total<2||i<0||i>=total)throw Error('Invalid shutter')
  exposure??=target()
  index=i;count=total;weight.value=1/total
 }
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mix)
 plane.frustumCulled=false;screen.add(plane)
 renderer.info.autoReset=false
 let w=0,h=0
 function setSize(x:number,y:number){
  if(w===x&&h===y)return
  w=x;h=y;rt.setSize(w,h)
  ao.setSize(Math.ceil(w/2),Math.ceil(h/2))
  for(const r of [temp,glow,air])r.setSize(Math.ceil(w/4),Math.ceil(h/4))
  uniforms.px.value.set(1/w,1/h)
  dx.set(4.7*h/(w*1080),0);dy.set(0,4.7/1080)
 }
 function draw(focus=0,wx=0,wz=0,t=0){
  uniforms.mistFlow.value.set(wx,wz,t,1.25)
  renderer.info.reset()
  if(!active){renderer.render(scene,camera);return}
  setSize(renderer.domElement.width,renderer.domElement.height)
  const aperture=focus>0&&!params.has('pin')?9.1*(1-T.MathUtils.smoothstep(focus,.33,.58)):0
  uniforms.macro.value.set(focus,aperture*h/1080)
  camera.updateMatrixWorld()
  const toward=new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion).dot(sky.sunDir.value)
  const solar=uniforms.solar.value.copy(camera.position).addScaledVector(sky.sunDir.value,1000).project(camera)
  solar.x=.5+.5*solar.x;solar.y=.5+.5*solar.y
  const off=Math.max(Math.abs(.5-solar.x),Math.abs(.5-solar.y))
  solar.z=toward<.3||!Number.isFinite(off)||params.has('clearsky')?0:Math.min(1,Math.max(0,(.62-off)*8))*(1-.88*sky.night.value)*(1-sky.fogAmount.value)
  uniforms.haze.value=(scene.fog as T.FogExp2).density
  uniforms.rangeZ.value.set(camera.near,camera.far)
  uniforms.invScale.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
  renderer.setRenderTarget(rt);renderer.render(scene,camera)
  function post(material:T.ShaderMaterial,out:T.WebGLRenderTarget|null){
    renderer.setRenderTarget(out);plane.material=material;renderer.render(screen,cam)
  }
  if(uniforms.haze.value>.006)post(stratus,air)
  post(contact,ao);post(horiz,temp);post(vert,glow)
  if(!count||!exposure){post(mix,null);return}
  exposure.setSize(w,h)
  negative.value=exposure.texture
  // The first full-screen pass overwrites the previous negative.
  collect.blending=index===0?T.NoBlending:T.AdditiveBlending
  const clear=renderer.autoClear
  renderer.autoClear=false
  try{post(collect,exposure)}finally{renderer.autoClear=clear}
  if(index+1===count)post(develop,null)
  else renderer.setRenderTarget(null)
  count=0
 }
 return {draw,uniforms,active,expose}
}
