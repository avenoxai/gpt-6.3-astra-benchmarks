import {keys,states,edit,camera} from './play.mjs'
import {chrome} from '../browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const main=[
 [151,8,-82],
 [192,-40,-72],
 [2732,19,-67,'cabin'],
 [2783,51,-86],
 [2891,9,-97],
 [2978,-13,-87,'cabin'],
 [2984,-33,-121],
 [3250,248,-112],
 [3344,-674,-96],
 [3821,46,-87,'cabin'],
 [3913,-169,-105],
 [4717,216,-113,'cabin'],
 [4788,9,-47,'cabin'],
 [4913,75,-42],
 [5195,-88,-83]
]
const picks=process.argv.length>2?JSON.parse(process.argv[2]):main
const views=picks.map(args=>edit(...args))
const base=process.argv.length>2?15:0
const root='qa/atlas'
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
