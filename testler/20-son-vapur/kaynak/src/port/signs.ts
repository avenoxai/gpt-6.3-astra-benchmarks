import {fish} from './emblem'
import * as T from 'three'
import { type Block,PI,cos,sin } from './blocks'

function enamel(label:string,face:string,width=1024,height=174){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const g=canvas.getContext('2d')!
  const ivory='#ffdea1',lacquer='#173e52',rim='#ca9759',coral='#bc5a3b'
  const isPort=label==='İKİ BALIK'||label==='BULUT İSKELESİ'
  const dark=label==='gece saati'
  const clock=label==='saat'||dark
  if(clock){
    g.fillStyle=dark?'#393029':'#eed6a1';g.fillRect(0,0,width,height)
    g.translate(width/2,height/2)
    g.strokeStyle=dark?'#d2a468':'#543622';g.fillStyle=dark?'#f8cb85':'#432522'
    g.lineWidth=7
    g.beginPath();g.arc(0,0,height*.481,0,2*PI);g.stroke()
    g.font='bold 45px Georgia,serif';g.textAlign='center'
    for(let i=0;i<60;i++){
      const a=i*PI/30
      const n=i%5===0
      const r=height*.438
      g.lineWidth=n?7:3;g.beginPath()
      g.moveTo(sin(a)*r,-cos(a)*r);g.lineTo(sin(a)*(r-(n?25:11)),-cos(a)*(r-(n?25:11)));g.stroke()
      if(n)g.fillText(String(i?i/5:12),sin(a)*height*.321,-cos(a)*height*.321+16)
    }
    g.lineCap='round'
    for(const [a,r,k] of [[-.104,.27,15],[-PI/3,.38,8]]){
      g.lineWidth=k;g.beginPath()
      g.moveTo(0,0);g.lineTo(sin(a)*r*width,-cos(a)*r*height);g.stroke()
    }
    g.fillStyle=coral;g.beginPath();g.arc(0,0,15,0,2*PI);g.fill()
  }else{
    g.fillStyle=face;g.fillRect(0,0,width,height)
    g.strokeStyle=rim;g.lineWidth=4
    g.strokeRect(5,5,width-10,height-10)
    g.lineWidth=1.6;g.strokeRect(12,12,width-24,height-24)
    g.textAlign='center';g.fillStyle=ivory
    g.font='bold '+Math.floor(height*(isPort?.51:.6))+'px Georgia, serif'
    g.fillText(label,width/2,height*.692,width*(isPort?.541:.834))
    if(isPort){
      for(const sign of [-1,1]){
        g.save();g.translate(width*.5-sign*width*.36,height*.5);g.scale(sign,1)
        fish(g,ivory,coral,lacquer)
        g.restore()
      }
      for(let i=1;i<16;i++){
        g.fillStyle='rgba(11,26,42,.34)';g.fillRect(i*width/16,0,1.5,height)
      }
    }else{
      for(const i of [-1,1]){
        g.fillStyle=rim;g.beginPath()
        g.arc(width*.5+width*.452*i,height*.5,6,0,2*PI);g.fill()
      }
    }
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=8
  return new T.MeshStandardMaterial({map:tex,roughness:clock?.52:.61,metalness:clock?.04:.11})
}

export function inscriptions(root:T.Group){
  const designs=new Map<string,T.MeshStandardMaterial>()
  const letters=new T.PlaneGeometry()
  const dial=new T.CircleGeometry(.5,48)
  const objects:T.Mesh[]=[]
  function sign(a:Block,label:string,x:number,y:number,z:number,w:number,h:number,yaw=0,face='#17475c'){
    const isClock=label==='saat'||label==='gece saati'
    if(!designs.has(label)){
      const m=isClock?enamel(label,face,512,512):label.includes('BULUT')||label==='İKİ BALIK'?enamel(label,face,1536,189):enamel(label,face)
      designs.set(label,m)
    }
    const obj=new T.Mesh(isClock?dial:letters,designs.get(label))
    obj.position.copy(a.at(x,y,z))
    obj.rotation.setFromRotationMatrix(a.frame);obj.rotateY(yaw)
    obj.scale.set(w,h,1)
    obj.name=label
    root.add(obj);objects.push(obj)
  }
  function update(x:number,s:number){
    for(const item of objects)item.visible=Math.hypot(item.position.x-x,item.position.z+s)<160
  }
  return {sign,update}
}
export type Sign=ReturnType<typeof inscriptions>['sign']
