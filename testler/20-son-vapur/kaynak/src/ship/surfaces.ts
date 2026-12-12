import {saloon} from './drapery'
import {chalked} from './patina'
import * as T from 'three'

const TAU = Math.PI*2
type Context=CanvasRenderingContext2D
type Artist=(ctx:Context,w:number,h:number,r:()=>number)=>void
function paint(width:number,height:number,artist:Artist,repeat=true){
  // Geometry builds also run in the CLI regression check without a DOM.
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d')!
  let state=78634
  const r=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  artist(ctx,width,height,r)
  const tex=new T.CanvasTexture(canvas)
  tex.anisotropy=4
  tex.colorSpace=T.SRGBColorSpace
  if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
  return tex
}

function grain(c:Context,w:number,h:number,r:()=>number,amount:number){
  const image=c.getImageData(0,0,w,h), b=image.data
  for(let i=0;i<b.length;i+=4){
    const n=(r()-.5)*amount
    b[i]+=n;b[i+1]+=n;b[i+2]+=n
  }
  c.putImageData(image,0,0)
}

function planks(deck:boolean){
  return paint(1024,deck?1024:512,(c,w,h,r)=>{
    const rows=deck?12:1
    c.fillStyle=deck?'#ba875b':'#b57247';c.fillRect(0,0,w,h)
    for(let row=0;row<rows;row++){
      const y=h*row/rows,dy=h/rows
      c.save();c.beginPath();c.rect(0,y,w,dy);c.clip()
      const bias=r()*.34
      c.fillStyle='rgba(59,26,14,'+bias+')';c.fillRect(0,y,w,dy)
      const start=r()*w,end=r()*h
      for(let i=0;i<(deck?122:1800);i++){
        const x=-10+r()*w,ox=r()*w*.95,oy=y+r()*(dy+20)-10
        const thickness=r()**5*4+.27
        c.lineWidth=thickness
        c.globalAlpha=(.018+r()*.28)/(1+thickness*.23)
        c.strokeStyle=r()>.38?'#29100c':'#ffe1a4'
        c.beginPath()
        for(let t=0;t<=32;t++){
          const s=x+ox*t/32
          const contour=oy+Math.sin(s*.018+oy*.01)*2.5+1.7*Math.sin(.002*s+oy*.05)
            +Math.cos(.2*s+oy*.05)*.24+Math.cos(.006*s+.03*oy)*5
          const knot=Math.exp(-((s-start)*(s-start)*.000057+(oy-end)*(oy-end)*.0025))
          c.lineTo(s,contour+knot*(oy-end)*1.8)
        }
        c.stroke()
      }
      c.globalAlpha=1
      if(deck){
        const joint=Math.floor(w*r())
        c.fillStyle='#362016';c.fillRect(0,y,w,3.5);c.fillRect(joint,y,3.4,dy)
        c.fillStyle='#ceaf79';c.fillRect(0,y+3.5,w,1)
        for(const x of [joint-11,joint+14])for(const v of [.24,.76]){
          c.fillStyle='#4b2819';c.beginPath();c.arc(x,y+v*dy,2.8,0,TAU);c.fill()
          c.fillStyle='#a97643';c.beginPath();c.arc(x,y+v*dy,1.8,0,TAU);c.fill()
        }
      }
      c.restore()
    }
    grain(c,w,h,r,19)
  })
}

function deckOcclusion(){
  // Small local shadows under the fittings are independent of the main moving shadow map.
  const tex=paint(960,1536,(c,w,h)=>{
    c.fillStyle='#fff';c.fillRect(0,0,w,h)
    function contact(upper:boolean,x:number,z:number,width:number,length:number,blur:number,weight:number){
      c.save();c.translate((upper?.75:.25)*w,h*.5)
      c.beginPath();c.rect(-w/4,0-h/2,w/2,h);c.clip();c.scale(72,60)
      c.fillStyle='#000'
      for(let i=0;i<10;i++){
        const spread=blur*((i+.5)/10)**2
        c.globalAlpha=weight*.132
        c.beginPath();c.roundRect(x-width*.5-spread,z-length*.5-spread,width+2*spread,length+2*spread,.04+spread)
        c.fill()
      }
      c.restore()
    }
    contact(false,0,.55,4.18,13.58,.86,.89)
    contact(false,0,-9.47,.54,.61,.31,.94)
    contact(false,0,11.611,.46,.32,.34,1)
    contact(true,0,-4.04,3.78,3.49,.81,.86)
    contact(true,0,6.255,1.74,1.12,.42,.83)
    for(const z of [.13,3.97])contact(true,0,z,1.694,1.689,.853,.92)
    for(const s of [-1,1]){
      contact(true,s*1.29,7.42,1.57,.43,.64,.53)
      contact(true,s*1.766,2.2,.71,1.948,.32,.86)
      for(const z of [-1.31,5.687])contact(true,s*1.636,z,.48,.48,.45,.92)
      contact(false,s*1.433,7.62,1.238,.424,.525,.76)
      contact(false,s*1.156,8.85+s*.155,.64,.54,.335,.49)
      for(const z of [-7,6.9,9.6])contact(false,s*(z===9.6?2.16:z===-7?2.45:2.74),z,.344,.896,.308,.82)
    }
  },false)
  if(tex){tex.colorSpace=T.NoColorSpace;tex.channel=1}
  return tex
}
function hullPaint(){
  return paint(1536,512,(c,w,h,r)=>{
    const wash=c.createLinearGradient(0,0,0,h)
    wash.addColorStop(0,'#a8957f');wash.addColorStop(.04,'#e4d8bf')
    wash.addColorStop(.24,'#fff5e2');wash.addColorStop(.68,'#fff3d7')
    wash.addColorStop(1,'#dcbf98')
    c.fillStyle=wash;c.fillRect(0,0,w,h)
    // Irregular rain runnels, flaked paint at strake edges, rivets at lap joints.
    for(let i=0;i<1400;i++){
      const x=r()*w,p=r()**2,y=r()*h*.12,wear=1+r()**4*12
      c.fillStyle='rgba(115,55,32,'+(.008+r()*.029)+')'
      c.fillRect(x,y,wear,p*h*.99)
    }
    for(let i=0;i<4;i++){
      const x=i*w/4+4
      c.fillStyle='#c5af92';c.fillRect(x,0,2,h)
      c.fillStyle='#fffbef';c.fillRect(x+2,0,2,h)
      for(let j=0;j<14;j++){
        const y=12+j*38
        c.fillStyle='rgba(88,64,43,.57)';c.beginPath();c.arc(x+9,y,2.9,0,TAU);c.fill()
        c.fillStyle='#fbe9c5';c.beginPath();c.arc(x+9,y-1.22,2.25,0,TAU);c.fill()
        if(r()<.35){
          const stain=c.createLinearGradient(0,y,0,y+85)
          stain.addColorStop(0,'rgba(132,66,18,.35)');stain.addColorStop(1,'rgba(124,80,42,0)')
          c.fillStyle=stain;c.fillRect(x+6,y,4+r()*4,85)
        }
      }
    }
    for(let i=0;i<1100;i++){
      const x=r()*w,y=r()<.47?r()**4*76:h-r()**4*105
      c.fillStyle='rgba(104,55,21,'+(.09+r()*.46)+')'
      c.fillRect(x,y,2+r()**2*9,.3+r()*1.25)
    }
    for(let i=0;i<72;i++){
      const x=r()*w,y=r()*h
      c.fillStyle='rgba(124,65,36,.2)'
      c.fillRect(x,y,r()**3*47,.6+r())
    }
    grain(c,w,h,r,14)
  })
}

function burnish(){
  return paint(512,256,(c,w,h,r)=>{
    c.fillStyle='#fff6e3';c.fillRect(0,0,w,h)
    for(let i=0;i<4100;i++){
      c.fillStyle='rgba(69,34,16,'+r()*.083+')'
      const d=r()**9*6+.2
      c.fillRect(w*r(),h*r(),d*4+r()*65,d)
    }
    grain(c,w,h,r,23)
  })
}

function cloth(){
  return paint(768,512,(c,w,h,r)=>{
    c.fillStyle='#dc0e2b';c.fillRect(0,0,w,h)
    c.fillStyle='#fff9e7'
    c.beginPath();c.arc(w/3,h/2,h*.25,0,TAU);c.fill()
    c.fillStyle='#dc0e2b'
    c.beginPath();c.arc(w/3+h/16,h/2,h*.2,0,TAU);c.fill()
    c.fillStyle='#fff9e7';c.beginPath()
    for(let i=0;i<10;i++){
      const a=Math.PI+TAU*i/10,d=(i%2?.382:1)*h/8
      c.lineTo(.792*h+d*Math.cos(a),h/2+d*Math.sin(a))
    }
    c.closePath();c.fill()
    c.strokeStyle='#f38d7d';c.lineWidth=1.1;c.setLineDash([4,6])
    c.strokeRect(5,5,w-10,h-10);c.strokeRect(10,9,w-20,h-18)
    c.fillStyle='rgba(80,8,14,.22)';c.fillRect(0,0,17,h)
    grain(c,w,h,r,26)
  },false)
}

function material(name:string,color:number,roughness:number,metalness:number,map:T.Texture|null=null,bump=0){
  const m=new T.MeshStandardMaterial({color,roughness,metalness,map,side:T.DoubleSide})
  m.name=name
  if(map&&bump){m.bumpMap=map;m.bumpScale=bump}
  if(map)m.userData.lit=true
  return m
}
export function surfaces(){
  const wood=planks(false),stripe=burnish()
  const deck=material('Kalafatlı tik',0xffebcb,.595,.04,planks(true),.007)
  deck.aoMap=deckOcclusion();deck.aoMapIntensity=.94
  const oak=material('Köşk maunu',0xde9974,.33,.035,wood,.002)
  const trim=material('Cilalı kestane',0xfff1d6,.37,.06,wood,.002)
  const teak=material('Koyu ceviz',0x8e695b,.4,.04,wood,.001)
  const paint=material('Fildişi mine',0xfff9eb,.43,.16,hullPaint(),.0017)
  paint.emissive.setHex(0xffe4b9);paint.emissiveMap=paint.map;paint.emissiveIntensity=.13
  const brass=material('Sarı döküm',0xffc879,.246,.79,stripe,.00049)
  const bronze=material('Eskitilmiş bronz',0xc99057,.39,.62,stripe,.00065)
  const navy=material('Sac',0x173041,.43,.28,stripe,.0009)
  const iron=material('Karartılmış demir',0x26232a,.43,.57,stripe,.00065)
  const cream=material('Kırık beyaz',0xffedd0,.56,.095)
  const rope=material('Kenevir',0xcaa371,.82,.02)
  const crimson=material('Vişne çürüğü',0xaf2b27,.54,.1,stripe,.0018)
  const red=material('Cankurtaran',0xd72b20,.47,.07)
  const ochre=material('Baca sarısı',0xffb242,.54,.18,stripe,.0016)
  const flag=material('Ay yıldız',0xffffff,.88,.01,cloth(),.001)
  flag.emissive.setHex(0xffe3cc);flag.emissiveMap=flag.map;flag.emissiveIntensity=.13
  const rubber=material('Kauçuk',0x24222a,.77,.035)
  chalked(rubber)
  const pane=material('İndigo cam',0x182c3b,.13,.28)
  pane.envMapIntensity=2.7
  const lit=[.88,1.76,.46].map((value,i)=>{
    const m=material('Perde '+i,0xa68c71,.16,.13,saloon(i))
    m.emissive.setHex(0xffc98d);m.emissiveMap=m.map;m.emissiveIntensity=value
    return m
  })
  const lamp=material('Ampul',0xffedbb,.25,.04)
  lamp.emissive.setHex(0xffbd69);lamp.emissiveIntensity=2.3
  return {deck,oak,trim,teak,paint,brass,bronze,navy,iron,cream,rope,crimson,red,ochre,flag,rubber,pane,lit,lamp}
}
export type Surfaces=ReturnType<typeof surfaces>
export {paint as artwork, grain}
