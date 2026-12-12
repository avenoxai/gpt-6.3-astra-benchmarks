import {time,dockReady,cool,ticksSince,angle,type State} from './sim'
import {clip,course,smooth} from './route'

export type Watch={replay?:boolean,suggested?:number,hidden?:boolean,arrows?:boolean}
const {abs,sin,cos,PI}=Math
const amber='#ffd193',paper='#fff0d3',blue='#8de9e5',red='#ffab80'
const clock=(seconds:number)=>[Math.floor(seconds/60),Math.floor(seconds)%60].map(v=>String(v).padStart(2,'0')).join(':')
const trim=(v:number)=>String(v.toFixed(1)).replace('.',',')
export function guidance(g:State,watch:Watch={}){
 const t=time(g),s=g.s,k=watch.arrows?['↑','←','→','↓']:['W','A','D','S']
 const [up,left,right,down]=k
 if(g.done||g.n<0)return ''
 if(g.mother>=0)return t-g.mother<5&&g.v>3?'['+down+'] Motoru kıs':''
 if(t-g.safe<1.5)return 'Dümen sende'
 if(g.resetThrottle)return '['+up+'] Gazı bırak'
 if(t-g.recoil<2.15)return 'Halat gerildi   ·   Yavaşça tekrar yaklaş'
 if(t-g.rub<.4&&t-g.bump>.55&&abs(g.v)<.78)return '['+down+'] Geri çık    [R] Güvenli nokta'
 if(t-g.bump<1.55)return g.v<.8?'[R] Güvenli noktaya dön':'['+down+'] Yavaşla    [R] Güvenli nokta'
 if(t-g.waiting<1.41&&cool(g)>0)return 'Düdük doluyor'
 if(g.arrival>=0){
  if(g.child<0){
   if(g.call>=0||t-g.arrival<1.36)return ''
   return cool(g)?'Düdük doluyor':'[Space] Düdük çal'
  }
  if(ticksSince(g,g.child)<211)return ''
  if(t-g.child<8.5||g.v<.38&&s<2010)return '['+up+'] Açık göğe çık'
 }
 const wrong=abs(angle(g.a-course(s,g.route===2)))>1.68
 if(wrong||g.v< -1.8&&s<1600)return 'Ters yöndesin    [R] Güvenli nokta'
 if(g.arrival<0&&s>1675.39)return 'İskeleyi geçtin    [R] Yeniden yaklaş'
 if(g.arrival<0&&s>1575){
  if(s>1590&&g.x>(s>1620?.84:5))return '['+left+'] İskeleyi sağına al'
  if(s>1628&&g.x<= -5.8)return '['+right+'] İskelenin yanına gel'
  if(g.v>2.57)return s<1610?'İskeleye yaklaşırken gazı kes':'['+down+'] Yavaşla   ·   5 kn altına in'
  if(s>1641&&abs(g.a)>.26)return '['+(g.a<0?right:left)+'] İskeleye paralel dön'
  if(g.v<.41)return '['+up+'] Hafif gaz ver'
  return 'İskeleye paralel yaklaş'
 }
 if(s>=1040&&s<1545){
  if(s<1170&&t-g.horn>=1.55&&t-g.horn<5.28)return 'Tiz çan geçidi, pes çan iskeleyi gösterir'
  if(t-g.horn<4.36)return ''
  if(s<1158||t-g.horn>8.6)return cool(g)?'':'[Space] Sisi arala'
 }
 if(s>=246&&s<377){
  if(watch.suggested===2)return '['+right+'] Dış hat   ·   Turkuaz fenerler'
  if(watch.suggested===1)return '['+left+'] Kemerli hat   ·   Altın fenerler'
  return '['+left+'] Kemerli hat       |       Dış hat ['+right+']'
 }
 if(s>=377&&s<418)return g.route===1?'Kemerli hat   ·   Akıntıyı yakala':'Dış hat   ·   Turkuaz fenerleri izle'
 if(s<12&&t<12)return '['+up+'] İleri     ['+left+']['+right+'] Dümen'
 if(!g.horns&&s<103)return '[Space] Düdük çal'
 if(s<72)return '['+down+'] Fren ve geri vites'
 if(s<125)return g.cam?'[C] Takibe dön    [Esc] Duraklat':'[C] Köşke geç    [Esc] Duraklat'
 if(s<181&&s>=125)return 'Bakmak için fareyi sürükle'
 if(s>185&&s<223&&!g.rescues)return '[R] Güvenli noktaya dön'
 if(g.v<.12&&s<1520&&t>11)return '['+up+'] İleri'
 return ''
}

export function dial(surface:HTMLCanvasElement,type='voyage'){
 const c=surface.getContext('2d')!
 const italic='Georgia, serif',plain='"Avenir Next", system-ui, sans-serif'
 function text(s:string,x:number,y:number,px:number,fill=paper,weight='500',face=plain,align:CanvasTextAlign='center'){
  c.font=weight+' '+px+'px '+face;c.textAlign=align;c.fillStyle=fill;c.textBaseline='middle';c.fillText(s,x,y)
 }
 function shape(x:number,y:number,w:number,h:number,r:number,fill:string){
  c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function stroke(x:number,y:number,u:number,v:number,w:number,fill:string){
  c.strokeStyle=fill;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function arc(x:number,y:number,r:number,a:number,b:number,w:number,fill:string){
  c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=fill;c.stroke()
 }
 function horn(u:number,fuel:number,fail:number){
  c.save();c.translate(u,0)
  c.fillStyle='#081927c9';c.beginPath();c.arc(0,0,21.4,0,2*PI);c.fill()
  const fill=fail>.05?red:fuel<1?'#d8cebd':amber
  arc(0,0,20,-PI*.5,PI*1.5,1.1,'#ebcca362')
  arc(0,0,20,-PI*.5,PI*(2*fuel-.5),2.4,fill)
  if(fuel>=1){
   c.save();c.scale(.86,.86);c.translate(-2.8,0)
   c.beginPath();c.moveTo(-8,-3);c.lineTo(-1,-3);c.bezierCurveTo(2,-3,4,-4,8,-9)
   c.lineTo(8,8);c.bezierCurveTo(4,3,2,2,-1,2);c.lineTo(-8,2);c.closePath();c.fillStyle=fill;c.fill()
   stroke(-5,2,-4,7,2.6,fill)
   arc(7,0,6,-.71,.71,1.8,fill);arc(7,0,10,-.81,.81,1.3,fill)
   c.restore()
  }else text(String(Math.ceil((1-fuel)*60-.0001)/10).replace('.',','),0,.9,15,fill,'600')
  c.restore()
 }
 function instrument(g:State,watch:Watch){
  const reverse=g.v<-.1,v=abs(g.v)*1.943844
  const hot=g.arrival<0&&g.s>1590
  const paint=reverse?red:g.boost>.4?blue:amber
  const fuel=1-cool(g)/360,warning=1-smooth(.18,.93,time(g)-g.waiting)
  const thin=type==='slim'
  c.save()
  if(thin){
   shape(-22,-24,226,48,5,'#081727dc')
   text((reverse?'−':'')+trim(v),12,1,22,paint,'500')
   text('kn',51,2,14)
   text(clock(time(g)),105,1,18)
   c.translate(173,0);c.scale(.79,.79);horn(0,fuel,warning)
  }else{
   const radius=43.5
   const panel=c.createLinearGradient(-50,0,194,0)
   panel.addColorStop(0,'#051325ed');panel.addColorStop(.6,'#08182ed9');panel.addColorStop(1,'#08182e00')
   c.fillStyle=panel;c.beginPath();c.roundRect(0,-33,206,66,5);c.fill()
   c.fillStyle='#0c1d2df5';c.beginPath();c.arc(0,0,radius+1,0,2*PI);c.fill()
   arc(0,0,radius,0,2*PI,1.2,'#cfaa76b8')
   arc(0,0,39,PI*.77,PI*2.23,1,'#b69460ad')
   const a0=PI*.77,scale=1.46*PI/30
   for(let j=0;j<=30;j++){
    const a=a0+j*scale,r=j%5?35:31
    stroke(r*cos(a),r*sin(a),38*cos(a),38*sin(a),j%5?1:1.45,j<v?paint:'#dfd8c382')
   }
   const a=a0+scale*clip(v,0,30)
   arc(0,0,39,a0,a,2.55,paint)
   if(hot)arc(0,0,42,a0,a0+scale*5,2.3,blue)
   text((reverse?'−':'')+trim(v),0,-1,22.6,hot&&v>=5?red:paper,'600')
   text('kn',0,18,13,paint,'italic',italic)
   text(clock(time(g)),88.5,-9.4,18.4,paper,'500')
   text(watch.replay?'KAYIT':g.boost>.4?'AKINTI':reverse?'GERİ':'SEFA  74',88.5,11.7,10.4,paint,'600')
   horn(153,fuel,warning)
  }
  c.restore()
 }
 function hint(s:string,x:number,y:number,max:number,split:boolean){
  const parts=s.split(/(\[[^\]]+\])/).filter(Boolean)
  const sizes=parts.map(piece=>{
   const key=piece.startsWith('[')
   c.font=key?'600 15px '+plain:'500 19px '+plain
   const n=c.measureText(key?piece.slice(1,-1):piece).width
   return key?Math.max(30,n+18)+5:n
  })
  const width=sizes.reduce((a,b)=>a+b,0)+40
  const scale=Math.min(1,max/width)
  c.save();c.translate(x,y);c.scale(scale,scale)
  c.shadowColor='#070f206e';c.shadowBlur=11
  shape(-width*.5,-26,width,52,7,'#081728e8')
  c.shadowBlur=0
  if(split){
   stroke(-width*.5+2,-16,-width*.5+2,16,3,amber)
   stroke(width*.5-2,-16,width*.5-2,16,3,blue)

  }
  let u=20-width*.5
  for(const [i,piece] of parts.entries()){
   const w=sizes[i]
   const paint=split&&u>0?blue:amber
   if(piece.startsWith('[')){
    shape(u+2,-14,w-4,28,5,'#ffdda40c')
    c.strokeStyle=paint;c.lineWidth=1;c.stroke()
    text(piece.slice(1,-1),u+w*.5,.8,15,paint,'600')
   }else if(piece.includes('|')){
    const [a,b]=piece.split('|')
    text(a,u,.4,19,paper,'500',plain,'left')
    const mid=u+c.measureText(a).width+c.measureText('|').width*.5
    stroke(mid,-11,mid,11,1,'#f8e0b673')
    text(b,u+w,.4,19,paper,'500',plain,'right')
   }else text(piece,u,.4,19,paper,'500',plain,'left')
   u+=w
  }
  c.restore()
 }
 function landing(g:State,width:number,y:number){
  // Overhead sight. One unit of lateral distance is 4.1 display units.
  const gap=1670-g.s,offset=g.x+2.47
  const error=clip(offset*4.1,-55,55)
  const paint=dockReady(g)?blue:gap<=16?red:amber
  c.save()
  c.globalAlpha=smooth(1581,1597,g.s)*(1-smooth(1676,1687,g.s))
  c.translate(width-Math.max(121,width*.087),y)
  shape(-115,-39,214,78,9,'#081728dc')
  c.lineCap='round'
  stroke(-32,-25,-32,25,1,'#eedab03c')
  const label=gap>0?Math.ceil(gap)+' m':g.v>=0?'0 m':'GERİ'
  text(label,-74,1,21,paint,'500')
  c.translate(31,0)
  // Pier and fenders on the starboard side.
  stroke(25,-29,25,29,2.1,'#efd3a3c9')
  for(const side of [-1,1]){
   shape(20,side*18-5,6,10,2,'#efd3a3c9')
   for(const face of [-1,1]){
    stroke(side*20.8,face*23,side*20.8,face*27,1.25,blue)
    stroke(side*20.8,face*27,side*14.4,face*27,1.25,blue)
   }
  }
  c.translate(error,0);c.rotate(g.a)
  c.beginPath();c.moveTo(0,-22);c.quadraticCurveTo(8,-16,8,-6)
  c.lineTo(8,14);c.quadraticCurveTo(8,20,0,20)
  c.quadraticCurveTo(-8,20,-8,14);c.lineTo(-8,-6)
  c.quadraticCurveTo(-8,-16,0,-22)
  c.fillStyle=paint;c.fill();stroke(0,-5,0,10,4,'#192333')
  c.restore()
 }
 let stamp='',lastLine='',empty=true
 function draw(g:State,options:Watch={}){
  const w=surface.width,h=surface.height
  const k=clip(Math.min(w/1660,h/928),.76,2.6),W=w/k,H=h/k
  if(options.hidden||g.n<0||g.done){
   if(!empty){c.resetTransform();c.clearRect(0,0,w,h);empty=true;stamp=''}
   return ''
  }
  const line=guidance(g,options)
  const alpha=1-(g.mother<0?0:smooth(-.1,2.37,time(g)-g.mother))
  // A full transparent canvas upload can stall compositing on some GPUs.
  // The instrument strip needs one decimal and can retain its own backing store.
  const sight=type!=='plain'&&g.arrival<0&&g.s>=1581&&g.s<1687&&W>625
  const key=[w,h,line,sight?g.n:'',options.replay,trim(g.v*1.943844),Math.floor(time(g)),Math.ceil(cool(g)/6),g.boost>.4,g.s>1590,g.arrival>0,time(g)-g.waiting<.93,Math.round(alpha*60)].join('/')
  if(stamp===key)return lastLine
  stamp=key;lastLine=line;empty=false
  c.setTransform(k,0,0,k,0,0)
  const bottom=Math.ceil(160+Math.max(65,.084*H))
  c.clearRect(0,H-bottom,W,bottom)
  c.lineCap='round'
  c.save();c.globalAlpha=alpha
  const y=H-Math.max(65,.084*H)
  c.translate(Math.max(67,.055*W),y)
  instrument(g,options);c.restore()
  if(sight)landing(g,W,y)
  if(line)hint(line,W*.5,y-(W<1020?84:0),W<1020?W-24:W-545,g.s>=246&&g.s<377&&!options.suggested&&line.includes('Dış hat'))
  return line
 }
 return draw
}
