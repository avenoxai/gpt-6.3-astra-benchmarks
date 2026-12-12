import * as T from '../node_modules/three/build/three.module.js';
import {buildSpace,randomStream} from './space.js';
import {initial,advance} from './choreography.js';
const ss=new URLSearchParams(location.search).has('manual')?2:1;
const manual=new URLSearchParams(location.search).has('manual');
const load=async id=>{
  const r=await fetch(new URL('./'+id+'.glsl',import.meta.url));
  if(!r.ok)throw Error(id);return [id,await r.text()];
};
const quad=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`;
async function init(){
  const source=Object.fromEntries(await Promise.all(['noise','sky','disc','planet','rings','eye','finish'].map(load)));
  const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:manual});
  const gl=renderer.getContext();
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  if(ext)console.log(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  if(!gl.getExtension('EXT_color_buffer_float'))throw Error('HDR WebGL2 required');
  const rng=randomStream(129);
  const lut=new T.DataTexture(Uint8Array.from({length:512*512*4},()=>rng()*256),512,512);
  lut.wrapS=lut.wrapT=T.RepeatWrapping;lut.magFilter=lut.minFilter=T.LinearFilter;lut.needsUpdate=true;
  const fbo=(bloom=false)=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:!bloom,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});
  const cosmos=fbo(),hdr=fbo(true);
  const u=v=>({value:v});
  const common={time:u(0),resolution:u(new T.Vector2()),lut:u(lut),scalePx:u(1)};
  const space=buildSpace(source,common,quad);
  const view=new T.OrthographicCamera(-1,1,1,-1,0,2);
  function pass(shader,uniforms){
    const scene=new T.Scene(),mat=new T.ShaderMaterial({vertexShader:quad,fragmentShader:source.noise+source[shader],
        uniforms:{...common,...uniforms},depthTest:false,depthWrite:false});
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat);mesh.frustumCulled=false;scene.add(mesh);
    return scene;
  }
  const eyeU={cosmos:u(cosmos.texture),height:u(0),center:u(new T.Vector2()),gaze:u(new T.Vector2()),pupil:u(0),lid:u(1),roll:u(0),wake:u(0),age:u(0),ss:u(ss)};
  const eye=pass('eye',eyeU),finish=pass('finish',{hdr:u(hdr.texture),ss:u(ss)});
  function resize(){
    const factor=manual?1:Math.min(1.5,devicePixelRatio,Math.sqrt(1920*1080/(innerWidth*innerHeight)));
    const w=Math.round(innerWidth*factor), h=Math.round(innerHeight*factor);
    renderer.setSize(w,h,false);cosmos.setSize(w*ss,h*ss);hdr.setSize(w*ss,h*ss);
    common.resolution.value.set(w,h);common.scalePx.value=ss*h/1080;
    space.camera.aspect=w/h;space.camera.updateProjectionMatrix();
  }
  resize();
  if(!manual)addEventListener('resize',resize);
  let s=initial(),pointer=null,pressed=false,epoch;
  function state(){return {i:s.frame,t:s.t,gaze:[...s.gaze],h:s.h,blink:s.blink,pupil:s.pupil,open:s.open};}
  function render(){
    common.time.value=s.t;
    space.update(s.t);
    eyeU.height.value=s.h;eyeU.center.value.fromArray(s.center);eyeU.gaze.value.fromArray(s.gaze);
    eyeU.pupil.value=s.pupil;eyeU.lid.value=s.open;eyeU.roll.value=s.roll;eyeU.wake.value=s.wake;eyeU.age.value=s.age;
    renderer.setRenderTarget(cosmos);renderer.render(space.scene,space.camera);
    renderer.setRenderTarget(hdr);renderer.render(eye,view);
    renderer.setRenderTarget(null);renderer.render(finish,view);
  }
  function frame(i){
    if(i<s.frame)s=initial();
    for(let j=s.frame+1;j<=i;j++){
      advance(s,j,manual?null:[...(pointer||[0,0]),pressed]);
      pressed=false;
    }
    render();return state();
  }
  await renderer.compileAsync(space.scene,space.camera);
  await renderer.compileAsync(eye,view);await renderer.compileAsync(finish,view);
  frame(0);gl.finish();s=initial();
  window.movie={frame,state,gl};
  if(!manual){
    const move=e=>pointer=[2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight];
    addEventListener('pointermove',move);
    addEventListener('pointerdown',e=>{move(e);pressed=true});
    addEventListener('keydown',e=>{
      if(e.key.toLowerCase()==='r'){epoch=undefined;s=initial();pointer=null;pressed=false}
      if(e.code==='Space')pressed=true;
    });
    const run=now=>{epoch??=now;const i=Math.floor((now-epoch)*.06);if(i!==s.frame)frame(i);requestAnimationFrame(run)};
    requestAnimationFrame(run);
  }
}
init().catch(e=>{window.failure=String(e);console.error(e)});
