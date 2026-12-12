import {keys,states,edit,camera} from './play.mjs'
import {chrome} from '../browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const views=[
 [6502,-109,-68],[6519,-111,-8],[6544,-116,-18],[6560,-108,-15],[6573,-30,-30],[6604,-48,-42],
 [7261,-51,-7],[7278,-47,-29],[7292,-37,-32],
 [11583,1,10,'cabin'],[11585,0,7,'cabin'],[11588,2,2,'cabin']
].map(args=>edit(...args))
const base=0,root='qa/atlas/last'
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
