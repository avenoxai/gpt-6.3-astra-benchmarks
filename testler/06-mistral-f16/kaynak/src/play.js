import {Vector3,MathUtils as M} from './three.module.js'
import {pose} from './motion.js'
const $=k=>document.getElementById(k)
export function run(stage){
 document.body.insertAdjacentHTML('beforeend',`<div id="dock">
 <div id="tips" hidden>
 <span><kbd>W S</kbd> Yüksel / alçal</span><span><kbd>A D</kbd> Dön</span><span><kbd>C</kbd> Kamera</span>
 <span><kbd>G</kbd> Gemi</span><span><kbd>Sürükle</kbd> Serbest bakış</span><span><kbd>Kaydır</kbd> Yakınlaş</span>
 <span><kbd>Boşluk</kbd> Duraklat</span><span><kbd>R</kbd> Tekrar</span><span><kbd>M</kbd> Ses</span>
 <span><kbd>F</kbd> Tam ekran</span><span><kbd>Esc</kbd> Gösteriye dön</span></div>
 <nav><span id="mode">MISTRAL 07</span><button id="pause" title="Boşluk">Duraklat</button>
 <button id="replay" title="R">Tekrar</button><input id="time" type="range" min="0" max="39.98333" value="0" step="0.01666667" aria-label="Gösteride ilerle"><time id="clock">0:00</time>
 <button id="cam" title="C">Kamera</button><button id="sound" title="M">Sesi aç</button><button id="full" title="F">Tam ekran</button>
 <button id="help" title="Kontroller">?</button></nav></div>`)
 const {renderer,camera,hero,ship}=stage,canvas=renderer.domElement
 const delta=1/60,keys=new Set()
 let tick=0,paused=false,orbit=null,manual=null,alt=0,drag=null,stamp=performance.now(),budget=0,hide,enabled=false,changed=true
 const showAudio=new Audio('assets/Mistral.m4a'),freeAudio=new Audio('assets/Arcade.wav')
 let track=showAudio
 for(let a of [showAudio,freeAudio]){a.loop=true;a.preload='auto';a.volume=.77}
 freeAudio.preservesPitch=false
 const getTime=()=>tick*delta
 function activate(){
 document.body.classList.remove('idle');clearTimeout(hide)
 if(!paused&&$('tips').hidden)hide=setTimeout(()=>document.body.classList.add('idle'),3100)
 }
 function sync(seek=false){
 const source=manual?freeAudio:showAudio
 if(track!==source){track.pause();track=source}
 if(!enabled||paused){track.pause();return}
 if(seek&&!manual)track.currentTime=getTime()
 if(track.paused)track.play().catch(e=>{if(e.name!=='AbortError'&&source===track){enabled=false;$('sound').textContent='Sesi aç'}})
 }
 function redraw(){
 changed=true;activate()
 $('pause').textContent=paused?'Sürdür':'Duraklat'
 $('sound').textContent=enabled?'Sesi kapat':'Sesi aç'
 $('mode').textContent=orbit?(orbit.deck?'GEMİ':'BAKIŞ'):manual?'SERBEST':alt?['','TAKİP','PROFİL','ÖN'][alt]:'MISTRAL 07'
 }
 function show(reset=false){
 if(reset){tick=0;budget=0;paused=false}
 manual=null;orbit=null;drag=null;alt=0;keys.clear();redraw();sync(true)
 }
 function seek(){tick=Math.min(2399,Math.round(60*Number($('time').value)));show()}
 function switchCamera(){orbit=null;alt=manual?((manual.cam+1)%3)+1:(alt+1)%4;if(manual)manual.cam=alt-1;redraw()}
 function look(deck=false){
 if(deck){orbit={a:-.51,e:.48,r:380,deck:true}}
 else{let d=camera.position.clone().sub(hero.position),r=d.length()
 orbit={a:Math.atan2(d.x,d.z),e:M.clamp(Math.asin(d.y/r),-.43,1.39),r:M.clamp(r,17,47),deck:false}}
 redraw()
 }
 function begin(){
 if(!manual){alt=1;manual={pos:hero.position.clone(),roll:hero.rotation.z,yaw:hero.rotation.y,pitch:hero.rotation.x-.03,cam:0}}
 orbit=null;paused=false;redraw();sync()
 }
 function step(){
 tick++
 if(!manual&&tick>=2400){tick=0;sync(true)}
 if(!manual)return
 const p=manual,x=+keys.has('a')-+keys.has('d'),y=+keys.has('w')-+keys.has('s')
 p.roll=M.damp(p.roll,x*.995,3.5,delta);p.yaw+=p.roll*.0121
 p.pitch=M.damp(p.pitch,y*.52,3.4,delta)
 let velocity=new Vector3(0,0,-1).applyAxisAngle(new Vector3(0,1,0),p.yaw)
 p.pos.addScaledVector(velocity,1.27*Math.cos(p.pitch))
 p.pos.y+=1.18*Math.sin(p.pitch)
 // Hover cushion over the festival grounds.
 let rel=p.pos.clone().sub(ship.position).applyAxisAngle(new Vector3(0,1,0),-ship.rotation.y)
 let edge=Math.hypot(Math.max(0,Math.abs(rel.x)-50),Math.max(0,Math.abs(rel.z)-181))
 let high=Math.hypot(rel.x-21,rel.z-6)
 p.pos.y=M.clamp(p.pos.y,Math.max(11+28*(1-M.smoothstep(edge,0,110)),11+86*(1-M.smoothstep(high,50,204))),780)
 if(p.pos.distanceTo(ship.position)>3780){p.yaw=Math.atan2(p.pos.x-ship.position.x,p.pos.z-ship.position.z);p.roll=.3}
 }
 function draw(){
 let play=manual
 if(!play&&alt){
 pose(getTime(),ship,hero,camera)
 play={pos:hero.position.clone(),roll:hero.rotation.z,yaw:hero.rotation.y,pitch:hero.rotation.x-.03,cam:alt-1}}
 stage.frame(getTime(),play,orbit)
 let t=getTime()%40
 $('clock').textContent='0:'+String(Math.floor(t)).padStart(2,'0')
 $('time').value=t
 if(enabled&&manual){
 let pitch=.948+manual.pitch*.084+Math.abs(manual.roll)*.107
 if(Math.abs(pitch-track.playbackRate)>.004)track.playbackRate=pitch
 let r=hero.position.distanceTo(camera.position)
 track.volume=M.clamp(.85/Math.sqrt(Math.max(1,r/24)),.047,.85)
 }
 if(enabled&&!manual&&!track.paused&&Math.abs(track.currentTime-t)>.18)track.currentTime=t
 changed=false
 }
 function loop(now){
 let dt=Math.min(.2,(now-stamp)*.001);stamp=now
 if(!paused){budget+=dt;while(budget>=delta){step();budget-=delta;changed=true}}
 if(changed)draw()
 requestAnimationFrame(loop)
 }
 function toggle(){paused=!paused;redraw();sync(true)}
 function sound(){enabled=!enabled;redraw();sync(true)}
 function full(){
 if(document.body.classList.contains('cinema')){document.body.classList.remove('cinema');activate();return}
 if(document.fullscreenElement)document.exitFullscreen()
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>document.body.classList.add('cinema'))
 else document.body.classList.add('cinema')
 }
 $('replay').onclick=()=>show(true);$('time').oninput=seek;$('cam').onclick=switchCamera
 $('pause').onclick=toggle;$('sound').onclick=sound;$('full').onclick=full
 $('help').onclick=()=>{$('tips').hidden=!$('tips').hidden;activate()}
 let actions={' ':toggle,r:()=>show(true),m:sound,f:full,c:switchCamera,g:()=>{if(orbit?.deck){orbit=null;redraw()}else look(true)},escape:()=>{document.body.classList.remove('cinema');$('tips').hidden=true;show()},'?':()=>$('help').click()}
 addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 let k=e.key.toLowerCase()
 if('wasd'.includes(k)&&k.length===1){if(!e.repeat){begin();keys.add(k)}}
 else if(Object.hasOwn(actions,k)){e.preventDefault();if(!e.repeat)actions[k]()}
 })
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 addEventListener('blur',()=>keys.clear())
 addEventListener('pointermove',activate)
 canvas.addEventListener('pointerdown',e=>{
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY};activate()})
 canvas.addEventListener('pointermove',e=>{
 if(!drag)return
 if(!orbit)look()
 orbit.a-=(e.clientX-drag.x)*.006;orbit.e=M.clamp(orbit.e+(e.clientY-drag.y)*.006,orbit.deck?.084:-.47,1.493)
 drag={x:e.clientX,y:e.clientY};changed=true
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 canvas.addEventListener('wheel',e=>{
 e.preventDefault();if(!orbit)look()
 orbit.r=M.clamp(orbit.r*Math.exp(e.deltaY*.0017),orbit.deck?115:12,orbit.deck?820:174)
 changed=true;activate()
 },{passive:false})
 canvas.ondblclick=()=>{orbit=null;redraw()}
 addEventListener('resize',()=>{let d=Math.min(devicePixelRatio,1.5,1920/innerWidth)
 stage.resize(Math.max(64,Math.round(innerWidth*d)),Math.max(64,Math.round(innerHeight*d)));changed=true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)toggle()})
 window.mistral={status:()=>({tick,paused,orbit,alt,manual:!!manual,sound:enabled,audioTime:track.currentTime,playing:!track.paused})}
 activate();draw();requestAnimationFrame(loop)
}
