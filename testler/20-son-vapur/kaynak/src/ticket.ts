import * as T from 'three'
import {random} from './route'

export type Fare={route:number,seconds:number,contacts:number,quality:number,rescues:number}
export const voyageClock=(s:number)=>String(Math.floor(s/60)).padStart(2,'0')+'′ '+String(Math.floor(s)%60).padStart(2,'0')+'″'
export function printTicket(fare?:Fare){
 const canvas=document.createElement('canvas')
 canvas.width=1600;canvas.height=700
 const q=canvas.getContext('2d')!,rng=random(348),ink='#183c46',red='#963925',aged='#726949'
 q.fillStyle='#f0dca5';q.fillRect(0,0,1600,700)
 const paper=q.createLinearGradient(0,0,1500,700)
 for(const [v,c] of [[0,'#c7955f'],[.056,'#e2c88c'],[.3,'#f7e5b2'],[.82,'#f1ddaa'],[1,'#d6b574']] as const)paper.addColorStop(v,c)
 q.fillStyle=paper;q.fillRect(0,0,1600,700)
 function type(txt:string,x:number,y:number,size:number,color=ink,align:CanvasTextAlign='center',weight='bold',family='Georgia, serif'){
  q.fillStyle=color;q.font=weight+' '+size+'px '+family;q.textAlign=align;q.fillText(txt,x,y)
 }
 function line(x:number,y:number,u:number,v:number,color=ink,w=2){
  q.strokeStyle=color;q.lineWidth=w;q.beginPath();q.moveTo(x,y);q.lineTo(u,v);q.stroke()
 }
 function border(x:number,y:number,w:number,h:number,t:number){
  q.strokeStyle=ink;q.lineWidth=t;q.strokeRect(x,y,w,h)
 }
 function rose(x:number,y:number,r:number,c:string){
  q.save();q.translate(x,y);q.strokeStyle=c;q.lineWidth=1.21;q.globalAlpha=.29
  for(let j=0;j<14;j++){
   q.beginPath()
   for(let i=0;i<=460;i++){
    const a=i/460*2*Math.PI
    const k=r*(.64+j*.019+.11*Math.sin(17*a+j*.27))
    q.lineTo(k*Math.cos(a),k*Math.sin(a))
   }
   q.closePath();q.stroke()
  }
  q.restore()
 }
 for(let i=0;i<24;i++)rose(70+i*63,57,32,ink)
 for(let i=0;i<24;i++)rose(70+i*63,645,32,ink)
 rose(659,319,225,aged);rose(1433,355,116,aged)
 border(23,23,1554,654,4);border(34,34,1532,632,1.75)
 line(1275,34,1275,666);line(1283,34,1283,666)
 q.setLineDash([14,9]);line(1297,34,1297,666,aged,3);q.setLineDash([])
 line(55,179,1250,179);line(55,186,1250,186,ink,4)
 type('İKİ BALIK',67,145,60,ink,'left')
 type('ŞEHİR HATLARI',748,137,32,ink,'center','normal')
 type('Nº  0074',1227,142,45,red,'right','bold','Courier New, monospace')
 type('SON VAPUR',659,323,112)
 type('B U L U T    İ S K E L E S İ',660,378,34,red)
 // A matched pair of fish, repeated from the lintel and the windsocks.
 for(const side of [-1,1]){
  q.save();q.translate(655-side*455,290);q.scale(side,1);q.fillStyle=ink
  q.beginPath();q.moveTo(-51,0);q.bezierCurveTo(-26,-35,39,-38,78,0);q.bezierCurveTo(36,38,-13,35,-51,0)
  q.lineTo(-85,31);q.lineTo(-71,0);q.lineTo(-85,-31);q.fill()
  q.fillStyle='#edcf8c';q.beginPath();q.arc(49,-7,5.6,0,Math.PI*2);q.fill()
  q.strokeStyle='#e4c58a';q.lineWidth=2
  for(let i=-3;i<=3;i++){
   q.beginPath();q.arc(i*8,0,19,Math.PI*.67,Math.PI*1.33);q.stroke()
  }
  q.restore()
 }
 line(54,414,1253,414);line(54,595,1253,595)
 const stamps=['SEFER SÜRESİ','TEMİZ GEÇİŞ','YANAŞMA']
 const values=fare?[voyageClock(fare.seconds),fare.contacts||fare.rescues?(fare.contacts+' temas'):'Kusursuz',fare.quality+' / 100']:['','','']
 for(let i=0;i<3;i++){
  const x=254+397*i
  if(i)line(x-199,414,x-199,595)
  type(stamps[i],x,455,24,aged)
  if(values[i]){
   q.save();q.translate(x,531);q.rotate([-.053,.027,-.021][i])
   q.strokeStyle=red;q.lineWidth=3.6;q.strokeRect(-157,-51,314,93)
   q.globalAlpha=.89;type(values[i],0,18,i===1?42:49,red,'center','bold','Courier New, monospace');q.restore()
  }else for(let j=0;j<14;j++)line(x-146+22*j,546,x-139+22*j,546,aged)
 }
 q.save();q.translate(1440,349);q.rotate(-Math.PI/2)
 type(fare?(fare.route===1?'KEMERLİ HAT':'DIŞ HAT'):'TEK SEFER',0,-51,34)
 type('SEFA  74',0,32,67,red)
 type('İ S T A N B U L',0,94,28);q.restore()
 const grain=q.getImageData(0,0,1600,700)
 const data=grain.data
 for(let i=0;i<data.length;i+=4){
  const g=16*(rng()-.5)+(rng()<.008?-43:0)
  for(let c=0;c<3;c++)data[i+c]+=g
 }
 q.putImageData(grain,0,0)
 q.globalCompositeOperation='destination-out'
 for(let k=0;k<24;k++)for(const x of [0,1600]){
  q.beginPath();q.arc(x,(k+.5)*700/24,8.7,0,2*Math.PI);q.fill()
 }
 for(const y of [0,700]){q.beginPath();q.arc(1297,y,16.1,0,2*Math.PI);q.fill()}
 return canvas
}
export function cabinTicket(root:T.Group){
 const map=new T.CanvasTexture(printTicket())
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const g=new T.PlaneGeometry(.151,.066,40,12)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)
  const curl=Math.pow(Math.max(0,x/.075),3)*.0024
  p.setZ(i,curl+Math.sin(y*72+x*38)*.00032)
 }
 g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({map,roughness:.92,alphaTest:.5,side:T.DoubleSide})
 const ticket=new T.Mesh(g,m)
 ticket.rotation.set(-Math.PI/2,1.17,0,'YXZ')
 ticket.position.set(-.066,.0015,.082);ticket.receiveShadow=true
 root.add(ticket)
}
