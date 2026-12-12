// From the project root run node tools/guide/run.mjs my-take.
// Optional inputs: two complete key recordings after the take name.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
const [take='check',inner='qa/inner.json',outer='qa/outer.json']=process.argv.slice(2)
if(!/^[a-zA-Z0-9_-]+$/.test(take))throw Error('Use a simple take name')
const dir='qa/guide/'+take
fs.mkdirSync(dir+'/clips',{recursive:true})
const data=['src/port/pier.ts','src/sim.ts','src/track.ts','src/sound.ts','src/route.ts','src/opening.ts',inner,outer]
if(fs.existsSync('src/hull-contact.ts'))data.push('src/hull-contact.ts')
if(!data.includes('qa/inner.json'))data.push('qa/inner.json')
const hash=()=>Object.fromEntries(data.map(path=>[path,createHash('sha256').update(fs.readFileSync(path)).digest('hex')]))
const version=hash()
const started=new Date().toISOString()
const server=await createServer({configFile:false,cacheDir:'qa/guide/.vite',server:{port:14877,strictPort:true,host:'127.0.0.1',hmr:false}})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome',headless:true})
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(String(e))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
 await page.exposeFunction('keepAudio',(id,encoded)=>{
  if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Invalid clip')
  const raw=Buffer.from(encoded,'base64')
  // RIFF WAVE_FORMAT_IEEE_FLOAT, stereo 48 kHz. Preserve the exact PCM payload.
  const h=Buffer.alloc(56)
  h.write('RIFF');h.writeUInt32LE(raw.length+48,4);h.write('WAVEfmt ',8)
  h.writeUInt32LE(16,16);h.writeUInt16LE(3,20);h.writeUInt16LE(2,22)
  h.writeUInt32LE(48000,24);h.writeUInt32LE(384000,28)
  h.writeUInt16LE(8,32);h.writeUInt16LE(32,34)
  h.write('fact',36);h.writeUInt32LE(4,40);h.writeUInt32LE(raw.length/8,44)
  h.write('data',48);h.writeUInt32LE(raw.length,52)
  fs.writeFileSync(dir+'/clips/'+id+'.wav',Buffer.concat([h,raw]))
 })
 await page.goto('http://127.0.0.1:14877/tools/guide/index.html')
 await page.waitForFunction(()=>window.guide!=null)
 const recorded=JSON.parse(fs.readFileSync(inner)).keys
 const extra=process.env.EXTRA==='1'
 const legacy=JSON.parse(fs.readFileSync('qa/inner.json')).keys
 const {contact}=await page.evaluate(keys=>window.guide.landmarks(keys),legacy)
 const {arrival}=await page.evaluate(keys=>window.guide.landmarks(keys),recorded)
 if(extra&&(!contact||!arrival))throw Error('Missing reference arrival or contact. Supply a current clean inner route and a collision replay.')
 const scenarios=extra?[
   ...[-60,-25,-8,0,8,25,60].map(angle=>({id:'beacon-'+(angle===0?'mid':(angle<0?'left':'right')+Math.abs(angle)),angle,reference:'beacon',clips:[0]})),
   ...[['contact-early',contact-114],['contact-same',contact-113],['contact-late',contact-112],['contact-horn',contact]].map(([id,press])=>({id,press,keys:legacy})),
   {id:'arrival-same',press:arrival-113,keys:recorded},
   {id:'calf-call',press:arrival+110,keys:recorded},
   ...[367,368,369].map(again=>({id:'repeat-'+again,press:8,again,frames:612}))
 ]:[
  ...[-60,-25,-8,0,8,25,60].map(angle=>({id:angle===0?'mid':(angle<0?'left':'right')+Math.abs(angle),angle,clips:[0]})),
  {id:'rear',angle:180,clips:[0]},
  {id:'pier-left',s:1202,heading:0,clips:[0]},
  {id:'pier-right',s:1405,heading:0,clips:[0]},
  {id:'rudder-left',angle:-15,steer:-1,steerEnd:154,clips:[0]},
  {id:'rudder-right',angle:15,steer:1,steerEnd:154,clips:[0]},
  {id:'swing',angle:8,steer:1,steerStart:85,steerEnd:177,clips:[0]},
  {id:'arch-center',angle:0,s:510,clips:[0]},
  {id:'quiet',angle:-25,level:.25},
  {id:'mute',angle:25,level:0},
  {id:'inner',keys:JSON.parse(fs.readFileSync(inner)).keys,clips:[12,13,15,16,17]},
  {id:'outer',keys:JSON.parse(fs.readFileSync(outer)).keys,clips:[16,17,18,19,20]}
 ]
 const result={take,contact,arrival,started,engine:browser.version(),hz:48000,channels:2,version,scenarios:scenarios.map(({keys,...spec})=>spec),cases:[]}
 if(extra)result.cooldown=await page.evaluate(()=>window.guide.cooldown())
 for(const spec of scenarios){
   const r=await page.evaluate(spec=>window.guide.run(spec),spec)
   if(errors.length)throw Error(errors.join('\n'))
   const m=r.rows[0]
   console.log(r.id,r.rows.length,'horns',m?.delayMs,'ms','mix',m?.mix?.ild,'dB','bell',m?.direct?.ild,'dB','peak',r.peak)
   result.cases.push(r)
   fs.writeFileSync(dir+'/results.json',JSON.stringify(result,null,2))
 }
 result.endVersion=hash()
 result.finished=new Date().toISOString()
 fs.writeFileSync(dir+'/results.json',JSON.stringify(result,null,2))
 if(JSON.stringify(version)!==JSON.stringify(result.endVersion))console.warn('Source changed on disk during the run. Browser HMR was disabled.')
}finally{
 await browser?.close()
 await server.close()
}
