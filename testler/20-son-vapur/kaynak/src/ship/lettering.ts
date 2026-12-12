import * as T from 'three'
import { artwork,grain } from './surfaces'

const TAU=Math.PI*2
export function dials(speed:boolean){
  const paper=artwork(768,768,(c,w,h,r)=>{
    c.translate(w/2,h/2)
    const wash=c.createRadialGradient(0,0,88,0,0,394)
    for(const [stop,color] of (speed?[[0,'#fff5d3'],[.74,'#e8d9b3'],[1,'#9c7243']]:[[0,'#2c4143'],[.75,'#122630'],[1,'#09171a']]) as [number,string][])wash.addColorStop(stop,color)
    c.fillStyle=wash;c.fillRect(-w/2,-h/2,w,h)
    function circle(radius:number,width:number,ink:string,start=0,end=TAU){
      c.beginPath();c.arc(0,0,radius,start,end);c.lineWidth=width;c.strokeStyle=ink;c.stroke()
    }
    function text(phrase:string,x:number,y:number,font:string,ink:string){
      c.font=font;c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.fillText(phrase,x,y)
    }
    const color=speed?'#2e2521':'#fff0cb',rim=speed?'#976532':'#dfb875'
    circle(359,5,rim);circle(347,2,color);circle(144,2,rim);circle(30,3,rim)
    if(speed){
      const start=-2.24,span=4.48
      circle(335,14,'#b64526',start+span*26/32-Math.PI/2,start+span-Math.PI/2)
      circle(271,2,rim,start-Math.PI/2,2.24-Math.PI/2)
      for(let j=0;j<=64;j++){
        const major=j%8===0,mid=j%2===0,a=start+span*j/64
        const ink=j>52?'#962f1d':color
        c.save();c.rotate(a);c.fillStyle=ink
        const stroke=major?9:mid?4:2.5
        c.fillRect(-stroke/2,-339,stroke,major?60:mid?35:18)
        c.restore()
        if(major)text(String(j/2),Math.sin(a)*226,-Math.cos(a)*226,'bold 57px Georgia, serif',ink)
      }
      text('KNOT',0,-89,'bold 38px Georgia, serif',color)
      text('S Ü R A T',0,202,'bold 33px Georgia, serif',color)
      text('S E F A   •   7 4',0,252,'23px Georgia, serif','#81512f')
      circle(286,2,rim,.97,2.17)
      circle(300,4,rim,.98,2.16)
    }else{
      circle(289,2,rim);circle(177,3,rim)
      for(let i=0;i<120;i++){
        c.save();c.rotate(TAU*i/120);c.fillStyle=i%5===0?color:rim
        c.fillRect(i%5===0?-2.7:-1.3,-339,i%5===0?5.4:2.6,i%5===0?44:21)
        c.restore()
      }
      for(let i=0;i<16;i++){
        c.save();c.rotate(TAU*i/16)
        const major=i%4===0,span=i%2===0?24:13
        const radius=major?195:(i%2?103:169)
        for(const sign of [-1,1]){
          c.fillStyle=sign>0?(i===0?'#ff6449':major?color:rim):i===0?'#96271b':'#946636'
          c.beginPath();c.moveTo(0,0);c.lineTo(sign*span,-42);c.lineTo(0,-radius);c.closePath();c.fill()
        }
        if(i%2===0)text(['K','KD','D','GD','G','GB','B','KB'][i/2],0,-236,
          major?'bold 65px Georgia, serif':'bold 36px Georgia, serif',i===0?'#ff8e64':major?color:rim)
        c.restore()
      }
    }
    c.resetTransform();grain(c,w,h,r,9)
  },false)
  const m=new T.MeshStandardMaterial({map:paper,color:0xfff8ed,metalness:.09,roughness:.54,
    emissive:speed?0xffd38f:0xffdfad,emissiveMap:paper,emissiveIntensity:speed?.27:.54})
  m.name=speed?'Sürat kadranı':'Pusula gülü'
  m.userData.noShadow=true
  return m
}

export function identity(stern=false){
  const map=artwork(1280,stern?360:200,(c,w,h,r)=>{
    c.fillStyle=stern?'#152831':'#193345';c.beginPath()
    c.roundRect(5,5,w-10,h-10,stern?61:95);c.fill()
    c.strokeStyle='#edc781';c.lineWidth=11;c.stroke()
    c.beginPath();c.roundRect(23,23,w-46,h-46,stern?48:79);c.lineWidth=3;c.stroke()
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#fff2c5';c.font=stern?'bold 197px Georgia, serif':'bold 120px Georgia, serif'
    c.fillText(stern?'S E F A':'7 4    •    S E F A',w/2,stern?138:109)
    if(stern){
      c.fillStyle='#ffd38c';c.font='bold 68px Georgia, serif'
      c.fillText('İ S T A N B U L',w/2,277)
      for(const s of [-1,1]){
        c.save()
        c.translate(w/2+s*463,148);c.scale(.81*s,.91)
        c.beginPath()
        c.moveTo(-104,12);c.quadraticCurveTo(-40,-50,57,8);c.lineTo(117,-28)
        c.lineTo(107,12);c.lineTo(117,52);c.lineTo(57,18)
        c.quadraticCurveTo(-19,75,-104,12);c.fill()
        c.fillStyle='#153349';c.beginPath();c.arc(-69,8,7,0,TAU);c.fill()
        c.restore()
      }
    }
    c.resetTransform();grain(c,w,h,r,9)
  },false)
  const m=new T.MeshStandardMaterial({map,color:0xebebeb,metalness:.36,roughness:.35,alphaTest:.45,
    emissiveMap:map,emissive:0xffeac1,emissiveIntensity:.23,side:T.DoubleSide})
  m.name=stern?'Sefa kıç levhası':'Sefa borda levhası'
  m.userData.noShadow=true
  return m
}

// Framed working chart on the aft bulkhead. The ink line uses the actual route spline.
export function chart(track:(distance:number,outer?:boolean)=>number){
  const map=artwork(704,960,(c,w,h,r)=>{
    const paper=c.createRadialGradient(300,390,200,366,480,612)
    paper.addColorStop(0,'#fbe9bf');paper.addColorStop(1,'#d7b580')
    c.fillStyle=paper;c.fillRect(0,0,w,h)
    c.strokeStyle='#84684e';c.lineWidth=4;c.strokeRect(21,21,w-42,h-42)
    c.lineWidth=1.3;c.strokeRect(30,30,w-60,h-60)
    c.strokeStyle='rgba(83,72,55,.25)'
    for(let x=70;x<w-40;x+=52){c.beginPath();c.moveTo(x,121);c.lineTo(x,864);c.stroke()}
    for(let y=123;y<875;y+=52){c.beginPath();c.moveTo(38,y);c.lineTo(w-38,y);c.stroke()}
    for(const [base,ink] of [[61,'#65513e'],[54,'#9d7456'],[52,'#8caea4'],[44,'#9dbdb1'],
      [37,'#adcec0'],[28,'#c2d1bf']] as const){
      for(const outer of [false,true]){
        c.beginPath()
        for(let s=outer?281:0;s<=(outer?1101:1670);s+=5){
          const x=256+.979*track(s,outer),y=823-.387*s
          c.lineTo(x,y)
        }
        c.lineJoin='round';c.lineCap='round';c.strokeStyle=ink;c.lineWidth=base;c.stroke()
      }
    }
    c.lineWidth=4
    for(const outer of [false,true]){
      c.beginPath();c.setLineDash(outer?[5,9]:[9,5])
      for(let s=outer?325:0;s<=(outer?1060:1670);s+=5)c.lineTo(256+.979*track(s,outer),823-.387*s)
      c.strokeStyle=outer?'#274755':'#9b3731';c.stroke()
    }
    c.setLineDash([])
    c.fillStyle='#342d23';c.textAlign='center'
    c.font='bold 46px Georgia, serif';c.fillText('BULUT İSKELESİ',w/2,92)
    for(const [s,label] of [[0,'İki Balık'],[1670,'Son iskele']] as const){
      const x=256+.979*track(s),y=823-.387*s
      c.strokeStyle='#66352a';c.fillStyle='#fce7b8';c.lineWidth=5
      c.beginPath();c.arc(x,y,13,0,TAU);c.fill();c.stroke()
      c.fillStyle='#603927';c.font='italic bold 31px Georgia, serif'
      c.fillText(label,x+124,y+9)
    }
    c.font='italic 29px Georgia, serif'
    c.fillText('Dış hat',486,430)
    c.fillText('Kemer',299,559)
    c.textAlign='start';c.fillStyle='#392c21';c.font='bold 28px Georgia, serif'
    c.fillText('SEFA',59,908)
    c.textAlign='end';c.fillText('İSTANBUL',w-59,908)
    c.translate(545,740);c.strokeStyle='#795e48';c.lineWidth=2
    c.beginPath();c.arc(0,0,62,0,TAU);c.stroke()
    for(let i=0;i<8;i++){
      c.rotate(TAU/8)
      c.fillStyle=i===7?'#993b2a':'#544a35'
      c.beginPath();c.moveTo(-7,0);c.lineTo(0,i%2?-72:-43);c.lineTo(7,0);c.fill()
    }
    c.textAlign='center';c.fillText('K',0,-84)
    c.resetTransform();grain(c,w,h,r,27)
  },false)
  const m=new T.MeshStandardMaterial({map,color:0xfff1d6,roughness:.83,
    emissive:0xffdeae,emissiveIntensity:.21,emissiveMap:map,side:T.DoubleSide})
  m.name='Seyir krokisi'
  return m
}
