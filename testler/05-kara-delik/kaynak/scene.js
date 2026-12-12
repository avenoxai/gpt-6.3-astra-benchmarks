import {addSky} from './stars.js'
import * as T from 'three'
import {orbits} from './geo.js'
import lens from './lens.frag'
import {urls} from './assets.js'
const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
function stage(fragmentShader,u){
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader,depthWrite:false,depthTest:false})
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat);mesh.frustumCulled=false
  const scene=new T.Scene();scene.add(mesh);return scene
}
function smooth(a,b,t){
 const j=Math.min(Math.max((t-a)/(b-a),0),1);return j*j*(3-2*j)
}
// Integral of a smooth velocity ramp, with no discontinuity at the joins.
function ramp(a,b,t){
 const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
 return (b-a)*u*u*u*(1-.5*u)+Math.max(0,t-b)
}
function discTime(t){
 return t-.819*(ramp(19.5,23.4,t)-ramp(23.4,27.3,t))-.934*ramp(36.32,39.04,t)
}
export function path(t){
 const p=smooth(-1,13,t),q=smooth(9,23,t),z=smooth(21,39.8,t);
 const az=-1.25+.57*smooth(-4,22,t)+.64*smooth(12,39,t)+.04*smooth(19,42,t)
 const el=(52-26*p-22.4*q+2.15*z)*Math.PI/180
 const dist=25+12*p+6*q+17*z
 const half=4.45+6.45*p-1.96*q+7.25*z+1.6*Math.exp(-(((t-8.8)/2.6)**2))
 const on=1-smooth(.68,7.65,t);
 const rel=-2.415+.524*t-az
 const scale=9.4/(dist-9.3*Math.cos(rel)*Math.cos(el))
 const ox=on*scale*Math.sin(rel)*.85-.007*smooth(4,15,t)*(1-q)
 const oy=-on*scale*Math.cos(rel)*Math.sin(el)*.84-.006*p*(1-q)-.004*q
 const roll=(-.20+.31*smooth(-2,20,t)-.163*smooth(16,40,t));
 return {dist,half,az,el,ox,oy,roll}
}
const down=`varying vec2 v;uniform sampler2D src;uniform vec2 px;
void main(){
  vec3 a=texture2D(src,v).rgb*4.;
  a+=texture2D(src,v+px*vec2(-1.,-1.)).rgb+texture2D(src,v+px*vec2(1.,1.)).rgb;
  a+=texture2D(src,v+px*vec2(1.,-1.)).rgb+texture2D(src,v+px*vec2(-1.,1.)).rgb;
  gl_FragColor=vec4(a*.125,1.);
}`
const post=`varying vec2 v;uniform sampler2D src,b0,b1,b2,b3,b4,b5;
float norm(vec3 c){return dot(c,vec3(.25,.6,.15));}
void main(){
 vec3 c=texture2D(src,v).rgb;
 vec3 halo=texture2D(b0,v).rgb*.077+texture2D(b1,v).rgb*.055+texture2D(b2,v).rgb*.045+texture2D(b3,v).rgb*.044+texture2D(b4,v).rgb*.046+texture2D(b5,v).rgb*.043;
 c+=halo*.63;
 c*=.98-.53*dot(v-.5,v-.5);
 c=c*(2.27*c+.17)/(c*(2.22*c+.92)+.17);
 c=pow(c,vec3(.474,.485,.47));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 gl_FragColor=vec4(c+grain*.005,1.);
}`
export async function init(canvas,w,h,scale=1,shutter=false){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
 const gl=renderer.getContext()
 const ext=gl.getExtension('WEBGL_debug_renderer_info')
 console.info(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER))
 if(!gl.getExtension("EXT_color_buffer_float")||!gl.getExtension("OES_texture_float_linear"))throw Error('WebGL 2 float textures are required')
 const camera=new T.PerspectiveCamera(35,w/h,.1,2000)
 const loader=new T.TextureLoader()
 const [flow,sky,island]=await Promise.all(urls.map(x=>loader.loadAsync(x)))
 for(const texture of [flow,sky,island]){
  texture.flipY=false;texture.minFilter=T.LinearMipmapLinearFilter
  texture.wrapS=texture===island?T.ClampToEdgeWrapping:T.RepeatWrapping;texture.wrapT=texture===flow?T.RepeatWrapping:T.ClampToEdgeWrapping
  texture.anisotropy=texture===flow?1:4
  renderer.initTexture(texture)
 }
 const orbitTex=orbits();renderer.initTexture(orbitTex)
 const value=x=>({value:x})
 const uniforms={resolution:value(new T.Vector2()),basis:value(new T.Matrix3()),shift:value(new T.Vector2()),vf:value(0),ss:value(scale),clockSec:value(0),az:value(0),el:value(0),dist:value(0),orbitTex:value(orbitTex),flowTex:value(flow),skyTex:value(sky),isleTex:value(island)}
 const scene=stage(lens,uniforms)
 const updateSky=addSky(scene,uniforms,orbitTex)
 const rt=()=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false})
 const source=rt(),blur=Array.from({length:6},rt)
 const du={src:value(null),px:value(new T.Vector2())},pu={src:value(source.texture)}
 blur.forEach((r,i)=>pu['b'+i]=value(r.texture))
 const samples=shutter?Array.from({length:4},rt):[]
 const combine=shutter?stage(`varying vec2 v;uniform sampler2D t0,t1,t2,t3;
 void main(){
 gl_FragColor=.25*(texture2D(t0,v)+texture2D(t1,v)+texture2D(t2,v)+texture2D(t3,v));
 }`,Object.fromEntries(samples.map((s,i)=>['t'+i,value(s.texture)]))):null
 const pyramid=stage(down,du),finish=stage(post,pu)
 function size(W,H){
   w=W;h=H;renderer.setSize(w,h,false)
   source.setSize(Math.round(w*scale),Math.round(h*scale)); uniforms.resolution.value.set(source.width,source.height)
   blur.forEach((r,i)=>r.setSize(Math.max(2,w>>(i+1)),Math.max(2,h>>(i+1))))
 }
 size(w,h)
 function exposure(t,offsetA,offsetE,zoom,tx,ty,target){
  const s=path(t),az=s.az+offsetA,el=Math.max(.022,Math.min(1.554,s.el+offsetE))
  const sa=Math.sin(az),ca=Math.cos(az),se=Math.sin(el),ce=Math.cos(el);
  camera.position.set(sa*ce,se,ca*ce).multiplyScalar(s.dist)
  camera.lookAt(0,0,0);camera.rotateZ(s.roll);camera.updateMatrixWorld(true)
  uniforms.basis.value.setFromMatrix4(camera.matrixWorld)
  let vf=s.half/s.dist*zoom*Math.max(1,1.36*h/w)
  camera.fov=Math.atan(vf)*360/Math.PI;camera.aspect=w/h;camera.updateProjectionMatrix()
  updateSky(s.dist)
  uniforms.clockSec.value=discTime(t);uniforms.dist.value=s.dist;uniforms.az.value=az;uniforms.el.value=el;uniforms.vf.value=vf
  uniforms.shift.value.set(s.ox,s.oy).rotateAround({x:0,y:0},-s.roll)
  uniforms.shift.value.x+=tx*2*vf/h
  uniforms.shift.value.y+=ty*2*vf/h
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  return {az,el}
 }
 function draw(t,offsetA=0,offsetE=0,zoom=1){
  let state
  if(shutter){
   const jitter=[[-.375,-.125],[.125,-.375],[-.125,.375],[.375,.125]]
   for(let i=0;i<4;i++){
     state=exposure(t+(i+.5)*.105/60,offsetA,offsetE,zoom,...jitter[i],samples[i])
   }
   renderer.setRenderTarget(source);renderer.render(combine,camera)
  }else state=exposure(t,offsetA,offsetE,zoom,0,0,source)
  let previous=source
  for(let i=0;i<blur.length;i++){
    du.src.value=previous.texture;du.px.value.set(1/previous.width,1/previous.height)
    renderer.setRenderTarget(blur[i]);renderer.render(pyramid,camera);previous=blur[i]
  }
  renderer.setRenderTarget(null);renderer.render(finish,camera)
  return state
 }
 await Promise.all([scene,pyramid,finish].map(s=>renderer.compileAsync(s,camera)))
 draw(0);gl.finish()
 if(gl.getError()!==gl.NO_ERROR||renderer.info.programs.some(p=>p.diagnostics?.runnable===false))throw Error('Shader compilation failed')
 return {draw,size,gl}
}
