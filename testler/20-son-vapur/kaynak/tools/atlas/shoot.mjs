// Six native, HUD-free game views. Run from the repository root with
// node --import tsx tools/atlas/shoot.mjs against the local release preview.
import {chrome} from '../browser.mjs'
import {edit,states,keys,camera,source} from './play.mjs'
import {clip} from '../../src/route.ts'
import {K} from '../../src/sim.ts'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const width=3840,height=2160
const url='http://127.0.0.1:4176/?qa&capture'
const out='qa/atlas/png'
const plan=[
 ['01-ISKELE',160,-16,-116],
 ['02-TRAMVAY',3426,-671,-131],
 ['03-KAPTAN-KOSKU',4732,10,-115,'cabin'],
 ['04-KAYALIKLAR',7278,-47,-29],
 ['05-YAVRU',11584,-4,14,'cabin'],
 ['06-KAVUSMA',14472,-12,44]
].map(([name,...options])=>({...edit(...options),file:out+'/'+name+'.png'}))

// Reconstruct real C and relative mouse input on a copy of the recorded keys.
// The translation, wheel and throttle are always the original simulation's.
function controls(v){
 const copy=keys.slice(0,v.n)
 const count=Math.max(1,Math.ceil(Math.abs(v.dx)/166),Math.ceil(Math.abs(v.dy)/130))
 if(v.mode==='cabin')copy[v.n-135]|=K.cam
 let dx=0,dy=0,wantYaw=0,wantPitch=0,yaw=0,pitch=0
 for(let j=1;j<135;j++){
  if(j<=count){
   const x=Math.round(v.dx*j/count),y=Math.round(v.dy*j/count)
   wantYaw-=clip(x-dx,-185,185)*.0044
   wantPitch=clip(wantPitch+clip(y-dy,-150,150)*.039,-5.15,10.5)
   dx=x;dy=y
  }
  const h=wantYaw-yaw,k=wantPitch-pitch
  yaw+=Math.abs(h)<.00012?h:clip(.235*h,-.068,.068)
  pitch+=Math.abs(k)<.0004?k:clip(.215*k,-.56,.56)
 }
 assert(Math.abs(yaw-v.yaw)<1e-10&&Math.abs(pitch-v.pitch)<1e-10)
 return {copy,yaw,pitch}
}

fs.mkdirSync(out,{recursive:true})
const browser=await chrome()
try{
 const page=await browser.newPage({viewport:{width:864,height:486},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url)
 await page.waitForFunction(()=>window.sv!==undefined)
 await page.evaluate(async([w,h])=>{await document.fonts.ready;window.sv.resize(w,h)},[width,height])
 for(const v of plan){
  const {png,p,n,x,s,cam,backing,gl}=await page.evaluate(({copy,yaw,pitch})=>{
   const api=window.sv
   api.reset()
   api.advance(copy)
   const {p}=api.draw('play',undefined,yaw,pitch)
   const {n,x,s,cam}=api.get()
   const canvas=document.querySelector('#world')
   const context=canvas.getContext('webgl2')
   if(context.isContextLost())throw Error('Lost WebGL context')
   const backing=[canvas.width,canvas.height]
   const gl=[context.drawingBufferWidth,context.drawingBufferHeight]
   const png=canvas.toDataURL('image/png').split(',')[1]
   return {png,p,n,x,s,cam,backing,gl}
  },controls(v))
  assert.equal(n,v.n)
  assert.equal(cam,v.mode==='cabin')
  assert(Math.abs(x-states[v.n].x)<1e-8&&Math.abs(s-states[v.n].s)<1e-8)
  const c=camera(v),expected=[...c.position.toArray(),...c.quaternion.toArray(),c.fov,c.near]
  assert(p.every((a,i)=>Math.abs(a-expected[i])<1e-8))
  assert.deepEqual(backing,[width,height])
  assert.deepEqual(gl,[width,height])
  const bytes=Buffer.from(png,'base64')
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.equal(bytes.readUInt32BE(16),width)
  assert.equal(bytes.readUInt32BE(20),height)
  assert.equal(bytes.readUInt32BE(bytes.length-8),0x49454e44)
  assert.deepEqual(errors,[])
  fs.writeFileSync(v.file,bytes)
  console.log(v.file,cam?'C':'takip',n,bytes.length)
 }
}finally{await browser.close()}
fs.writeFileSync('qa/atlas/six.json',JSON.stringify(plan,null,2)+'\n')
execFileSync('magick',['montage',...plan.map(v=>v.file),'-tile','2x3','-geometry','810x456+2+2','-background','#10131c','-quality','96','qa/atlas/proof.jpg'])

const details=[[265,1040],[2040,290],[2490,600],[452,487],[1460,825],[1210,620]]
const crops=plan.map(({file},i)=>file+'[580x380+'+details[i].join('+')+']')
execFileSync('magick',['montage',...crops,'-tile','3x2','-geometry','580x380+2+2','-background','#11161b','-quality','97','qa/atlas/inspect.jpg'])
