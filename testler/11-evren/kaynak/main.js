import * as T from 'three';
import {V,cl,ss,rad,power,timeOf,path,sun,moon,earthR,BODIES,LY,AU,H,PC,MW,start,log} from './core';
import {worlds,fx} from './light';
import {space} from './space';
import {human} from './human';
const $=k=>document.getElementById(k),film=location.hash==='#film',canvas=$('sky');
if(film)document.body.classList.add('film');
let renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:film}),camera=new T.PerspectiveCamera(44,16/9,.000001,1e9);
renderer.autoClear=false;renderer.setClearColor(0x000000,1);
let size=new T.Vector2(),ft=1/(2*Math.tan(22*rad)),T0=0,play=false,dir=1,mark=true,focus=-1,yaw=0,pitch=0,dirty=true,sound=false,ctx,bus;
function resize(){let ratio=film?1:Math.min(devicePixelRatio,1.7,Math.sqrt(2850000/(innerWidth*innerHeight)));size.set(Math.round(innerWidth*ratio),Math.round(innerHeight*ratio));renderer.setSize(size.x,size.y,false);canvas.style.width='100vw';canvas.style.height='100dvh';camera.aspect=size.x/size.y;camera.updateProjectionMatrix();dirty=true}
resize();addEventListener('resize',resize);
const nf=(n,d=2)=>n.toLocaleString('tr-TR',{maximumFractionDigits:d});
function real(d){return d<1000?nf(d,3)+' m':d<LY*.01?nf(d/1e3)+' km':nf(d/LY/(d>=LY*1e9?1e9:d>=LY*1e6?1e6:1),3)+(d>=LY*1e9?' milyar':d>=LY*1e6?' milyon':'')+' ışık yılı'}
const parts=[
[0,'İnsan','Tasarım','Vizörden ufka. Aynı an, değişen tek şey bakışımız.',start,'Kask merkezine'],
[3.24,'Yörünge','Tasarım','İstasyonun iki ucu arası yaklaşık 52 metre.',start,'Astronota'],
[5.89,'Dünya','Ölçüm','Bir uçtan ötekine 12.742 km. Atmosfer, kenarda ince bir çizgi.',V(),'Dünya merkezine'],
[9.8,'Dünya ile Ay','Ölçüm','Bu anda iki merkez arasında 28,24 Dünya çapı var.',V(),'Dünya merkezine'],
[11.27,'Ay','Ölçüm','Dünya’dan 359.779 km uzakta. Güneş tutulması anında donmuş bir sahne.',moon,'Ay merkezine'],
[13.16,'Gezegenler arası boşluk','Ölçüm','Güneş ışığının Dünya’ya ulaşması bu konumda yaklaşık 500 saniye sürer.',V(),'Dünya merkezine'],
[15.16,'Güneş','Ölçüm','Güneş’in çapına yan yana 109 Dünya sığar.',sun,'Güneş merkezine'],
[17.6,'Güneş Sistemi','Konumlar ölçülü · Kuşaklar temsili','İnce çizgiler yörüngeleri, parlak noktalar çözülemeyen cisimleri gösterir.',sun,'Güneş’e'],
[20.92,'Yıldızlar arası boşluk','HYG 4.1 · Katalog','En yakın yıldız yaklaşık 4,25 ışık yılı ötede. Geride kalan da bir yıldız.',sun,'Güneş’e'],
[24.04,'Yerel yıldızlar','Katalog + örnekleme','Yakındaki yıldızlar yer değiştirirken uzak ışıklar bir bantta toplanır.',sun,'Güneş’e'],
[26.1,'Samanyolu','Yaklaşık geometri','Güneş, gökada merkezinden yaklaşık 26 bin ışık yılı uzakta.',MW,'Gökada merkezine'],
[29.8,'Yerel Grup','Yaklaşık konumlar','Andromeda ile aramızda yaklaşık 2,5 milyon ışık yılı var.',MW,'Samanyolu’na'],
[31.56,'Kozmik ağ','İstatistiksel model','Gökadalar ipliklerde toplanır. Kesişimlerinde kümeler, aralarında boşluklar var.',V(),'Gözlemciye'],
[36.88,'Gözlemlenebilir evren','Yaklaşık kozmoloji · Hayalî dış bakış','Işığın bize ulaşabildiği bölgenin bugünkü çapı yaklaşık 92 milyar ışık yılı.',V(),'Gözlemciye']];
let stations=[['Kask',0],['Astronot',2.73],['İstasyon',4.65],['Dünya',8.86],['Dünya – Ay',10.62],['Ay geçişi',12.36],['Güneş geçişi',16.44],['Gezegenler',19.4],['Yıldızlar',23.45],['Samanyolu',28.95],['Yerel Grup',30.65],['Kozmik ağ',34.56],['Gözlem ufku',40]];
$('jump').innerHTML='<option value="">Konuma git</option><optgroup label="Yolculuk">'+stations.map(([n,t])=>'<option value="t'+t+'">'+n+'</option>').join('')+'</optgroup><optgroup label="Gövdeye odaklan">'+BODIES.map((o,i)=>'<option value="f'+i+'">'+o.name+' • yakın plan</option>').join('')+'</optgroup>';
let lengths=[['Astronot',1.85],['İstasyon',52],['Ay çapı',3474800],['Dünya çapı',2*earthR],['Dünya – Ay',moon.length()],['Güneş çapı',1391400000],['Dünya – Güneş',sun.length()],['1 astronomik birim',AU],['1 ışık yılı',LY],['Samanyolu çapı',1e5*LY],['Andromeda uzaklığı',2.5e6*LY],['Gözlem hacmi çapı',2*H]];
function compare(){let [n,d]=lengths[$('lhs').value],[k,b]=lengths[$('rhs').value],s=d/299792458,r=d/b;$('ratio').textContent=(r>1e8||r<.001?r.toExponential(4):nf(r,5))+' ×';$('math').textContent=n+' ('+real(d)+') ÷ '+k+' ('+real(b)+')';$('light').textContent=d>=LY*1e8?'Bu, bugünkü eş hareketli uzaklıktır. Evrenin yaşına karşılık gelmez.':'Işık bu uzunluğu boşlukta '+(s<.001?nf(s*1e9)+' nanosaniyede':s<60?nf(s,4)+' saniyede':s<86400?nf(s/60)+' dakikada':s<31557600?nf(s/86400)+' günde':nf(s/31557600)+' yılda')+' alır.'}
for(let k of ['lhs','rhs']){$(k).innerHTML=lengths.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('');$(k).onchange=compare}
$('lhs').value='4';$('rhs').value='3';compare();
let minP=()=>focus<0?power(0):log(BODIES[focus].r*1.025);
function labels(a){
 let [,name,kind,txt,ref,n]=parts.filter(x=>x[0]<=T0).pop();if(focus>=0){let o=BODIES[focus];name=o.name;ref=o.p;n='Merkeze';txt='Yarıçap '+real(o.r)+' · Yüzeyden '+real(Math.max(0,o.p.distanceTo(a.cam)-o.r));kind='Gövde odağı · Ölçüm'}
 let di=a.cam.distanceTo(ref);$('what').textContent=n;$('name').textContent=name;$('class').textContent=kind;$('fact').textContent=txt;$('read').textContent=real(di);
 $('extra').textContent='Görüş yüksekliği  '+real(di/ft);$('clock').textContent=T0.toFixed(1).replace('.',',')+' / 40 sn';
 $('bar').value=Math.round(1e6*(a.p-minP())/(power(40)-minP()));$('play').textContent=play?'Ⅱ Duraklat':'▶ Oynat';$('rev').textContent=dir===1?'← İçeri':'Dışarı →';
}
function ruler(){let lo=minP();$('ruler').innerHTML=Array.from({length:6},(_,i)=>'<span>'+real(10**(lo+(power(40)-lo)*i/5))+'</span>').join('')}
ruler();
let approach=null,axis=null,lastA=null;
function pause(){play=false;approach=null;dirty=true}
function toggle(){approach=null;if(focus>=0){let p=power(T0);axis=null;focus=-1;T0=timeOf(p);yaw=pitch=0;ruler()}if(!play&&dir>0&&T0>=39.9999)T0=0;if(!play&&dir<0&&T0<=.00001)T0=40;play=!play;dirty=true}
$('play').onclick=toggle;$('rev').onclick=()=>{dir*=-1;if(!play)toggle();dirty=true};$('reset').onclick=()=>{T0=yaw=pitch=0;axis=null;focus=-1;dir=1;pause();ruler()};
$('mode').onclick=()=>{mark=!mark;$('mode').textContent=mark?'Işık izleri açık':'İzler kapalı';dirty=true};
$('jump').onchange=e=>{let v=e.target.value;if(!v)return;pause();axis=null;yaw=pitch=0;focus=v[0]=='f'?+v.slice(1):-1;T0=focus<0?+v.slice(1):timeOf(log(BODIES[focus].r*(focus===7?4.89:3.48)));ruler();e.target.value=''};
$('bar').oninput=e=>{pause();T0=timeOf(minP()+(power(40)-minP())*e.target.value/1e6)};
$('compare').onclick=()=>{pause();$('measure').showModal()};$('info').onclick=()=>{pause();$('notes').showModal()};
canvas.onwheel=e=>{pause();e.preventDefault();T0=timeOf(Math.max(minP(),power(T0)+Math.min(200,Math.max(-200,e.deltaY))*.00165))};
let grab=null;
function pick(e){
 if(!lastA)return null;
 let best=23,selected=null;
 for(let i=0;i<BODIES.length;i++){
  let body=BODIES[i],u=body.p.clone().sub(lastA.cam),len=u.length(),q=u.project(camera),radius=ft*innerHeight*body.r/len;
  if(len>1.3e14||radius>innerHeight*.38)continue;
  let rel=body.p.clone().sub(lastA.cam);if(rel.dot(lastA.b)>=0)continue;
  let delta=Math.hypot((q.x+1)*innerWidth*.5-e.clientX,(1-q.y)*innerHeight*.5-e.clientY)-radius;
  if(delta<best){best=delta;selected=i}
 }return selected
}
canvas.ondblclick=e=>{
 let i=pick(e);if(i===null)return;
 pause();let body=BODIES[i],back=lastA.cam.clone().sub(body.p);axis=back.clone().normalize();focus=i;yaw=pitch=0;ruler();
 let p=log(back.length());T0=timeOf(p);let goal=log(body.r*(i===7?4.89:3.48));approach={stamp:performance.now(),p,goal,len:Math.max(1400,(p-goal)*950)}
};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY];pause()};canvas.onpointermove=e=>{if(!grab)return;yaw-=(e.clientX-grab[0])*.004;pitch=Math.max(-1.35,Math.min(1.35,pitch-(e.clientY-grab[1])*.004));grab=[e.clientX,e.clientY];dirty=true};canvas.onpointerup=canvas.onpointercancel=()=>grab=null;
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if(e.code==='Space'){toggle();e.preventDefault()}if(e.code==='KeyH')document.querySelectorAll('header,footer').forEach(x=>x.classList.toggle('hide'));if(e.key==='Home')$('reset').click()});
let clips=null,voice=null,beat=null;
function syncAudio(){
 if(!ctx||!clips)return;
 let active=sound&&play,time=dir==1?T0:40-T0;
 if(voice&&(!active||beat.dir!=dir||Math.abs(time-(ctx.currentTime-beat.epoch))>.18)){
  let now=ctx.currentTime;voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(0,now,.012);voice.src.stop(now+.06);voice=null
 }
 if(active&&!voice){
  let src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=clips[dir==1?0:1];src.connect(gain).connect(ctx.destination);gain.gain.value=0;gain.gain.setTargetAtTime(.88,ctx.currentTime,.03);src.start(0,Math.min(time,src.buffer.duration-.01));voice={src,gain};beat={dir,epoch:ctx.currentTime-time}
 }
}
$('audio').onclick=async()=>{
 sound=!sound;$('audio').textContent=sound?'Ses açık':'Ses kapalı';
 if(!ctx){
  ctx=new AudioContext();await ctx.resume();
  if(SCORE){
   let buffer=await ctx.decodeAudioData(Uint8Array.from(atob(SCORE),c=>c.charCodeAt(0)).buffer);
   let backwards=ctx.createBuffer(buffer.numberOfChannels,buffer.length,buffer.sampleRate);
   for(let i=0;i<buffer.numberOfChannels;i++)backwards.getChannelData(i).set(buffer.getChannelData(i).slice().reverse());
   clips=[buffer,backwards];
  }else{
   bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
   [55,82.4,110.08,164.7,220.17,329.63,440.15,660.23].forEach((f,i)=>{let o=ctx.createOscillator(),g=ctx.createGain(),pan=ctx.createStereoPanner();o.frequency.value=f;g.gain.value=.128/(i+1);pan.pan.value=.84*Math.sin(i*7);o.connect(g).connect(pan).connect(bus);o.start()})
  }
 }
 ctx.resume();dirty=true
};
async function run(){
 const loader=new T.TextureLoader(),maps={};
 await Promise.all(Object.entries(MAPS).map(async([key,url])=>{let tex=await loader.loadAsync(url);tex.wrapS=T.RepeatWrapping;tex.anisotropy=4;maps[key]=tex}));
 const sky=space(renderer,camera),world=worlds(renderer,camera,maps),person=human(renderer,camera,maps),post=fx(renderer,camera);
 function draw(t){let a=path(t,focus,yaw,pitch,axis);lastA=a;camera.quaternion.setFromRotationMatrix(a.rot);camera.updateMatrixWorld();
 post.start(size);sky(a,size,ft,mark);world(a,size,ft,mark);person(a);post.end(t);if(!film)labels(a);
 if(!film)syncAudio();if(bus)bus.gain.setTargetAtTime((sound&&play)?.34+.31*ss(18,32,t)+.17*Math.cos(t*1.53):0,ctx.currentTime,.12);
 dirty=false;return a.cam.toArray()}
 window.shot=draw;window.stat=()=>({T0,focus,play,dir,mark,renderer:renderer.info.render.calls});$('wait').remove();let stamp=performance.now();function step(now){if(approach){let {p,goal,stamp,len}=approach;let u=ss(0,len,now-stamp);T0=timeOf(p+(goal-p)*u);dirty=true;if(u>=1)approach=null}if(play){T0=Math.min(40,Math.max(0,T0+dir*Math.min(.15,(now-stamp)*.001)));if(T0==40||T0==0)play=false;dirty=true}stamp=now;if(dirty)draw(T0);requestAnimationFrame(step)}
 if(!film)requestAnimationFrame(step);window.ready=true;
}
run().catch(e=>{$('wait').textContent='Görüntü açılamadı · '+e.message;console.error(e)});
