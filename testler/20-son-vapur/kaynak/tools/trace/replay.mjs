// Check the heaviest 30 s of the clean inner recording using the real P shortcut.
// Never seek the simulation, adjust time, skip rAF stalls or switch quality mid-frame.
import {chrome} from '../browser.mjs'
import {start,stop} from './index.mjs'
import {analyse} from './stats.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'

const [base,source='qa/r7/live-inner',root='qa/r7/replay']=process.argv.slice(2)
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+\/$/)
const read=(file)=>JSON.parse(fs.readFileSync(file+'.json'))
const tape=read(source+'/keys')
const target=read(source+'/sections').report.play.worst
const glLoad=()=>execFileSync('ioreg',['-r','-c','AGXAccelerator','-l'],{encoding:'utf8',maxBuffer:4e6})
 .match(/"(?:Device|Tiler|Renderer) Utilization %"\s*=\s*\d+/g)
const passes=[]
fs.mkdirSync(root,{recursive:true})
for(const [id,bw,h] of [['Dengeli',1600,900],['Sinematik',1920,1080]]){
 const dt=Date.now(),before=glLoad()
 const errors=[]
 const b=await chrome()
 try{
  const page=await b.newPage({viewport:{width:1920,height:1080}})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',r=>{if(!r.request().url().startsWith(base)){errors.push('external');return r.abort()}return r.continue()})
  await page.addInitScript(t=>localStorage.setItem('son-vapur-replay-v3',JSON.stringify(t)),tape)
  await page.goto(base+'?test')
  await page.locator('#start').waitFor()
  if(bw<1920)await page.locator('#level').click()
  assert.equal(await page.locator('#level').textContent(),id)
  await start(page)
  await page.keyboard.press('p')
  await page.waitForFunction(end=>window.inspectVoyage().n>end,target.ticks[1]+65,{timeout:65000})
  const summary=await stop(page,root+'/'+id)
  const info=await page.evaluate(()=>window.inspectVoyage())
  assert.ok(info.replay&&info.playing&&info.ctx==='running')
  assert.deepEqual(info.screen,[bw,h])
  assert.deepEqual(summary.resolutions,[[bw,h]])
  const frames=read(root+'/'+id+'/trace').frames
  const range=frames.filter(f=>f.n>=target.ticks[0]&&f.n<=target.ticks[1])
  const {summary:r}=analyse(range)
  const count90=frames.filter(f=>f.ms>90&&f.n>=target.ticks[0]&&f.n<=target.ticks[1]).length
  const total=summary.worst30
  assert.deepEqual(errors,[])
  const entry={id,dt,before,after:glLoad(),buffer:summary.resolutions[0],seconds:summary.elapsed,range:[range[0].n,range.at(-1).n],median:r.medianFPS,average:r.averageFPS,p95:r.p95,count90,
    worst30:{from:total.from,to:total.to,average:total.averageFPS,p95:total.p95},errors}
  console.log(entry);passes.push(entry)
  fs.writeFileSync(root+'/result.json',JSON.stringify({target,passes},null,2))
 }finally{await b.close()}
}
// One clean start through the distributed launcher without the test bridge.
const browser=await chrome()
try{
 const p=await browser.newPage({viewport:{width:1920,height:1080}})
 const errors=[],files=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('response',r=>{if(!r.url().startsWith(base)||r.status()!==200)errors.push('request');else files.push(r.url().slice(base.length))})
 await p.goto(base)
 await p.locator('#start').waitFor()
 assert.ok(await p.evaluate(()=>!window.inspectVoyage&&!window.sv))
 await p.keyboard.press('Enter')
 await p.locator('#skip').waitFor()
 await p.locator('#instruments').waitFor()
 await p.keyboard.down('w')
 await p.keyboard.press('Space')
 await p.screenshot({path:root+'/first-helm.jpg',quality:94})
 await p.keyboard.up('w')
 await p.keyboard.press('Escape')
 await p.locator('#again').waitFor()
 assert.deepEqual(errors,[])
 assert.ok(files.includes('tea.glb')&&files.includes('whale.glb'))
 fs.writeFileSync(root+'/clean-start.json',JSON.stringify({files,errors,paused:true},null,2))
}finally{await browser.close()}
