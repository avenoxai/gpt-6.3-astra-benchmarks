import {chrome,gpu} from './browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
/** Continuous rAF timing. Every frame advances the recorded pilot by one fixed step.
 * Report both simulation and wall time. The worst window is 30 s of elapsed wall time.
 */
export const percentile=(values,f)=>[...values].sort((a,b)=>a-b)[Math.max(0,Math.ceil(values.length*f)-1)]
export function summarise(samples){
 const dt=samples.map(s=>s.ms)
 let max=-1,lo=0,hi=0,span=0
 for(let a=0,b=0;a<dt.length;a++){
  while(span<29999.9&&b<dt.length)span+=dt[b++]
  if(a>0&&span<29999.9)break
  const p=percentile(dt.slice(a,b),.95)
  if(p>max+.0001){lo=a;hi=b;max=p}
  span-=dt[a]
 }
 return {simulationDuration:samples.length/60,elapsed:dt.reduce((a,b)=>a+b,0)/1000,medianFPS:1000/percentile(dt,.5),p95:percentile(dt,.95),worst30:{from:samples[lo].n/60,to:samples[hi-1].n/60,frames:hi-lo,p95:max},spikes:samples.filter(v=>v.ms>25).length,worst:[...samples].sort((a,b)=>b.ms-a.ms).slice(0,8)}
}
export async function measure({source='qa/inner.json',start=0,duration=32,dest='qa/r1/perf',query='',width=1920}){
 const b=await chrome()
 try{
 const height=width*9/16
 const page=await b.newPage({viewport:{width,height}}),errors=[]
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const {keys}=JSON.parse(fs.readFileSync(source))
 await page.goto((process.env.URL||'http://127.0.0.1:5176/')+'?qa&measure&'+query)
 await page.waitForFunction(()=>!!window.sv,null,{timeout:30000})
 const hardware=await gpu(page)
 const result=await page.evaluate(async ({keys,first,frames})=>{
  const a=window.sv,render=a.world.renderer
  const draw=()=>a.draw().stats
  const raf=()=>new Promise(r=>requestAnimationFrame(r))
  a.reset();a.advance(keys.slice(0,first))
  for(let i=0;i<42;i++){draw();await raf()}
  const buf=[],size=[render.domElement.width,render.domElement.height]
  let now=await raf()
  let end=Math.min(first+frames,keys.length)
  for(let i=first;i<end;i++){
   a.advance([keys[i]])
   const cpuStart=performance.now(),stats=draw()
   const cpu=performance.now()-cpuStart
   const next=await raf()
   buf.push({n:i+1,ms:next-now,cpu,calls:stats.calls,triangles:stats.triangles})
   now=next
  }
  const {route,hits,done,n,quality}=a.get()
  return {samples:buf,size,end:{n,route,hits,done,quality}}
 },{keys,first:Math.round(start*60),frames:Math.round(duration*60)})
 assert.deepEqual(result.size,[width,height])
 const summary=summarise(result.samples)
 fs.writeFileSync(dest+'.json',JSON.stringify({query,source,hardware,summary,...result,errors}))
 console.log(JSON.stringify({dest,...summary,errors,end:result.end}))
 assert.equal(errors.length,0)
 }finally{await b.close()}
}
if(process.argv[1]?.endsWith('/measure.mjs')){
 const [dest,start,duration,query,source]=process.argv.slice(2)
 await measure({dest,start:+start||0,duration:+duration||32,query,source})
}
