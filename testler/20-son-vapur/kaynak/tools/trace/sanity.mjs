// One bounded Chromium smoke check. No screenshots, virtual time or QA renderer.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {chrome} from '../browser.mjs'
import * as trace from './index.mjs'
const root='qa/trace/sanity'
const begin=performance.now()
const browser=await chrome({timeout:4500})
const cap=setTimeout(()=>browser.close().catch(()=>{}),Math.max(0,8850-(performance.now()-begin)))
const errors=[]
let summary
try{
  const page=await browser.newPage({viewport:{width:800,height:450}})
  page.setDefaultTimeout(4700)
  page.on('pageerror',e=>errors.push(String(e)))
  await page.goto('http://127.0.0.1:4176/?test',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof window.inspectVoyage==='function')
  await trace.start(page)
  await page.locator('#fast').click()
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.inspectVoyage().n>24)
  await page.keyboard.press('c')
  await page.waitForFunction(()=>window.inspectVoyage().cam&&window.inspectVoyage().n>54)
  await page.keyboard.up('w')
  summary=await trace.stop(page,root)
}finally{
  await browser.close()
  clearTimeout(cap)
}
const wallMs=+(performance.now()-begin).toFixed(1)
const {frames}=JSON.parse(await fs.readFile(root+'/trace.json','utf8'))
const report={wallMs,errors,intervals:summary.frames,seconds:summary.elapsed,
  n:[summary.start?.n,summary.end?.n],resolution:summary.resolutions,
  cameras:[summary.byCamera.follow.frames,summary.byCamera.cabin.frames],
  device:summary.hardware.renderer,browser:summary.hardware.browser,completed30:summary.windows30}
console.log(report)
assert.ok(wallMs<10000)
assert.deepEqual(errors,[])
assert.ok(frames.length>2&&frames.every((f,i)=>!i||f.t>frames[i-1].t))
assert.ok(frames.at(-1).s>0)
assert.equal(summary.worst30,null)
assert.deepEqual(summary.screen,[800,450])
assert.deepEqual(summary.hardware.buffer,[800,450])
assert.equal(summary.hardware.contextLost,false)
assert.ok(summary.byCamera.follow.frames>0&&summary.byCamera.cabin.frames>0)
assert.equal(summary.frames,frames.length-1)
await fs.writeFile(root+'/check.json',JSON.stringify(report,null,2)+'\n')
