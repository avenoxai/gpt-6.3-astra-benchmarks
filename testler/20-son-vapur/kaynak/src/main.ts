import './screen.css'
import {createWorld} from './world'
import {overture,introEvents} from './opening'
import {state,step,time,DT,K,handling,type Response,type State} from './sim'
import {clip} from './route'
import {dial} from './watch'
import {Sound} from './sound'
import {audioFrame} from './track'
import {insignia} from './mark'
import {printTicket} from './ticket'
import {Keyboard,keepTrip,lastTrip,newTrip,type Recording} from './record'

const get=(id:string)=>document.getElementById(id)!
const canvas=get('world') as HTMLCanvasElement
const params=new URLSearchParams(location.search),qa=params.has('qa')
const tune=params.get('feel') as Response
const fresh=()=>state((qa||params.has('test'))&&Object.hasOwn(handling,tune)?tune:undefined)
const world=await createWorld(canvas).catch(err=>{
 get('wait').textContent='Görüntü başlatılamadı. WebGL 2 destekli tarayıcıda başlatıcıyı tekrar aç.'
 throw err
})
const panel=get('panel'),hud=get('hud'),start=get('start'),fast=get('fast'),again=get('again'),report=get('report'),settings=get('settings')
const card=get('portcard'),skip=get('skip'),gain=get('gain') as HTMLInputElement
const face=get('instruments') as HTMLCanvasElement
const held=new Keyboard()
const panelDraw=dial(face,params.get('dial')??'voyage')
let arrows=false,noText=false
get('mark').innerHTML=insignia()
let g=qa?fresh():overture()
let playing=false,home=true,dirty=true,yaw=0,pitch=0,wantYaw=0,wantPitch=0
let acc=0,last=0,trip:Recording|null=lastTrip(),tape=newTrip(),replay=false,viewIndex=0,suggested=0
let ctx:AudioContext|undefined,sound:Sound|undefined
function change(){sound?.volume(+gain.value/100)}
gain.oninput=change
try{gain.value=localStorage.getItem('son-vapur-vol')??'65'}catch{}
gain.onchange=()=>{try{localStorage.setItem('son-vapur-vol',gain.value)}catch{}}
function audioOn(){
 if(!window.AudioContext)return
 if(!ctx){
  try{ctx=new AudioContext({latencyHint:'interactive'});sound=new Sound(ctx);change()}
  catch{gain.disabled=true;return}
 }
 void ctx.resume()
}
function refresh(ticket=false){
 const intro=g.n<0
 skip.hidden=!(playing&&intro)
 hud.hidden=!playing||intro
 settings.hidden=qa||playing
 panel.hidden=playing||(qa&&!ticket)
 if(panel.hidden)return
 panel.className=home?'home':g.done?'done':'rest'
 start.textContent=home?'Sefere başla':g.done?(g.route===1?'Dış hattı dene':'Kemerli hattı dene'):'Devam et'
 fast.hidden=!home&&!(g.n<0||g.done)
 fast.textContent=g.done?'Kaydı izle':'Dümene geç'
 again.hidden=home||g.done||g.n<0
 again.textContent=replay?'Dümene geç':'Baştan başla'
 get('caption').textContent=home?'BULUT İSKELESİ':replay?'SEFER KAYDI':'MOLA'
 if(home){report.textContent='';return}
 if(g.done){
  const {route,hits,quality,rescues}=g
  card.replaceChildren(printTicket({route,contacts:hits,seconds:time(g),quality,rescues}))
  report.textContent=rescues?rescues+' kez güvenli noktaya döndün.':''
 }else report.textContent=g.n<0?'Açılış duraklatıldı.':replay?'Kayıt duraklatıldı.':'W A S D veya oklar   ·   Space ile düdük   ·   C ile kamera\nFareyi sürükle ve etrafa bak   ·   R ile güvenli noktaya dön\nH ile göstergeler   ·   F ile tam ekran   ·   Çift tıkla ve bakışı sıfırla'
 card.hidden=!g.done
}
function resume(){
 if(playing)return
 if(home&&g.n<0)g=overture()
 audioOn()
 audioNext=-1
 playing=true;home=false;dirty=true
 held.clear(false);last=performance.now();acc=0
 canvas.focus({preventScroll:true});refresh()
}
function depart(asReplay=false,alternate=0){
 if(asReplay&&!trip)return
 if(ctx){void ctx.close();ctx=undefined;sound=undefined}
 held.clear();g=fresh();tape=newTrip();replay=asReplay;viewIndex=0;suggested=alternate
 wantYaw=wantPitch=yaw=pitch=0;playing=false;resume()
}
function begin(){
 if(g.done)depart(false,3-g.route)
 else resume()
}
function pause(){
 if(!playing)return
 playing=false;held.clear(false)
 if(ctx&&!g.done)void ctx.suspend()
 if(g.done&&!replay){trip=tape;keepTrip(tape)}
 refresh()
}
start.onclick=begin
again.onclick=()=>depart()
fast.onclick=()=>depart(g.done)
skip.onclick=()=>depart()
let fullWasOn=false
document.addEventListener('fullscreenchange',()=>{
 const on=!!document.fullscreenElement
 get('full').title=on?'Tam ekrandan çık':'Tam ekran'
 get('full').setAttribute('aria-label',get('full').title)
 if(fullWasOn&&!on&&playing)pause()
 fullWasOn=on
})
get('full').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{get('full').title='Tarayıcının tam ekran kısayolunu kullan'}
}
addEventListener('keydown',e=>{
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.code==='KeyF'){e.preventDefault();get('full').click();return}
 if(e.code==='Escape'){
  e.preventDefault()
  if(playing)pause()
  else if(!home&&!g.done)resume()
  return
 }
 if((e.code==='Space'||e.code==='Enter')&&!playing&&e.target instanceof HTMLButtonElement)return
 if(e.code==='Enter'){e.preventDefault();if(!playing)begin();else if(g.n<0)depart();return}
 if(e.code==='KeyP'&&!playing&&trip){e.preventDefault();depart(true);return}
 if(!playing)return
 if(g.n<0){
  if(e.code==='Space'){e.preventDefault();depart()}
  return
 }
 if(e.code==='KeyH'){noText=!noText;e.preventDefault();return}
 if(!replay&&held.down(e.code)){
  if(e.code.startsWith('Arrow'))arrows=true
  else if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code))arrows=false
  e.preventDefault()
 }
})
addEventListener('keyup',e=>held.up(e.code))
addEventListener('blur',()=>{if(playing&&!qa)pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!qa)pause()})
function look(){
 const end=tape.view.at(-1)
 if(end?.[0]===g.n)tape.view.pop()
 tape.view.push([g.n,yaw,pitch])
}
canvas.onpointermove=e=>{
 if(e.buttons&&playing&&g.n>=0&&!replay){
  wantYaw-=clip(e.movementX,-185,185)*.0044
  wantPitch=clip(wantPitch+clip(e.movementY,-150,150)*.039,-5.15,10.5)
 }
}
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.ondblclick=()=>{if(!replay&&playing&&g.n>=0){wantYaw=wantPitch=yaw=pitch=0;look()}}
function instruments(){
 const line=panelDraw(g,{replay,suggested,arrows,hidden:noText})
 if(get('tip').textContent!==line)get('tip').textContent=line
}
let audioNext=-1
function advance(){
 if(g.n<0){
  g.n++;introEvents(g)
  if(!g.n){g=fresh();refresh()}
 }else{
  let key=held.take(g.prev)
  if(replay&&trip){
   while(viewIndex<trip.view.length&&trip.view[viewIndex][0]<=g.n){
    const v=trip.view[viewIndex++];yaw=v[1];pitch=v[2]
   }
   key=trip.keys[g.n]
   if(key===undefined){pause();return}
  }else if((key&~g.prev)&(K.rescue|K.cam)){
   wantYaw=wantPitch=yaw=pitch=0;look()
  }else if(wantYaw!==yaw||wantPitch!==pitch){
   const dy=wantYaw-yaw,dp=wantPitch-pitch
   yaw+=Math.abs(dy)<.00012?dy:clip(.235*dy,-.068,.068)
   pitch+=Math.abs(dp)<.0004?dp:clip(.215*dp,-.56,.56)
   look()
  }
  step(g,key)
  if(!replay)tape.keys.push(key)
 }
 if(ctx&&sound){
  // Schedule against the audio clock. A skipped rAF can advance several
  // ticks. Keep attacks apart and bound the lead when recovering.
  const clock=ctx.currentTime
  const at=audioNext<0?clock+.015:clip(audioNext*.68+(clock+.015)*.32,clock+.009,clock+.029)
  sound.tick(at,audioFrame(g))
  audioNext=at+DT
 }
}
let epoch=performance.now(),idle=0
function loop(now:number){
 if(playing){
  // The tab pauses explicitly when hidden. Recover from foreground GPU stalls
  // without dropping 200 ms of physics on a single busy frame.
  acc+=clip((now-last)/1000,0,.5)
  while(acc>=DT&&!g.done&&playing){advance();acc-=DT}
  world.render(g,yaw,pitch)
  if(g.n>=0)instruments()
  if(g.done)pause()
 }else if(dirty||home&&now-idle>=1000/24){
  // An idle shimmer, before the user gesture that enables sound.
  if(home)g=overture(-Math.min(120,(now-epoch)*.001))
  world.render(g,yaw,pitch);dirty=false;idle=now
 }
 last=now;requestAnimationFrame(loop)
}
function size(w:number,h:number){
 world.resize(w,h)
 if(face.width!==w||face.height!==h){face.width=w;face.height=h}
 dirty=true
}
// Keep the scale of text and the dial independent from the 3D buffer.
// "Dengeli" caps the pixel count while retaining antialiasing on ropes.
const level=get('level')
let balanced=params.has('balanced')
if(!qa&&!params.has('test')){
 try{balanced=localStorage.getItem('son-vapur-quality')==='balanced'}catch{}
}
function resize(){
 const w=innerWidth,h=innerHeight
 const scale=balanced?Math.min(1,Math.sqrt(1440000/Math.max(1,w*h))):1
 world.resize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)))
 if(face.width!==w||face.height!==h){face.width=w;face.height=h}
 level.textContent=balanced?'Dengeli':'Sinematik'
 level.setAttribute('aria-label','Görüntü kalitesi, '+level.textContent)
 level.title=balanced?'Tam çözünürlüğe geç':'Çizim yükünü azalt'
 dirty=true
}
level.onclick=()=>{
 balanced=!balanced
 try{localStorage.setItem('son-vapur-quality',balanced?'balanced':'cinema')}catch{}
 resize()
}
resize();window.onresize=resize
get('wait').hidden=true

if(qa){
 Object.assign(window,{sv:{reset(){g=fresh();tape=newTrip()},get(){return g},set(state:State){g=state},intro(t:number){g=overture(t);const p=world.render(g);return {p,n:g.n,stats:{...world.renderer.info.render}}},film(kind:string,t:number){if(kind==='open')return this.intro(t);if(kind==='glass'){g=overture(t);return this.draw('glass')}throw Error('unknown film')},advance(arr:number[]){for(const k of arr){step(g,k);tape.keys.push(k)}},ticket(){if(!g.done)throw Error("voyage in progress");home=false;refresh(true)},draw(mode='play',pose?:number[],yaw=0,pitch=0){const p=world.render(g,yaw,pitch,mode,pose);return {p,n:g.n,stats:{...world.renderer.info.render}}},world,audioFrame,Sound,resize:size,instruments(opts={}){hud.hidden=false;return panelDraw(g,opts)}}})
}else{
 if(params.has('test'))Object.assign(window,{inspectVoyage:()=>({
  ...g,arrows,noText,wake:g.wake.length,playing,replay,yaw,pitch,events:tape.keys.length,ctx:ctx?.state,vol:+gain.value,screen:[canvas.width,canvas.height]
 })})
 refresh();world.render(g)
 epoch=last=performance.now()
 requestAnimationFrame(loop)
}
