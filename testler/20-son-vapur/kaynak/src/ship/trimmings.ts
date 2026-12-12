import * as T from 'three'
import {grain,artwork} from './surfaces'
import {type Builder,type P} from './craft'

export function coastPrint(){
 const map=artwork(512,320,(q,w,h,r)=>{
  // A small four-colour linocut in each mahogany picture frame.
  q.fillStyle='#efd4a0';q.fillRect(0,0,w,h)
  q.fillStyle='#293d4a';q.fillRect(13,13,w-26,h-26)
  q.fillStyle='#9a7270';q.fillRect(16,16,w-32,h-32)
  q.beginPath();q.arc(357,115,65,0,Math.PI*2);q.fillStyle='#ffdb8c';q.fill()
  q.beginPath();q.moveTo(16,211)
  for(let i=0;i<61;i++)q.lineTo(16+8*i,151+20*Math.cos(i*.155)-r()*11)
  q.lineTo(496,209);q.closePath();q.fillStyle='#603e3a';q.fill()
  q.fillStyle='#263844'
  for(let i=0;i<130;i++){
   const x=16+i*3.6,y=173-37*Math.sin(i*.05)-19*r()
   q.fillRect(x,y,10+r()*5,230-y)
  }
  for(const [x,y] of [[53,85],[107,61],[198,98],[403,133],[428,129]]){
   q.fillRect(x,y,6,214-y);q.fillRect(x-2,y+12,10,5)
   q.beginPath();q.moveTo(x-1,y);q.lineTo(x+3,y-26);q.lineTo(x+7,y);q.fill()
  }
  for(const [x,y,s] of [[141,127,41],[116,140,32],[180,144,25],[386,178,26]]){
   q.beginPath();q.arc(x,y,s,0,Math.PI*2);q.fill()
   q.fillRect(x-1,y-s-11,2,20)
  }
  q.fillRect(16,205,480,99)
  for(let i=0;i<283;i++){
   const x=21+r()*441,y=204+r()*97
   q.fillStyle=Math.abs(x-344)<27+(.5+r())*(y-204)*.42?'#e8b361':'#45626c'
   q.fillRect(x,y,r()*31,.5+r()*2)
  }
  q.fillStyle='#1c2329'
  q.beginPath();q.moveTo(234,237);q.lineTo(269,197);q.lineTo(266,237);q.fill()
  q.fillRect(268,193,3,55);q.fillRect(225,240,62,8)
  grain(q,w,h,r,29)
 },false)
 const picture=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffc583,emissiveIntensity:.68,side:T.DoubleSide})
 picture.userData.lit=true;picture.name='Haliç baskısı'
 return picture
}
export function lifebelts(b:Builder){
 const {m,pipe,patch}=b
 const map=artwork(768,256,(q,w,h,r)=>{
  q.textAlign='center';q.textBaseline='middle';q.fillStyle='#fff7cc'
  q.font='bold 109px Georgia, serif';q.fillText('S E F A',w*.5,67)
  q.font='bold 94px Georgia, serif';q.fillText('İSTANBUL',w*.5,204)
  q.globalCompositeOperation='destination-out'
  for(let i=0;i<1300;i++)q.fillRect(r()*w,r()*h,.4+r()*8,.2+r()*2)
 },false)
 const ink=new T.MeshStandardMaterial({color:0xffebbc,map,side:T.DoubleSide,alphaTest:.39,roughness:.72,emissive:0xeec07a,emissiveIntensity:.32})
 ink.name='Can simidi kalıbı'
 ink.userData.noShadow=true
 return (side:number,z:number,stern:boolean)=>{
  const x=stern?side*1.453:side*2.883,y=3.381
  function land(dx:number,dy:number,h:number):P{
   return stern?[x+dx,y+dy,z+h]:[x+side*h,y+dy,z-side*dx]
  }
  for(const s of [-1,1]){
   patch(ink,18,4,(u,v)=>{
    const angle=(u-.5)*1.163
    const a=(v-.5)*.735
    const r=.35+s*.086*Math.sin(a)
    const h=.0863*Math.cos(a)
    return [...land(r*Math.sin(angle),s*r*Math.cos(angle),h),u,(s===1?.5:0)+v*.5]
   })
  }
  for(const a of [Math.PI*.25,Math.PI*.75,Math.PI*1.25,Math.PI*1.75]){
   for(const offset of [-.19,.19]){
    const cord:P[]=[]
    for(let i=0;i<12;i++){
     const arc=i/12*Math.PI*2
     const h=.09*Math.sin(arc),r=.35+.09*Math.cos(arc)
     cord.push(land(r*Math.sin(a+offset),r*Math.cos(a+offset),h))
    }
    pipe(m.rope,cord,.0026,13,4,b.fixed,true)
   }
   const cord:P[]=[]
   for(let i=0;i<16;i++){
    const arc=i/16*Math.PI*2
    const h=.031+.026*Math.sin(arc),r=.417+.028*Math.cos(arc)
    cord.push(land(r*Math.sin(a),r*Math.cos(a),h))
   }
   pipe(m.trim,cord,.007,16,6,b.fixed,true)
  }
 }
}
export function speedPlate(b:Builder){
 const {m,box,bead,rod,patch,ring}=b
 const dial=artwork(512,512,(q,w,h,r)=>{
  q.fillStyle='#252b2d';q.fillRect(0,0,w,h)
  q.translate(256,256)
  function arc(radius:number,width:number,color:string,from=0,to=Math.PI*2){
   q.strokeStyle=color;q.lineWidth=width;q.beginPath();q.arc(0,0,radius,from,to);q.stroke()
  }
  arc(246,6,'#dcaa5c');arc(238,2,'#ede7ba')
  arc(213,29,'#397869',-2.51,-1.65)
  arc(213,29,'#a34933',-1.49,-1.21)
  arc(191,2,'#dcaa5c')
  for(let i=0;i<31;i++){
   q.save();q.rotate(-.9+i*.04)
   q.fillStyle='#efe6b7';q.fillRect(-2,-227,4,i%5?14:31);q.restore()
  }
  q.textBaseline='middle';q.textAlign='center';q.fillStyle='#febc63'
  const write=(v:string,y:number,size:number)=>{
   q.font='bold '+size+'px Georgia, serif';q.fillText(v,0,y)
  }
  for(const [a,v] of [[-.72,'İLERİ'],[-.09,'DUR'],[.34,'GERİ']] as const){
   const text=Array.from(v)
   for(let j=0;j<text.length;j++){
    q.save();q.rotate(a+(j-(text.length-1)*.5)*.099)
    write(text[j],-155,21);q.restore()
   }
  }
  write('SEFA',-84,51)
  q.strokeStyle='#d2a66e';q.lineWidth=3;q.beginPath();q.moveTo(-79,119);q.lineTo(79,119);q.stroke()
  write('MAKİNE',88,31);write('Nº  74',148,25)
  q.setTransform(1,0,0,1,0,0);grain(q,w,h,r,29)
 },false)
 const paint=new T.MeshStandardMaterial({map:dial,roughness:.31,metalness:.3,emissive:0xffdb84,emissiveMap:dial,emissiveIntensity:.29,side:T.DoubleSide})
 paint.name='Yol kolu pirinç plakası'
 const x=1.24,y=5.761,z=-5.326
 const cap=.124
 for(const side of [-1,1]){
  const px=x+side*.085
  const plane=new T.CircleGeometry(cap,48)
  b.part(plane,paint,[px,y,z]).rotation.y=side*Math.PI/2
  ring(m.brass,[px+side*.002,y,z],cap,.006,'x',48)
  rod(m.brass,[x+side*.072,y,z],[x+side*.084,y,z],.13,48)
  ring(m.bronze,[px+side*.002,y,z],.105,.00235,'x',48)
  rod(m.bronze,[px,y,z],[px+side*.017,y,z],.026,20)
  rod(m.brass,[px+side*.016,y,z],[px+side*.024,y,z],.012,6)
  for(let j=0;j<6;j++){
   const a=Math.PI*j/3-.21
   bead(m.bronze,[px+side*.0005,y+.113*Math.cos(a),z+.113*Math.sin(a)],[.003,.004,.004],7)
  }
 }
 box(m.teak,[x,5.555,z],[.237,.032,.357],.009)
 for(const s of [-1,1])for(const d of [-1,1]){
  const px=x+s*.103,pz=z+d*.146
  rod(m.brass,[px,5.565,pz],[px,5.579,pz],.008,8)
 }
 for(const [i,s] of [-.634,.634].entries()){
  for(const d of [-1,1]){
   rod(m.brass,[s+.136*d,5.574,-5.15],[s+.136*d,5.583,-5.15],.009,10)
   box(m.iron,[s+.136*d,5.583,-5.15],[.012,.0015,.0012]).rotation.y=i+.36*d
  }
 }
}
