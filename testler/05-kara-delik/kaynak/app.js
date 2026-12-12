import {init,path} from './scene.js'
import {sound} from './assets.js'
const params=new URLSearchParams(location.search)
const film=params.has("film")
const canvas=document.querySelector("canvas"),page=document.body
const $=id=>document.getElementById(id)
const rad=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const dims=()=>{const d=Math.min(devicePixelRatio||1,2080/innerWidth,1400/innerHeight,Math.sqrt(2450000/(innerWidth*innerHeight)));return [Math.round(innerWidth*d),Math.round(innerHeight*d)]}
async function start(){
 if(film) page.className='film'
 const width=+params.get('w')||1920
 const [w,h]=film?[width,Math.round(width*9/16)]:dims()
 const sim=await init(canvas,w,h,+params.get('scale')||1,params.has('shutter'))
 if(film){window.sim=sim;page.classList.add('ready');return}
 const score=new Audio(sound);score.preload='auto'
 let t=0,playing=false,muted=false,hasAudio=false,anchor=0,revealTimer=0
 let yaw=0,pitch=0,zoom=1,drag=null,dirty=true,locked=false,playID=0
 function wake(){
   clearTimeout(revealTimer);page.classList.remove('quiet')
   if(playing)revealTimer=setTimeout(()=>{if(!locked&&!drag)page.classList.add('quiet')},2450)
 }
 function range(el,v){
   if(document.activeElement!==el||!locked)el.value=String(v)
   el.style.setProperty('--progress',((v-el.min)/(el.max-el.min)*100)+'%')
 }
 function draw(){
  const {az,el}=sim.draw(t,yaw,pitch,zoom)
  const a=((az/rad+180)%360+360)%360-180,i=90-el/rad
  $('clock').textContent='00:'+String(Math.floor(t)).padStart(2,'0')
  $('yawValue').value=Math.round(a)+'°'
  $('tiltValue').value=Math.round(i)+'°'
  range($('time'),t);range($('yaw'),a);range($('tilt'),i)
  dirty=false
 }
 function stop(){
   playID++;playing=false;score.pause();page.classList.remove('playing')
   $('play').setAttribute('aria-label','Oynat')
   wake()
 }
 function play(){
   if(t>=39.999)seek(0)
   const id=++playID
   page.classList.remove('fresh');page.classList.add('playing')
   $('play').setAttribute('aria-label','Duraklat')
   hasAudio=false;playing=true;score.currentTime=t;anchor=performance.now()*.001-t
   score.play().then(()=>{if(id===playID)hasAudio=true}).catch(()=>{
     if(id===playID){console.info('Ses oynatılamadı.');page.classList.add('muted')}
   })
   wake()
 }
 function toggle(){if(playing)stop();else play()}
 function seek(v){
   t=clamp(v,0,40);score.currentTime=t;anchor=performance.now()*.001-t
   dirty=true
   page.classList.remove('fresh')
   if(t===40)stop()
 }
 function loop(stamp){
   if(playing&&!locked){
     t=Math.min(40,hasAudio?(score.ended?40:score.currentTime):Math.max(t,stamp*.001-anchor))
     if(hasAudio ? score.ended : t>=40){stop();t=40}
     dirty=true
   }
   if(dirty)draw()
   requestAnimationFrame(loop)
 }
 function reset(){yaw=0;pitch=0;zoom=1;dirty=true}
 function mute(){
   muted=!muted;score.muted=muted;page.classList.toggle('muted',muted)
   $('sound').setAttribute('aria-label',muted?'Sesi aç':'Sesi kapat')
 }
 function full(){if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.()}
 $('play').onclick=toggle;$('sound').onclick=mute;$('reset').onclick=reset;$('full').onclick=full
 $('time').oninput=e=>seek(+e.target.value)
 $('yaw').oninput=e=>{yaw=+e.target.value*rad-path(t).az;dirty=true}
 $('tilt').oninput=e=>{pitch=(90-e.target.value)*rad-path(t).el;dirty=true}
 for(const el of document.querySelectorAll('input')){
   el.onpointerdown=e=>{locked=true;if(playing)score.pause();el.setPointerCapture(e.pointerId)}
   el.onlostpointercapture=()=>{locked=false;if(playing)play();dirty=true;wake()}
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]}
 canvas.onpointermove=e=>{
   if(drag){
    const p=path(t)
    yaw=drag[2]-(e.clientX-drag[0])*3.6/innerWidth
    pitch=clamp(drag[3]+(e.clientY-drag[1])*1.8/innerHeight,.023-p.el,1.553-p.el)
    dirty=true
   }
 }
 canvas.onlostpointercapture=()=>{drag=null;wake()}
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.52,1.74);dirty=true;wake()},{passive:false})
 canvas.ondblclick=full
 window.onkeydown=e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return
  const k=e.key.toLowerCase()
  if(k===' '){e.preventDefault();if(!e.repeat)toggle()}
  else if(k==='r')reset()
  else if(k==='m')mute()
  else if(k==='f')full()
  else if(k==='h'){clearTimeout(revealTimer);page.classList.toggle('quiet');return}
  else if(e.target.tagName!=='INPUT'&&(k==='arrowleft'||k==='arrowright'))seek(t+(k==='arrowright'?1:-1))
  wake()
 }
 addEventListener('pointermove',wake);addEventListener('pointerdown',wake)
 addEventListener('resize',()=>{sim.size(...dims());dirty=true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop();else dirty=true})
 document.addEventListener('focusin',wake)
 draw();page.classList.add('ready');requestAnimationFrame(loop)
}
start().catch(e=>{$('load').textContent='WebGL 2 ile çalışan bir tarayıcı gerekli. '+e.message;console.error(e.stack)})
