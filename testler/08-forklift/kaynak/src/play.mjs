import {T,V,pi} from './craft.mjs'
import {goal,racks,obstacles,extras,fresh,step,dt,alignment,inside,deck,local,world,clamp,fork} from './sim.mjs'
import {liveSound} from './sound.mjs'
const $=id=>document.getElementById(id),fmt=(v,n=2)=>v.toFixed(n).replace('.',','),deg=a=>Math.atan2(Math.sin(a),Math.cos(a))*180/pi
const {abs,sin,cos,hypot}=Math
function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
function inset(s){
 const ctx=$('map').getContext('2d')
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0c1519';ctx.fillRect(0,0,332,408)
 const on=s.held||s.load.y===deck,target=on?goal:s.load,heading=on?0:s.load.a
 ctx.translate(166,121);ctx.scale(81,81);ctx.rotate(heading);ctx.translate(-target.x,-target.z)
 const rect=(x,z,w,d,fill)=>{
  ctx.fillStyle=fill;ctx.fillRect(x-w/2,z-d/2,w,d)
 }
 ctx.lineWidth=.014;ctx.strokeStyle='#364b55'
 for(let i=-6;i<=6;i++){
  let x=target.x+i*.5,z=target.z+i*.5
  ctx.beginPath();ctx.moveTo(x,target.z-2);ctx.lineTo(x,target.z+4);ctx.stroke()
  ctx.beginPath();ctx.moveTo(target.x-2,z);ctx.lineTo(target.x+2,z);ctx.stroke()
 }
 if(on){
   rect(goal.x,goal.z,2.9,1.24,'#354046')
   rect(goal.x,goal.z+.59,2.9,.06,'#eb742d')
   for(let n of [-1,1])rect(goal.x+n*.69,goal.z,.056,1.26,'#ffb32d')
   rect(goal.x,goal.z,1.29,1.21,'#ffc04036')
 }
 const p=s.load
 ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-p.a)
 rect(0,0,1.22,1.2,'#a984565d')
 ctx.strokeStyle='#dab98a';ctx.lineWidth=.027;ctx.strokeRect(-.61,-.60,1.22,1.2)
 for(let x of [-.548,0,.548])rect(x,0,.122,1.2,'#bd9562')
 ctx.restore()
 ctx.save();ctx.translate(s.x,s.z);ctx.rotate(-s.a)
 rect(0,.738,1.27,2.2,'#62757e')
 rect(0,.566,1.074,1.416,'#1d3039')
 rect(0,-.41,1.135,.18,'#b9c4cb')
 for(let x of [-.303,.303])rect(x,-1.193+(s.h-.25)*sin(s.t),.11,1.15,'#74f7dd')
 ctx.restore()
 ctx.save();ctx.setLineDash([.057,.048]);ctx.strokeStyle='#ffc755';ctx.beginPath()
 ctx.moveTo(target.x,target.z-1.5);ctx.lineTo(target.x,target.z+3.6);ctx.stroke()
 ctx.restore()
}
function map(s){
 const ctx=$('map').getContext('2d')
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0c1519';ctx.fillRect(0,0,332,408)
 ctx.translate(166-clamp(s.x-1,-10,10)*11,204-clamp(s.z,-7,4)*11);ctx.scale(11,11)
 ctx.fillStyle='#162429';ctx.fillRect(-21,-25,42,47)
 ctx.lineWidth=.044;ctx.strokeStyle='#30434a'
 for(let i=-6;i<=6;i++){
  ctx.beginPath();ctx.moveTo(i*4.5,-25);ctx.lineTo(i*4.5,22);ctx.stroke()
  ctx.beginPath();ctx.moveTo(-21,4.5*i);ctx.lineTo(21,4.5*i);ctx.stroke()
 }
 for(let r of racks){
   ctx.save();ctx.translate(r.x,r.z);ctx.rotate(-r.a);ctx.fillStyle='#51626b'
   for(let j=0;j<r.n;j++)ctx.fillRect(2.94*(j-r.n/2)+.05,-.62,2.84,1.24)
   ctx.restore()
 }
 ctx.fillStyle='#91755a'
 for(let [x,z] of extras)ctx.fillRect(x-.61,z-.6,1.22,1.2)
 ctx.save();ctx.strokeStyle='#d9ac5d99';ctx.lineWidth=.15;ctx.setLineDash([.44,.45]);ctx.beginPath()
 ctx.moveTo(0,17);ctx.lineTo(0,12.2);ctx.bezierCurveTo(0,9,-2,6,-1.5,4);ctx.bezierCurveTo(-.4,-.3,2.8,-3,2.8,-6.1);ctx.lineTo(2.8,-10.9);ctx.stroke();ctx.restore()
 ctx.fillStyle='#ffc554';ctx.fillRect(1.42,-12.7,2.76,1.41)
 ctx.font='bold 1.83px sans-serif';ctx.fillText('B-07',.6,-14.33)
 ctx.fillStyle='#62edc9';ctx.fillRect(s.load.x-.65,s.load.z-.64,1.3,1.28)
 ctx.save();ctx.translate(s.x,s.z);ctx.rotate(-s.a)
 ctx.fillStyle='#f5faf9';ctx.beginPath();ctx.moveTo(0,-1.99);ctx.lineTo(1.205,1.539);ctx.lineTo(0,1);ctx.lineTo(-1.205,1.539);ctx.fill()
 ctx.restore()
}
function guidance(s,c,muted,preset){
 const a=alignment(s),load=s.load,on=load.y===deck&&!s.held
 const reach=hypot(a.x,a.z),height=s.h
 const err=hypot(load.x-goal.x,load.z-goal.z)
 const good=err<=.115&&abs(sin(load.a))<.078
 let stage='01  /  PALET ALIMI',label='Palete düz yaklaş',hint='V ile girişleri gör. Son metrede Shift basılı tut.',feedback='Palet merkezi',line=''
 if(s.won){
   stage='04  /  TAMAMLANDI';label='Teslimat başarılı';hint='Merkezden sapma '+fmt(s.err*100,1)+' cm. R ile tekrar dene.'
   feedback='B-07  ·  Yük rafta';line='Çatallar serbest'
 }else if(!s.held){
   line='Yanal '+fmt(a.x)+' m    İleri '+fmt(a.z)+' m    '+fmt(deg(a.a),1)+'°'
   if(on&&good){stage='04  /  ÇIKIŞ';label='Çatalları geri çek';hint='F ile boşluk aç. S ile düz geri çık.';feedback='Raf yükü taşıyor';line='Sapma '+fmt(err*100,1)+' cm'}
   else if(inside(s)&&abs(s.t)<.0005&&a.h>-.083&&a.h<.004){
      label='Yükü kaldır';hint='E ile 40 cm’ye kaldır veya F tuşuna bas.';feedback='Çatallar yerinde'
   }else if(on){label='Paleti yeniden ortala';hint='F ile çatalları hizala. Yükü alıp konumunu düzelt.'}
   else if(abs(s.t)>.0005||s.h<.034||s.h>.09){label='Çatalları girişe hizala';hint='F ile çatalı giriş yüksekliğine getir.'}
   else if(reach<1.51){label='İki girişe de ilerle';hint='Shift + W ile yavaşça ilerle. E ile yükü al.'}
 }else{
   const close=a.z<4.9&&abs(a.x)<3.65
   stage='02  /  SEVK';label='B-07 rafına ilerle';hint='Haritadaki sarı yolu izle. O ile yukarıdan bak.'
   feedback='Yük taşınıyor';line='Rafa '+fmt(reach,1)+' m    Çatal '+fmt(height)+' m'
   if(close){
     stage='03  /  YERLEŞTİRME'
     feedback='Merkez hatası'
     line='Yanal '+fmt(a.x*100,0)+' cm    İleri '+fmt(a.z*100,0)+' cm    '+fmt(deg(a.a),1)+'°'
     if(abs(s.t)>.0005){label='Direği düzle';hint='X tuşunu basılı tut. Raf yüksekliği 1,91 m.'}
     else if(good){label='Yükü rafa indir';hint='Q ile 1,96 m’ye indir veya F tuşuna bas.';feedback='Merkezde'}
     else if(height<2.022||height>2.15){label='Çatalı 2,10 m’ye getir';hint='Dur ve F tuşuna bas ya da E ve Q ile ayarla.'}
     else {label='Sarı işaretlere ortala';hint='Yavaşça yaklaş. Hedef en fazla 11,5 cm sapma.'}
   }else if(height<.26){label='Yükü biraz daha kaldır';hint='E ile 40 cm’ye kaldır veya F tuşuna bas.'}
 }
 if(s.blocked&&!s.won&&s.blocked!=='Palet dayandı')feedback=s.blocked
 if(preset!==null)feedback='Hidrolik  ·  '+fmt(preset)+' m'
 text('stage',stage);text('goal',label);text('info',hint);text('feedback',feedback);text('align',line)
 text('speed',fmt(abs(s.v)*3.6,1));text('gear',s.v<-.03?'GERİ':s.v>.03?'İLERİ':'HIZ')
 text('height',fmt(height));text('tilt',fmt(s.t*180/pi,1)+'°')
 const zoomed=(s.held?abs(a.z)<1.64&&abs(a.x)<1.38:reach<1.72)&&!s.won
 text('camera',(zoomed?'HİZA':['TAKİP','KABİN','ÇATAL','ÜST'][c])+(muted?' ×':''))
 $('bay').style.background=s.won?'#68e8b9':'#ffc046'
 if(zoomed)inset(s);else map(s)
}
function cameraPose(cam,s,mode,yaw,pitch,dist){
 const angle=s.a+yaw
 if(mode===2&&(s.held||s.load.y===deck||inside(s))){
  const side=s.x>4.46?-1:1
  const p=world(s,side*1.65,-.376),q=world(s,0,-1.023)
  cam.position.set(p.x,s.h+.28,p.z)
  cam.lookAt(q.x,s.h+.103,q.z);cam.rotateY(yaw);cam.rotateX(pitch);cam.fov=48
 }else if(mode===1||mode===2){
  const fp=fork(s,0,-.18,.23),p=mode===1?{...world(s,.06,.962),y:1.906}:fp
  cam.position.set(p.x,p.y,p.z)
  cam.rotation.order='YXZ'
  cam.rotation.set((mode===1?-.181:s.t-.133)+pitch,angle,0)
  cam.fov=mode===1?75:66
 }else if(mode===3){
  cam.position.set(s.x,8.05,s.z-.96);cam.lookAt(s.x,0,s.z-.961)
  cam.fov=51
 }else{
  const aim=V(s.x,1.06+s.h*.37,s.z-.09)
  const radius=dist*cos(pitch+.414)
  const dest=V(aim.x+sin(angle)*radius,aim.y+dist*sin(.414+pitch),aim.z+cos(angle)*radius)
  // Keep a shoulder camera out of the stock when crossing a narrow aisle.
  let cut=1
  for(let n=1;n<=32;n++){
    let v=aim.clone().lerp(dest,n/32)
    if(obstacles.some(o=>{
      if(abs(v.x-o.x)>2.5||abs(v.z-o.z)>2.5||v.y>o.hi+.2||v.y<o.lo-.2)return false
      const rel=local(o,v)
      return abs(rel.x)<o.w+.17&&abs(rel.z)<o.d+.17
    })){cut=Math.max(0,(n-1)/32);break}
  }
  cam.position.lerpVectors(aim,dest,cut)
  if(cut<.78)cam.position.y+=3.75*(.78-cut)
  cam.position.y=Math.max(.29,cam.position.y);cam.lookAt(aim);cam.fov=52
 }
}
export function game({view,canvas,states,draw,update}){
 const pressed=new Set(),down=(...keys)=>keys.some(k=>pressed.has(k))
 let s=fresh(),mode=0,camYaw=.458,camPitch=.09,dist=5.74,drag=false,audio,muted=false,auto=null,filmStart=null
 let accumulator=0,frame=0,last=performance.now(),lastDraw=-1
 function look(m){mode=m;camYaw=m===0?.458:0;camPitch=m===0?.09:0}
 function reset(){s=fresh();filmStart=null;pressed.clear();look(0);auto=null;dist=5.74;lastDraw=-1}
 function startAudio(){
  if(!audio){try{audio=liveSound()}catch(e){console.error(e)}}
  audio?.resume()
 }
 function select(){
  const a=alignment(s)
  if(s.held){
    if(hypot(a.x,a.z)<.115&&abs(sin(a.a))<.078)return 1.963
    if(a.z<5.1&&abs(a.x)<3.71)return 2.1
    return .407
  }
  if(s.load.y===deck&&s.load.z< -11.5){
    if(inside(s)&&hypot(s.load.x-goal.x,s.load.z-goal.z)>.115)return 2.10
    return 1.963
  }
  return inside(s)&&s.h<.093?.407:.056
 }
 addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return
  e.preventDefault();pressed.add(e.code)
  if(e.repeat)return
  startAudio()
  switch(e.code){
   case 'KeyR':reset();break
   case 'KeyC':look(mode===1?0:1);break
   case 'KeyV':look(mode===2?0:2);break
   case 'KeyO':look(mode===3?0:3);break
   case 'KeyH':$('help').hidden=!$('help').hidden;break
   case 'KeyM':muted=!muted;audio?.mute(muted);break
   case 'KeyP':filmStart=filmStart===null?performance.now():null;lastDraw=-1;break
   case 'Escape':filmStart=null;lastDraw=-1;look(0);break
   case 'KeyF':auto=select();s.hyd=0;break
   case 'KeyQ':case 'KeyE':case 'KeyT':case 'KeyY':case 'KeyX':auto=null;break
  }
 })
 addEventListener('keyup',e=>pressed.delete(e.code))
 addEventListener('blur',()=>{pressed.clear();drag=false;audio?.mute(true)})
 addEventListener('focus',()=>audio?.mute(muted))
 canvas.onpointerdown=e=>{startAudio();drag=true;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!drag)return
  camYaw-=e.movementX*.005;camPitch=clamp(camPitch+(mode===0?1:-1)*e.movementY*.004,mode===0?-.532:-1.06,1.06)
 }
 canvas.onpointerup=canvas.onpointercancel=()=>drag=false
 canvas.ondblclick=()=>look(mode)
 canvas.onwheel=e=>dist=clamp(dist+.004*e.deltaY,3.65,7.96)
 function resize(){
   const scale=Math.min(1,1536/innerWidth,962/innerHeight)
   view.resize(Math.max(2,Math.round(innerWidth*scale)),Math.max(2,Math.round(innerHeight*scale)))
 }
 addEventListener('resize',resize);resize()
 function tick(){
   const u={manual:true,drive:+down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),turn:+down('KeyA','ArrowLeft')-down('KeyD','ArrowRight'),brake:down('Space'),creep:down('ShiftLeft','ShiftRight'),lift:+down('KeyE')-down('KeyQ'),tilt:+down('KeyT')-down('KeyY'),level:down('KeyX')}
   if(auto!==null){
     u.level=true;u.creep=false;u.brake=true
     let diff=auto-s.h
     if(abs(s.t)>.0005)u.lift=0
     else if(abs(diff)<.0015){auto=null;s.hyd=0}
     else u.lift=Math.sign(diff)*Math.min(1,Math.sqrt(3.5*abs(diff))/.52)
   }
   step(s,u)
   if(s.blocked&&auto!==null&&s.hyd===0&&s.tiltSpeed===0)auto=null
 }
 function play(now){
  const delta=Math.min(.124,(now-last)/1000);last=now
  if(filmStart!==null&&now-filmStart>=40000)filmStart=null
  $('hud').hidden=filmStart!==null
  if(filmStart!==null){
    const i=clamp(Math.floor((now-filmStart)*.06),0,2399)
    if(i!==lastDraw){draw(i);audio?.sync(states[i]);lastDraw=i}
  }else{
    accumulator+=delta
    while(accumulator>=dt){tick();accumulator-=dt}
    update(s);cameraPose(view.camera,s,mode,camYaw,camPitch,dist)
    view.render(frame++)
    guidance(s,mode,muted,auto)
    audio?.sync({...s,view:[.87,1,.81,.63][mode],pan:-.23*Math.sin(camYaw)})
  }
  requestAnimationFrame(play)
 }
 $('boot').hidden=true
 requestAnimationFrame(play)
}
