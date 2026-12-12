// Test the distributed page in an isolated headless context with no external requests.
import {chrome,gpu} from '../browser.mjs'
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
const url=process.argv[2]
assert.match(url,/^http:\/\/127\.0\.0\.1:[0-9]+\/$/)
const output='qa/pack'
const browser=await chrome()
try{
 const page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'})
 const requests=[],bad=[],errors=[]
 await page.route('**/*',route=>{
   const ref=route.request().url()
   if(!ref.startsWith(url)){bad.push('external');return route.abort()}
   requests.push(ref.slice(url.length))
   return route.continue()
 })
 page.on('pageerror',e=>{errors.push(e.name);console.error(e.message.slice(0,160))})
 page.on('console',m=>{if(m.type()==='error'){
  errors.push('console');console.error(m.text().slice(0,180))
 }})
 page.on('response',r=>{if(r.status()!==200)bad.push('HTTP '+r.status())})
 await page.goto(url+'?test')
 await page.waitForFunction(()=>!!window.inspectVoyage&&!document.getElementById('panel').hidden,null,{timeout:25000})
 const hardware=await gpu(page)
 assert.equal(hardware.webgl2,true)
 await page.screenshot({path:output+'/menu.jpg',quality:94})
 await page.locator('#fast').click()
 await page.waitForFunction(()=>!document.getElementById('hud').hidden)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.inspectVoyage().s>1,null,{timeout:6400})
 await page.keyboard.up('w')
 await page.keyboard.press('Space')
 await page.waitForFunction(()=>window.inspectVoyage().horns===1,null,{timeout:3500})
 await page.screenshot({path:output+'/helm.jpg',quality:94})
 assert.ok(await page.locator('#instruments').isVisible())
 const hud=await page.evaluate(()=>{
  const {n,s,v,horns,ctx,screen}=window.inspectVoyage()
  return {n,s,v,horns,ctx,screen}
 })
 assert.equal(hud.ctx,'running')
 assert.deepEqual(hud.screen,[960,540])
 await page.keyboard.press('Escape')
 await page.waitForFunction(()=>!document.getElementById('panel').hidden)
 const report={webgl2:hardware.webgl2,float:hardware.float,requests,bad,errors,hud,paused:true}
 fs.writeFileSync(output+'/web.json',JSON.stringify(report,null,2))
 assert.deepEqual(errors,[])
 assert.deepEqual(bad,[])
 assert.ok(requests.includes('tea.glb')&&requests.includes('whale.glb'))
 console.log('WebGL 2',report.hud,requests.length,'local requests')
}finally{await browser.close()}
