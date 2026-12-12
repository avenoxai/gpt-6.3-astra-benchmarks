import {sync,unlock,silence,mute} from './sound.js'
import {fx} from './fx.js'
import {exterior} from './outside.js'
import {T,scene,cam,gl,u,PI,TAU,vec,rr,sin,cos,abs,smooth,clamp,mix,size,render} from './engine.js'
import * as S from './sim.mjs'
import {pose} from './hero.js'
import {interiors} from './world.js'
import replay from './replay.json'
function view(p){
 let {x,y,s,t,lean}=p,focus=vec(x,y,-s),look=vec(),pos=vec(),roll=0,fov=59
 let intro=1-smooth(0,2.56,t),stop=smooth(74,84,s)*(1-smooth(14,15.9,t)),lift=smooth(19.6,21.8,t)*(1-smooth(21.8,24.8,t)),ramp=smooth(12.86,14.93,t)*(1-smooth(110,123,s)),portal=smooth(170,187,s)
 let yaw=2.04*intro-.49*stop+.18*sin(t*.9)*(1-portal)*(1-intro)+1.63*lift
 let dist=6.37-3.38*intro+.32*stop-.97*lift-3.96*portal
 let ground=Math.max(0,Math.min(14.2,(s-84)*S.slope))
 if(s>116)ground=14.2+27.4*S.rising(t)+clamp((s-151)/11.2)*2.24+clamp((s-162.2)/3.8)*.76+clamp((s-166)/23)*6.9
 let base=mix(ground,y,.28)
 pos.set(x*.87+sin(yaw)*dist,base+3.71-2.3*intro-1.41*stop-2.01*ramp-.46*lift-1.55*portal, -s+cos(yaw)*dist)
 look.set(x*.70,base+1.07+.099*intro+2.26*stop+2.07*ramp+.707*lift+.66*portal,-s-2.64+2.42*intro+2.47*lift+2*portal)
 fov=59-intro*11+stop*12+lift*2-portal*4
 roll=.021*sin(t*.87)+.028*lean+.121*sin(PI*S.turn(t))-.043*lift;
 if(s>181){
 let a=smooth(181,190,s),b=smooth(189,211,s),c=smooth(209,275,s),reveal=smooth(246,382,s)
 let az=mix(-.09,-.63,b)-c*1.36-reveal*.43
 let rad=3.07+1.38*b+c*5.8+reveal*(363+59*reveal)
 let goal=vec(x,y+.75,-s).lerp(vec(0,-24,-206),reveal)
 let cp=focus.clone().add(vec(sin(az)*rad,2.86+2.16*b+1.8*c+reveal*164,cos(az)*rad))
 pos.lerp(cp,a);pos.x*=1-.68*smooth(179,183,s)*(1-smooth(189,192,s));look.lerp(goal.add(vec(0,-1.37*b*(1-c)-.45*a*(1-c),-1.47*(1-c))),a)
 roll=mix(roll,.076*sin(b*PI)-.063*sin(PI*c),a)*(1-reveal)
 fov=mix(fov,62+7*b-16*reveal,a)
 }
 let glimpse=smooth(.86,1.96,t)*(1-smooth(2.12,2.82,t))
 look.y+=glimpse*1.72;pos.y-=glimpse*.73;fov+=glimpse*12.6
 let shake=.035*sin(PI*S.turn(t))+.027*Math.exp(-Math.max(0,t-p.land)*19)+.007*(1-portal)
 pos.y+=shake*sin(t*38);pos.x+=shake*cos(t*45)
 cam.position.copy(pos);cam.lookAt(look);cam.rotateZ(roll);cam.fov=fov;cam.updateProjectionMatrix()
 u.outdoor.value=smooth(181,190,s)
 u.flash.value=.47*Math.exp(-(((s-189)/3.3)**2))+.33*u.spark.value
}
let p=S.fresh(),ri=0,keys=0,record=true
function tick(){
 if(record){if(ri<replay.length&&replay[ri][0]===p.n)keys=replay[ri++][1]}
 S.simulate(p,keys)
}
function reset(){silence();p=S.fresh();keys=0;ri=0}
function draw(){u.time.value=p.t;interiors(p);exterior(p);pose(p);view(p);fx(p);render()}
function seek(f){if(p.n>2*f)reset();while(p.n<2*f)tick();draw()}
window.run={seek,state:()=>p,gl,cam,scene,size}
const exportMode=location.search.includes("capture")
if(exportMode){size(1920,1080,true);seek(0);gl.getContext().finish();window.ready=true}
else{
function resize(){let w=Math.min(1680,innerWidth*devicePixelRatio),h=Math.round(w*innerHeight/innerWidth);size(w,h,true)}
resize();window.onresize=resize
let current=0,time=0,acc=0
const maps={KeyW:1,ArrowUp:1,KeyS:2,ArrowDown:2,KeyA:4,ArrowLeft:4,KeyD:8,ArrowRight:8,Space:16}
window.onkeydown=e=>{
 if(e.repeat)return
 unlock();if(e.code==='KeyM')mute()
 if(e.code==='KeyP'){record=true;current=0;reset()}
 if(e.code==='KeyR'||(record&&maps[e.code])){record=false;reset()}
 if(maps[e.code]){e.preventDefault();current|=maps[e.code]}
}
window.onkeyup=e=>{if(maps[e.code])current&=~maps[e.code]}
window.addEventListener('pointerdown',unlock)
window.onblur=()=>current=0
function loop(ms){
 let dt=Math.min(.084,(ms-time)*.001);time=ms;acc+=dt;
 while(acc>=S.DT){if(!record)keys=current;tick();acc-=S.DT;if(p.fail>.47||p.n>=4800)reset()}
 sync(p);draw();requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
}
