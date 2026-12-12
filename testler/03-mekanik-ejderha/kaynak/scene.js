import * as T from 'three';
import {v,vec,point,PI,TAU,sin,cos,ramp,bell,mix,sat} from './workshop.js';
import {dragon} from './body.js';
import {world} from './world.js';
import {makeLens} from './lens.js';
import {miracle} from './moths.js';

const params=new URLSearchParams(location.search),film=params.has('film');
const canvas=document.createElement('canvas');document.body.appendChild(canvas);
let width=Number(params.get('w'))||innerWidth,height=Number(params.get('h'))||innerHeight;
const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:film});
renderer.setSize(width,height,false);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,width/height,.05,180);
const setWorld=world(scene,renderer),beast=dragon(scene),scatter=miracle(scene,beast.head),lens=makeLens(renderer,width,height,film);
const pointer={x:0,y:0,tx:0,ty:0,time:-100,last:0};
function tap(time){if(time-pointer.time>14.7)pointer.time=time}
function pose(t){
  let a=t-pointer.time;
  let rise=ramp(4.312,6.07,a)*(1-ramp(9.06,11.21,a)),
    crouch=ramp(1.66,3.86,a)*(1-ramp(4.113,5.28,a))+.272*bell(a,11.19,.379),
    spread=ramp(3.11,5.53,a)*(1-ramp(9.57,12.32,a)),
    launch=ramp(5.83,7.22,a)*(1-ramp(7.51,8.176,a)),
    burst=bell(a,8.203,.369),power=ramp(1.95,6.36,a)*(1-ramp(8.039,9.827,a)),
    open=.112*bell(a,1.04,.64)+ramp(5.62,6.873,a)*(1-ramp(8.56,9.72,a)),
    blink=bell(t,1.076,.091)+bell(a,.147,.087)+bell(a,3.96,.161)+bell(a,10.945,.104)+bell(a,14.69,.152);
  if(!film&&a>15)blink+=bell(t%5.732,2.4,.125);
  const eclipse=ramp(2.87,6.32,a)*(1-ramp(8.08,11.66,a));
  return {t,a,eclipse,rise,crouch,spread,launch,burst,power,open,blink,width,height,
    look:film?-.3+.968*ramp(2.402,4.94,t)-.722*ramp(4.856,7.088,t)-.337*ramp(14.93,17.05,t):pointer.x,
    up:film?.21*sin(t*1.29)-.49*bell(a,13.67,.87):pointer.y}
}
// Position and aim are evaluated in world space using rig landmarks.
function direct(s){
  let {t,a,rise,power}=s,head=beast.head;
  let center=point(head,[0,0,.42]),eye=point(head.eye,[0,0,.088]);
  let gaze=point(head.eye,[0,0,1.088]).sub(eye),nose=point(head,[0,.31,1.595]);
  let pos,aim,fov;
  if(film){
    const out=ramp(1.406,5.851,t),wide=ramp(4.917,10.325,t),final=ramp(15.201,18.586,t);
    let close=eye.clone().addScaledVector(gaze,1.043+.253*t).add(v(-.129,.147-.068*t,.254-.074*t));
    let mid=center.clone().add(v(4.91,1.014,4.615));
    let sweep=.97-.183*ramp(4.91,8.27,t)-1.258*ramp(10.63,16.58,t);
    let dist=12.535+9.62*ramp(7.065,10.035,t)-1.621*ramp(12.21,15.591,t);
    let W=v(dist*sin(sweep),3.026-1.116*ramp(6.49,10.65,t)+3.846*ramp(11.088,16.37,t),dist*cos(sweep));
    let end=center.clone().lerp(nose,.433).add(v(-4.65+1.095*ramp(17.2,20,t),1.053,4.191-1.026*ramp(17.2,20,t)));
    pos=close.lerp(mid,out).lerp(W,wide).lerp(end,final);
    aim=eye.clone().add(v(0,.023,0)).lerp(center,out).lerp(v(.735*bell(t,10.96,2.25),2.48+1.379*rise+.628*s.spread+.771*bell(t,9.57,.819),.113+1.354*power),wide).lerp(center.clone().lerp(nose,.45).add(v(0,.156,0)),final);
    fov=32+6*wide-9*final;
    s.aperture=mix(mix(26,3.7,out),1.75,wide)+final*6;
    s.exposure=.765+.103*(1-wide)+.036*final;
    let impulse=bell(a,8.16,.305)+.39*bell(a,11.15,.183);
    pos.x+=impulse*.093*sin(t*47);pos.y+=impulse*.064*cos(t*63);
    s.focus=mix(pos.distanceTo(aim),pos.distanceTo(nose),final*.68)
  }else{
    let phi=.72+pointer.x*.654-.42*rise,dist=(12.25+9.416*s.spread)*Math.max(1,1.62/(width/height));
    pos=v(dist*sin(phi),4.536+pointer.y*3.24,dist*cos(phi));
    aim=v(0,2.64+1.579*rise+.639*s.spread,.479);fov=38;s.focus=pos.distanceTo(aim);s.aperture=1.4;s.exposure=.8
  }
  camera.position.copy(pos);camera.fov=fov;camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function draw(time){
  const s=pose(time);
  setWorld(s);beast.update(s);direct(s);scatter(s,camera);
  lens.render(scene,camera,s);
  return {a:s.a,rise:s.rise,spread:s.spread}
}
if(!film){
  addEventListener('pointermove',e=>{pointer.tx=e.clientX/innerWidth*2-1;pointer.ty=1-2*e.clientY/innerHeight});
  canvas.addEventListener('pointerdown',()=>tap(pointer.last));addEventListener('keydown',e=>{if(e.code==='Space')tap(pointer.last)});
  addEventListener('resize',()=>{
    width=innerWidth;height=innerHeight;renderer.setSize(width,height,false);lens.resize(width,height);camera.aspect=width/height
  });
}
await renderer.compileAsync(scene,camera);draw(0);
window.READY=true;
if(film){
  window.frame=i=>{
    if(!Number.isInteger(i)||i<0||i>1199)throw Error('Expected an integer frame from 0 through 1199');
    pointer.time=-100;if(i>=270)tap(270/60);
    return draw(i/60)
  }
}else{
  const start=performance.now();
  function tick(now){
    let t=(now-start)*.001,lag=1-Math.exp(-5.69*(t-pointer.last));
    pointer.x+=lag*(pointer.tx-pointer.x);pointer.y+=lag*(pointer.ty-pointer.y);pointer.last=t;
    window.state=draw(t);requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
