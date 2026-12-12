function startViewer(){
 const $=id=>document.getElementById(id),ui=document.body,slider=$('time'),snd=$('audio'),buttons=[...$('focus').children]
 const chapters=['Gelgit','Kanadın gölgesi','Bakış','Çağrı','Taşa tutunma','Kalkış','Açıkta','Ufuk']
 let running=false,now=0,epoch=0,last=0,timer,dirty=true
 controls.enabled=false;controls.minDistance=1.7;controls.maxDistance=293;controls.addEventListener('change',()=>dirty=true)
 for(let t of cuts.slice(1,-1)){let e=document.createElement('span');e.className='mark';e.style.left=t*2.5+'%';$('track').append(e)}
 function size(){let w=16*Math.ceil(Math.min(innerWidth,innerHeight*16/9)*devicePixelRatio/16);w=min(1600,w);resize(w,w*9/16);dirty=true}
 addEventListener('resize',size);size()
 function appear(){ui.classList.remove('hidden');clearTimeout(timer);if(running&&!orbit)timer=setTimeout(()=>ui.classList.add('hidden'),2450)}
 for(let evt of ['pointermove','pointerdown','keydown','focusin'])addEventListener(evt,appear)
 function icon(k,d,name){$(k).innerHTML='<svg viewBox="0 0 24 24">'+d+'</svg>';$(k).title=name;$(k).setAttribute('aria-label',name)}
 function icons(){
 icon('play',running?'<path stroke-width="3.5" d="M8 5v14M16 5v14"/>':'<path fill="currentColor" d="M7 4v16l13-8Z"/>',running?'Duraklat':'Oynat')
 icon('sound','<path d="M3 9h4l5-5v16l-5-5H3z"/>'+(snd.muted?'<path d="m16 10 5 5m0-5-5 5"/>':'<path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>'),snd.muted?'Sesi aç':'Sesi kapat')
 }
 function seek(t){now=min(2399/60,max(0,t));epoch=performance.now()*.001-now;snd.currentTime=now;dirty=true}
 function toggle(){
 if(!running&&now>=2399/60)seek(0)
 running=!running
 if(running){seek(now);snd.play().catch(()=>{})}else snd.pause()
 icons();appear()
 }
 function mode(i){
 orbit=i>=0;focusMode=max(0,i);controls.enabled=orbit
 $('film').setAttribute('aria-pressed',!orbit);$('free').setAttribute('aria-pressed',orbit)
 $('help').hidden=!orbit;$('cue').hidden=orbit
 buttons.forEach((b,j)=>{b.hidden=!orbit;b.setAttribute('aria-pressed',i===j)})
 if(orbit){
 let state=pose(now);dragon.updateMatrixWorld(true);prev=focusPoint(state);controls.target.copy(prev)
 cam.position.copy(prev).add([V(67,27,74),V(13.6,1.75,8.7),V(6.4,3.9,8.51)][i]);cam.fov=42;cam.updateProjectionMatrix();controls.update()
 }
 dirty=true;appear()
 }
 buttons.forEach((b,i)=>b.onclick=()=>mode(i))
 $('free').onclick=()=>mode(0);$('film').onclick=()=>mode(-1);$('play').onclick=toggle
 $('sound').onclick=()=>{snd.muted=!snd.muted;icons()}
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 slider.oninput=()=>seek(+slider.value/60)
 renderer.domElement.ondblclick=()=>mode(orbit?-1:0)
 renderer.domElement.onclick=()=>{if(!orbit)toggle()}
 addEventListener('keydown',e=>{
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(e.code==='KeyO')mode(orbit?-1:0)
 if(e.code==='KeyM')$('sound').click()
 if(e.code==='KeyF')$('full').click()
 if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();if(running)toggle();seek(now+(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?1:1/60))}
 })
 function tick(ms){
 requestAnimationFrame(tick)
 if(running){
 now=snd.readyState>=2&&!snd.paused?snd.currentTime:ms*.001-epoch
 if(now>=39.994||snd.ended){now=2399/60;toggle()}
 dirty=true
 }
 if(dirty){
 let frameID=min(2399,Math.round(now*60));frame(frameID/60)
 slider.value=frameID;slider.style.setProperty('--pos',100*frameID/2399+'%')
 $('clock').textContent='00:'+String(floor(frameID/60)).padStart(2,'0')+'.'+String(frameID%60).padStart(2,'0')
 $('cue').textContent=chapters[cuts.findIndex(t=>t>frameID/60)-1];dirty=false
 $('load').hidden=true
 }
 }
 icons();requestAnimationFrame(tick)
}
