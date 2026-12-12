import {chrome} from './browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dest=process.argv[2]||'qa/r4/scales'
fs.mkdirSync(dest,{recursive:true})
const b=await chrome()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[],rows=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 async function check(name,level){
  if(level)await p.locator('#level').click()
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const row=await p.evaluate(()=>{
   const e=id=>document.getElementById(id)
   const boxes=Array.from(document.querySelectorAll('#settings,#settings button,.doors button:not([hidden])')).map(e=>e.getBoundingClientRect().toJSON())
   return {width:innerWidth,height:innerHeight,render:[e('world').width,e('world').height],hud:[e('instruments').width,e('instruments').height],mode:e('level').textContent,boxes}
  })
  assert.deepEqual(row.hud,[row.width,row.height])
  assert.equal(row.render[0],row.mode==='Dengeli'?Math.round(Math.min(row.width,Math.sqrt(1440000*row.width/row.height))):row.width)
  assert(row.boxes.every(r=>r.x>=0&&r.y>=0&&r.right<=row.width+.01&&r.bottom<=row.height+.01))
  console.log(name,row.width,row.height,row.mode,row.render)
  rows.push({name,...row})
  await p.screenshot({path:dest+'/'+name+'.jpg',quality:95})
 }
 await p.goto((process.env.URL||'http://127.0.0.1:4176/'))
 await p.locator('#start').waitFor()
 await check('home',false);await check('lite',true)
 await p.reload()
 await p.locator('#start').waitFor()
 assert.equal(await p.locator('#level').textContent(),'Dengeli')
 await p.locator('#fast').click()
 await p.locator('#hud').waitFor()
 await p.keyboard.down('w')
 await p.waitForFunction(()=>document.getElementById('tip').textContent.includes('Space'))
 await p.keyboard.press('Escape')
 await check('sea',false);await check('full',true)
 for(const [width,height] of [[2560,1440],[1024,576],[390,844],[360,640]]){
  await p.setViewportSize({width,height});await check('size-'+width,true)
 }
 fs.writeFileSync(dest+'/run.json',JSON.stringify({errors,rows},null,2))
 assert.deepEqual(errors,[])
}finally{await b.close()}
