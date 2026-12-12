import {keys,states,edit,camera} from './play.mjs'
import {chrome} from '../browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const views=[
 [2068,83,146],[2167,21,160],[2215,99,120],
 [6574,43,-64],[6600,-19,93],[7280,-72,26],[7374,43,-116],[8178,11,77],[8394,-114,-31],
 [11539,0,0,'cabin'],[11586,0,0,'cabin'],[11611,0,0,'cabin'],
 [14462,0,0],[14513,-47,-50],[14561,-91,12],[14589,-117,48],[14625,-41,100],[14683,12,-14]
].map(args=>edit(...args))
const base=0,root='qa/atlas/study'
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
