// Generate only the two caption strips. Each full-width transparent middle is
// safe to overlay, or crop the strips out and vstack in the source pixel format.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import {insignia} from '../../src/mark.ts'

const cues = [
 ['iskele', 'İskele', 0, 6],
 ['kosk', 'Kaptan köşkü', 6, 8],
 ['kemer', 'Kemerli hat', 8, 14],
 ['kavusma', 'Kavuşma', 14, 20],
].map(([id,label,start,end]) => ({id,label,start,end}))

function plate({svg,style,cues,index}) {
 const canvas=document.createElement('canvas')
 canvas.width=3840
 canvas.height=1440
 const c=canvas.getContext('2d',{alpha:true,willReadFrequently:true})
 const foil='#edb775', cream='#ffedcd'
 const serif='Georgia, serif'
 const sans='"Avenir Next", system-ui, sans-serif'
 const d=new DOMParser().parseFromString(svg,'image/svg+xml')
 const [right,left,star,...letters]=d.documentElement.children
 const path=element=>new Path2D(element.getAttribute('d'))
 const glyphs=new Path2D()
 for(const el of letters) {
  const [x,y]=el.getAttribute('transform').match(/-?[.0-9]+/g).map(Number)
  glyphs.addPath(path(el),new DOMMatrix().translate(x,y))
 }
 const ornament=new Path2D()
 ornament.addPath(path(star),new DOMMatrix().translate(-424,-20))
 const inlay=new Path2D(ornament)
 for(const [i,side] of [right,left].entries()) {
  const matrix=new DOMMatrix().scale(i===0?1:-1,1)
  for(const p of side.children)inlay.addPath(path(p),matrix)
 }
 const rule=path(right.children[1])
 const stamp=(p,x,y,w,h,color=foil)=>{
  c.save()
  c.translate(x,y)
  c.scale(w,h)
  c.fillStyle=color
  c.fill(p,'evenodd')
  c.restore()
 }
 const type=(text,x,y,font,tracking,color)=>{
  c.textBaseline='alphabetic'
  c.font=font
  c.textAlign='center'
  c.letterSpacing=tracking+'px'
  c.fillStyle=color
  // Keep the cap height constant even with a cedilla below the baseline.
  c.fillText(text,x+tracking*.5,y+c.measureText('H').actualBoundingBoxAscent*.5)
  return c.measureText(text).width
 }
 const navy=c.createLinearGradient(0,0,3840,0)
 for(const [x,color] of [[0,'#07111f'],[.5,'#102237'],[1,'#07111f']])navy.addColorStop(x,color)
 c.fillStyle=navy
 for(const y of [0,1260])c.fillRect(0,y,3840,180)
 if(style==='balik'){
  for(const [i,text]of ['İLK SÜRÜM','SON SÜRÜM'].entries())
   type(text,960+i*1920,97,'bold 78px '+serif,7.2,cream)
  stamp(inlay,1920,90,1.27,1.36)
  const width=type(cues[index].label,1920,1352,'76px '+serif,3.2,cream)
  for(const sign of [-1,1]){
   const x=1920+sign*(width/2+69)
   stamp(ornament,x,1350,.9,.9)
   stamp(rule,x-sign*66,1350,sign*1.08,1.08)
  }
 } else {
  for(const [i,text]of ['İlk sürüm','Son sürüm'].entries())
   type(text,960+i*1920,95,'600 88px '+sans,2,cream)
  stamp(inlay,1920,52,.67,.77)
  stamp(glyphs,1920-424*.53,52-20*.53,.53,.53,cream)
  // Four stops on a route. Text stays still across every chapter change.
  const stops=[600,1480,2360,3240]
  c.fillStyle='#586879'
  c.fillRect(stops[0],1300,stops.at(-1)-stops[0],4)
  for(const [i,x]of stops.entries()){
   const active=i===index
   c.beginPath()
   c.arc(x,1302,28,0,Math.PI*2)
   c.fillStyle=navy
   c.fill()
   if(active)stamp(ornament,x,1302,1.37,1.35,foil)
   else{
    c.beginPath()
    c.arc(x,1302,9,0,Math.PI*2)
    c.fillStyle='#869ba9'
    c.fill()
   }
   type(cues[i].label,x,1372,'600 66px '+sans,1,active?foil:'#a4b6c2')
  }
 }
 const bytes=c.getImageData(0,0,3840,1440).data
 let transparent=0
 for(let i=3;i<bytes.length;i+=4){
  const y=Math.floor(i/(3840*4))
  const image=y>=180 && y<1260
  if(bytes[i] !== (image?0:255))throw new Error('Non-binary alpha or spill at row '+y)
  if(image)transparent++
 }
 return {png:canvas.toDataURL('image/png').split(',')[1],transparent}
}

const root='qa/caption'
const manifest=[]
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']})
try{
 const page=await browser.newPage({offline:true})
 for(const style of ['balik','hat']){
  fs.mkdirSync(root+'/'+style,{recursive:true})
  for(const [index,cue] of cues.entries()){
   const {png,transparent}=await page.evaluate(plate,{svg:insignia(),style,cues,index})
   const bytes=Buffer.from(png,'base64')
   assert.equal(bytes.readUInt32BE(16),3840)
   assert.equal(bytes.readUInt32BE(20),1440)
   assert.equal(transparent,3840*1080)
   const file=root+'/'+style+'/'+cue.id+'.png'
   const sha256=createHash('sha256').update(bytes).digest('hex')
   fs.writeFileSync(file,bytes)
   console.log(file,bytes.length)
   manifest.push({style,...cue,file,transparent,sha256})
  }
 }
}finally{
 await browser.close()
}
fs.writeFileSync(root+'/mattes.json',JSON.stringify(manifest,null,2)+'\n')
