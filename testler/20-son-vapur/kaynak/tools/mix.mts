// A frame in these scores is the same 1/60-second physics tick as the screen.
// Samples stay floating point until the final video master is encoded.
import {chromium} from 'playwright-core'
import {stripTypeScriptTypes} from 'node:module'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {state,step} from '../src/sim'
import {overture,firstTicks} from '../src/opening'
import {audioFrame} from '../src/track'
import type {AudioFrame} from '../src/sound'
export const stem=(source:string)=>JSON.parse(fs.readFileSync(source,'utf8')).keys
export function voyage(source:string,start=-firstTicks,end?:number){
 const frames:AudioFrame[]=[],g=state(),keys=stem(source)
 const to=end??keys.length
 for(let n=Math.min(0,start);n<=to;n++){
  if(n>0)step(g,keys[n-1]||0)
  if(n>=start)frames.push(audioFrame(n<0?overture((n+firstTicks)/60):g))
  if(g.done)break
 }
 return {g,frames}
}
export async function mix(dest:string,frames:AudioFrame[],length=frames.length,level=1,settings={},input='src/sound.ts'){
 const source=stripTypeScriptTypes(fs.readFileSync(input,'utf8'))+(settings.reed?'\n'+fs.readFileSync('tools/reed.mjs','utf8'):'')
 if(!length||frames.length>length)throw Error('invalid timeline '+frames.length+'/'+length)
 const b=await chromium.launch({channel:'chrome',headless:true}),tick=performance.now()
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 const pcm=dest+'.f32',fd=fs.openSync(pcm,'w')
 try{
  const p=await b.newPage()
  await p.exposeFunction('sink',(s:string)=>fs.writeSync(fd,Buffer.from(s,'base64')))
  const events=frames.flatMap(({t,cue,...rest},n)=>cue?[{n,seconds:n/60,t,cue,...rest}]:[])
  const result=await p.evaluate(async({source,frames,length,level,settings})=>{
   const {Sound,sing}=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(source))
   const c=new OfflineAudioContext(2,length*800,48000)
   const sound=new Sound(c,settings)
   sound.volume(level)
   if(settings.notes?.length)sound.arrange(settings.notes)
   if(settings.reed)sing(sound,settings.reed)
   for(let j=0;j<frames.length;j++)sound.tick(j/60,frames[j])
   const pcm=await c.startRendering(),l=pcm.getChannelData(0),r=pcm.getChannelData(1)
   let peak=0,peakSample=0
   for(let j=0;j<pcm.length;j+=115200){
    const n=Math.min(pcm.length-j,115200)
    const data=new Float32Array(n*2)
    for(let i=0;i<n;i++){
     const a=l[i+j],b=r[i+j],v=Math.max(Math.abs(a),Math.abs(b))
     if(!Number.isFinite(v))throw Error('invalid sample '+(i+j))
     if(v>peak){peak=v;peakSample=i+j}
     data[i*2]=a;data[i*2+1]=b
    }
    let bin=''
    const raw=new Uint8Array(data.buffer)
    for(let i=0;i<raw.length;i+=16384)bin+=String.fromCharCode(...raw.subarray(i,i+16384))
    await window.sink(btoa(bin))
   }
   return {sampleRate:pcm.sampleRate,samples:pcm.length,peak,peakSample}
  },{source,frames,length,level,settings})
  if(fs.statSync(pcm).size!==length*800*8)throw Error('PCM missing data')
  execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i',pcm,'-c:a','pcm_f32le',dest+'.wav'])
  const meta={input,level,settings,length,seconds:length/60,...result,events}
  fs.writeFileSync(dest+'.json',JSON.stringify(meta,null,2))
  console.log(dest,meta.seconds,'s',events.length,'events',meta.peak,'peak at',meta.peakSample/48000,'render',(performance.now()-tick)/1000)
  fs.unlinkSync(pcm)
  return meta
 }finally{fs.closeSync(fd);await b.close()}
}
if(import.meta.url===new URL('file://'+process.argv[1]).href){
 const [out,source='qa/r4/rough/keys.json',begin='-12.5',span='',tail='3']=process.argv.slice(2)
 const start=Math.round(+begin*60)
 const {g,frames}=voyage(source,start,span?start+Math.round(+span*60)-1:undefined)
 if(!span&&!g.done)throw Error('tape no longer completes voyage')
 console.log('end',g.n,g.hits,g.route,g.quality,g.rescues)
 await mix(out,frames,span?Math.round(+span*60):frames.length-1+Math.round(+tail*60),Number(process.env.LEVEL||1),JSON.parse(process.env.SETS||'{}'),process.env.SOUND)
}
