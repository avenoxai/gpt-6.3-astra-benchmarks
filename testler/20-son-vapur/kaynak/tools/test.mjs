import {chrome,gpu} from './browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const root=args[0]||'qa/v0',source=args[1]||'qa/inner.json'
const url=process.env.URL||'http://127.0.0.1:5176/'
const w=Number(process.env.W||1920),h=w*9/16
fs.mkdirSync(root,{recursive:true})
const {keys,events}=JSON.parse(fs.readFileSync(source))
const b=await chrome()
try{
const page=await b.newPage({viewport:{width:w,height:h}}),errors=[]
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'){console.log(m.type(),m.text().slice(0,500));if(m.type()==='error')errors.push(m.text())}})
page.on('pageerror',e=>{errors.push(String(e));console.error(e)})
await page.goto(url+'?qa')
await page.waitForFunction(()=>window.sv!==undefined,null,{timeout:15000})
const data={gpu:await gpu(page),resolution:[w,h],poses:[],events,errors}
let from=0
for(const [id,t,cam] of [['01',0,'side'],['02',6,'play'],['03',44,'play'],['04',49,'cabin'],['05',events.find(e=>e[1]==='soft')[2]+3.8,'side'],['06',events.find(e=>e[1]==='mother')[2]+8,'sky']]){
 const to=Math.floor(t*60)
 const shot=await page.evaluate(({a,cam})=>{const api=window.sv;api.advance(a);const r=api.draw(cam);const {s,v,x}=api.get();return {...r,s,x,v,img:document.querySelector('canvas').toDataURL()}},{a:keys.slice(from,to),cam})
 from=to
 fs.writeFileSync(root+'/'+id+'.png',Buffer.from(shot.img.split(',')[1],'base64'));delete shot.img
 data.poses.push({id,cam,...shot});console.log(id,shot.n,shot.s,shot.stats.calls,shot.stats.triangles)
}
data.end=await page.evaluate(a=>{const v=window.sv;v.advance(a);v.draw();const {n,hits,done,route,arrival,child,mother,quality,horns}=v.get();return {n,hits,done,route,arrival,child,mother,quality,horns}},keys.slice(from))
assert.equal(data.end.done,true)
const perf=await page.evaluate(async keys=>{const api=window.sv;api.reset();api.advance(keys.slice(0,2380));let times=[],last
 for(let i=0;i<360;i++){
  const now=await new Promise(r=>requestAnimationFrame(r))
  if(i>=60)times.push(now-last)
  last=now;api.advance([keys[2380+i]]);api.draw()
 }
 return times},keys)
const a=[...perf].sort((a,b)=>a-b);data.perf={medianFPS:1000/a[Math.floor(a.length/2)],p95:a[Math.floor(a.length*.95)],samples:perf}
console.log(data.end,'median',data.perf.medianFPS,'p95',data.perf.p95)
fs.writeFileSync(root+'/data.json',JSON.stringify(data,null,2))
assert.equal(errors.length,0)
}finally{await b.close()}
