import * as T from 'three';
import * as art from './art.js';
import * as light from './light.js';
import {offset,place,S,Y,Z} from './measure.js';
import {actors} from './actors.js';
import {cameraAt} from './flight.js';
import {finish} from './finish.js';
const query=new URLSearchParams(location.search),film=query.has('capture');
const samples=film?+(query.get("samples")||8):1;
const gl=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false,preserveDrawingBuffer:film});
document.body.appendChild(gl.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,16/9,.037,980);
scene.background=new T.Color(1.9,2.11,2.63);
let post,w,h;
function resize(){
 const ratio=film?1:Math.min(1.68,devicePixelRatio,1752/innerWidth);
 w=Math.round(innerWidth*ratio);h=Math.round(innerHeight*ratio);
 gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 post?.dispose();post=finish(gl,w,h,film);
}
resize();addEventListener('resize',resize);
async function load(name){let r=await fetch('assets/'+name+'.bin');if(!r.ok)throw Error(name);return r.arrayBuffer()}
async function init(){
 const [mesh,shade]=await Promise.all([load('model'),load('light')]);
 const [nv,n0,n1,n2]=new Uint32Array(mesh,0,4);
 const baseGeometry=new T.BufferGeometry();
 const buffer=new T.InterleavedBuffer(new Float32Array(mesh,16,nv*12),12);
 for(const [name,count,index] of [['position',3,0],['normal',3,3],['tint',3,6],['uv',2,9],['surface',1,11]]){
  baseGeometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,count,index));
 }
 baseGeometry.setAttribute('irradiance',new T.BufferAttribute(new Float32Array(shade),3));
 baseGeometry.setIndex(new T.BufferAttribute(new Uint32Array(mesh,16+nv*48,n0+n1+n2),1));
 baseGeometry.computeBoundingSphere();
 const sunDir=new T.Vector3(-1,.562,.33).normalize();
 const depth=new T.WebGLRenderTarget(4096,4096);depth.depthTexture=new T.DepthTexture(4096,4096);
 const sunCam=new T.OrthographicCamera(-6.31,6.31,6.31,-6.31,.1,31);
 sunCam.position.copy(sunDir).multiplyScalar(14);sunCam.position.y+=3;sunCam.lookAt(0,3,0);
 const shadow=new T.Scene();const shape=new T.Mesh(baseGeometry,new T.ShaderMaterial({vertexShader:light.shadowV,fragmentShader:light.shadowF,side:T.DoubleSide}));
 shadow.add(shape);gl.setRenderTarget(depth);gl.render(shadow,sunCam);gl.setRenderTarget(null);
 const us={sunDepth:depth.depthTexture,sunDir,sunMatrix:new T.Matrix4().multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse),weave:art.carpet(),dial:art.clockface(),randomTex:art.noise()};
 const rooms=[];
 for(let i=0;i<10;i++){
  let u={...us,eye:new T.Vector3(),nocturne:0.,seconds:0.};
  const mat=new T.ShaderMaterial({vertexShader:light.vertex,fragmentShader:light.fragment,side:T.DoubleSide,
   uniforms:Object.fromEntries(Object.entries(u).map(([k,value])=>[k,{value}]))});
  let room=new T.Mesh(baseGeometry,mat);scene.add(room);rooms.push(room);
 }
 const play=actors(scene);
 function render(t,view=cameraAt(t)){
   const {x,y,z,yaw,tilt,roll,fov,level}=view;
   let base=new T.Vector3().fromArray(offset(Math.floor(level))),factor=S**-level;
   cam.position.set(x,y,z).sub(base).multiplyScalar(factor);
   cam.rotation.set(tilt,-yaw,roll,'YXZ');
   cam.fov=fov;cam.updateProjectionMatrix();
   const seam=view.seam??Math.floor(level)-1;
   rooms.forEach((room,i)=>{
    const mirror=i<3;
    const l=mirror?seam+2-i:Math.floor(level)-4+i;
    room.position.fromArray(offset(l)).sub(base).multiplyScalar(factor);room.scale.setScalar(S**l*factor);
    room.material.uniforms.eye.value.copy(cam.position).sub(room.position).divideScalar(room.scale.x);
    room.material.uniforms.nocturne.value=mirror!==!!view.night?1:0;
    room.material.uniforms.seconds.value=t+(view.hover||0);
    if(mirror){
     let anchor=new T.Vector3().fromArray(offset(seam)).sub(base).multiplyScalar(factor);
     let norm=factor*S**seam;
     room.position.y=2*anchor.y+6*norm-room.position.y;room.position.z=2*anchor.z+8*norm-room.position.z;
     room.rotation.x=Math.PI;
     room.material.uniforms.eye.value.copy(cam.position).sub(room.position).divideScalar(room.scale.x).applyAxisAngle(new T.Vector3(1,0,0),Math.PI);
    }
    room.renderOrder=i<4?5-i:i-4;
    room.visible=mirror?Math.cos(yaw)<.84:l>=seam;
   });
   play(t,base,factor,level,h,view.hover||0,view.night);
   // Integrate a disk aperture without advancing the simulation between samples.
   const cameraOrigin=cam.position.clone(),proj=cam.projectionMatrix.elements;
   const turn=T.MathUtils.smoothstep(t,12.64,15.74);
   const focus=2.24+2.83*turn;
   const aperture=.00492+turn*.0102;
   for(let i=0;i<samples;i++){
    if(samples>1){
     let angle=2.399963*i,r=aperture*Math.sqrt((i+.5)/samples),a=r*Math.cos(angle),b=r*Math.sin(angle);
     cam.position.copy(cameraOrigin);cam.translateX(a);cam.translateY(b);
     proj[8]=-proj[0]*a/focus+.62*((i*5)%samples/(samples-1)-.5)/w;
     proj[9]=-proj[5]*b/focus+.62*((i*3)%samples/(samples-1)-.5)/h;
    }
    gl.setRenderTarget(post.hdr);gl.render(scene,cam);
    if(samples>1)post.integrate(i,samples);
   }
   post.done(t,samples>1);
 }
 render(0);window.drawFrame=frame=>render(frame/60);
 window.ready=true;
 if(!film)tour(render)
}
function tour(render){
 let t=0,view=null,run=true,held=false,previous=performance.now(),keys=new Set(),pointer;
 const fingers=new Map();
 const pinch=()=>{let [a,b]=fingers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
 const inDoor=v=>Math.abs(v.x)<4.21*S && v.y>Y+.086 && v.y<Y+5.4*S;
 function manual(){
  if(view)return;
  const v=cameraAt(t),level=Math.round(v.level),[x,y,z]=place([v.x,v.y,v.z],-level);
  view={...v,x,y,z,level,seam:level-1,night:false,hover:0};
 }
 function replay(){view=null;t=0;held=false;run=true;keys.clear();fingers.clear()}
 function move(f,l=0,up=0){
  const v=view;let d=f*Math.cos(v.tilt);
  v.z+=-d*Math.cos(v.yaw)+l*Math.sin(v.yaw);
  v.x+=d*Math.sin(v.yaw)+l*Math.cos(v.yaw);
  v.y+=f*Math.sin(v.tilt)+up;
  const inFrame=inDoor(v);
  if(v.z<Z+4*S && inFrame){
    [v.x,v.y,v.z]=place([v.x,v.y,v.z],-1);v.level++;
  }else if(v.z>4){
    if(v.seam===v.level && Math.cos(v.yaw)<0){
      // Cross the mouth of the reversed copy. Retain the horizon at the
      // joint, then let local gravity turn the traveller upright.
      v.z=8-v.z;v.y=6-v.y;v.yaw=Math.PI-v.yaw;v.tilt=-v.tilt;
      v.roll+=Math.PI;v.night=!v.night;
    }else{
      [v.x,v.y,v.z]=place([v.x,v.y,v.z]);v.level--;
    }
  }
  v.x=T.MathUtils.clamp(v.x,-4.37,4.37);v.y=T.MathUtils.clamp(v.y,.201,5.489);
  v.z=Math.max(v.z,-3.6);
  if(!inDoor(v) && v.z<Z+4*S+.076&&Math.abs(v.x)<1.854&&v.y<Y+6*S+.1&&v.y>Y-.216)v.z=Z+4*S+.076;
  if(Math.abs(v.level)>8){v.seam-=v.level;v.level=0}
  if(Math.cos(v.yaw)>.88 || v.level>v.seam+1 || v.level<v.seam)v.seam=v.level-1;
 }
 window.addEventListener('dblclick',replay);
 window.addEventListener('pointerdown',e=>{
  manual();held=true;pointer=e;fingers.set(e.pointerId,e);
  gl.domElement.setPointerCapture(e.pointerId);
 });
 function lift(e){
  fingers.delete(e.pointerId);held=!!fingers.size;
  if(held)pointer=fingers.values().next().value;
 }
 window.addEventListener('pointerup',lift);
 window.addEventListener('pointercancel',lift);
 window.addEventListener('pointermove',e=>{if(!held||!view||!fingers.has(e.pointerId))return;
  if(fingers.size===2){
    const distance=pinch();fingers.set(e.pointerId,e);
    move(T.MathUtils.clamp((pinch()-distance)*.017,-.21,.21));return;
  }
  fingers.set(e.pointerId,e);
  view.yaw-=(e.clientX-pointer.clientX)*.004;view.tilt=T.MathUtils.clamp(view.tilt+(e.clientY-pointer.clientY)*.004,-1.39,1.39);pointer=e});
 window.addEventListener('wheel',e=>{manual();move(T.MathUtils.clamp(-e.deltaY*.004,-.36,.36))},{passive:true});
 window.addEventListener('keydown',e=>{
  if(e.code==='Space'){e.preventDefault();if(view||t>=20)replay();else run=!run}
  if(e.code==='KeyR')replay();
  if(/^(Key[WASDQE]|Arrow.*)$/.test(e.code)){manual();keys.add(e.code);e.preventDefault()}
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',()=>{keys.clear();fingers.clear();held=false});
 const on=(...names)=>+names.some(n=>keys.has(n));
 function tick(now){
  let dt=Math.min(.05,(now-previous)*.001);previous=now;
  if(run&&!view){
   t=Math.min(20,t+dt);
   if(t===20)manual();
  }
  if(!view)render(t);
  else{
   view.hover+=dt;
   view.roll*=Math.exp(-dt*2.9);
   let s=dt*2.84;
   move((on('KeyW','ArrowUp')-on('KeyS','ArrowDown'))*s,(on('KeyD','ArrowRight')-on('KeyA','ArrowLeft'))*s,(on('KeyE')-on('KeyQ'))*s);
   const {x,y,z,level}=view;const p=place([x,y,z],level);
   render(t,{...view,x:p[0],y:p[1],z:p[2]})
  }
  window.currentView=view?{...view}:{...cameraAt(t),t};
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
init().catch(e=>{window.failure=e.stack;console.error(e)});
