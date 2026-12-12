import {chrome,gpu} from './browser.mjs'
import {summarise} from './measure.mjs'
import fs from 'node:fs'
const [root='qa/r4/fps',duration='35',hide='show',w='1920']=process.argv.slice(2)
const b=await chrome()
try{
 const width=+w
 const p=await b.newPage({viewport:{width,height:width*9/16}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 if(process.env.MUTE)await p.addInitScript(()=>{window.AudioContext=undefined})
 await p.goto((process.env.URL||'http://127.0.0.1:4176/')+'?test&'+(process.env.QUERY||''))
 await p.waitForFunction(()=>!!window.inspectVoyage)
 const hardware=await gpu(p)
 if(hide==='omit')await p.addStyleTag({content:'#hud{display:none!important}'})
 await p.locator('#fast').click()
 if(hide!=='show')await p.keyboard.press('h')
 await p.keyboard.down('w')
 await p.keyboard.press('Space')
 await p.waitForFunction(()=>window.inspectVoyage().n>55)
 const start=performance.now()
 const data=await p.evaluate(async duration=>{
  const frames=[],next=()=>new Promise(requestAnimationFrame)
  let t=await next()
  const t0=t,n0=window.inspectVoyage().n
  for(let i=0;t<t0+duration*1000;i++){
   const u=await next()
   const v=window.inspectVoyage()
   frames.push({n:v.n,ms:u-t,s:v.s,dt:v.n-n0,now:performance.now()-u,v:v.v,full:v.screen})
   t=u
  }
  return {frames,n0,last:window.inspectVoyage(),elapsed:t-t0}
 },Number(duration))
 const wall=(performance.now()-start)/1000
 const summary=summarise(data.frames)
 summary.simulationDuration=(data.last.n-data.n0)/60
 console.log(root,wall,summary.simulationDuration,data.frames.length,summary.medianFPS,summary.p95,summary.worst30,summary.spikes)
 fs.writeFileSync(root+'.json',JSON.stringify({hardware,summary,wall,hide,errors,...data}))
}finally{await b.close()}
