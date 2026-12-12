import {keys,states,edit,camera} from './play.mjs'
import {chrome} from '../browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const views=[
 [6485,-60,14],[6534,-74,-60],[6550,-50,16],[7248,-69,-54],[7284,-89,-14],[7315,-121,-88],
 [11572,14,19,'cabin'],[11581,-9,16,'cabin'],[11590,14,4,'cabin'],
 [14469,3,76],[14477,-31,19],[14485,-24,23],[14517,33,34],[14523,45,46],[14549,42,12]
].map(args=>edit(...args))
const base=0,root='qa/atlas/refine'
fs.mkdirSync(root,{recursive:true})
const b=await chrome()
try{
 const page=await b.newPage({viewport:{width:672,height:378}})
 await page.goto('http://127.0.0.1:4176/?qa&capture')
 await page.waitForFunction(()=>window.sv)
 await page.evaluate(keys=>window.deckKeys=keys,keys)
 const images=[]
 for(const [i,v] of views.entries()){
  const m=await page.evaluate(({n,yaw,pitch,mode})=>{
   const a=window.sv
   if(a.get().n>n)a.reset()
   a.advance(window.deckKeys.slice(a.get().n,n))
   const g=a.get(),{p}=a.draw(mode,undefined,yaw,pitch)
   return {n:g.n,s:g.s,x:g.x,a:g.a,cam:g.cam,p,image:document.querySelector('#world').toDataURL('image/jpeg',.95).split(',')[1]}
  },v)
  assert.equal(m.n,v.n)
  assert(!m.cam&&Math.abs(states[v.n].x-m.x)<1e-8)
  const c=camera(v),p=[...c.position.toArray(),...c.quaternion.toArray(),c.fov,c.near]
  assert(m.p.every((t,j)=>Math.abs(t-p[j])<1e-8))
  const file=root+'/'+String(i+base+1).padStart(2,'0')+'.jpg'
  fs.writeFileSync(file,Buffer.from(m.image,'base64'))
  Object.assign(v,{file,x:m.x,s:m.s})
  images.push(file)
 }
 fs.writeFileSync(root+'/'+(base?'fine':'main')+'.json',JSON.stringify(views,null,2))
 execFileSync('magick',['montage',...images,'-tile','3x','-geometry','507x+2+2','-background','#111822','-quality','95',root+'/'+(base?'fine':'main')+'.jpg'])
}finally{await b.close()}
