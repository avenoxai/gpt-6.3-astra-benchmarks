import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {analyse} from './stats.mjs'

const fields=['t','n','s','x','a','v','cam','yaw','pitch','route','width','height','callbackLagMs','segment','done','hits','rescues','horns']
const token='son-vapur.qa.raf-trace/1'

// Run in the game document once. The game's loop was scheduled first, so the
// callback reads the state of that same render, including the final ticket.
// No exposed bridge, console, layout query, WebGL call or per-frame IPC.
function install({key,stride,includeIntro}){
  const slot=Symbol.for(key)
  if(window[slot]) throw Error('Trace already running in this page')
  if(typeof window.inspectVoyage!=='function') throw Error('Trace requires the ready production ?test page')
  const rows=2048
  const chunks=[]
  let count=0,segment=0,active=false,handle=0,chunk=null
  let reason='manual',error=null
  const hidden=()=>{if(document.hidden)active=false}
  document.addEventListener('visibilitychange',hidden)
  const start={timeOrigin:performance.timeOrigin,at:performance.now(),
    viewport:[window.innerWidth,window.innerHeight],dpr:window.devicePixelRatio,includeIntro}
  const capture=t=>{
    try{
      const lag=performance.now()-t
      const g=window.inspectVoyage()
      const final=active&&g.done
      if(!document.hidden && (includeIntro||g.n>=0) && (g.playing||final)){
        if(!active){segment++;active=true}
        const offset=(count%rows)*stride
        if(offset===0){
          chunk=new Float64Array(rows*stride)
          chunks.push(chunk)
        }
        chunk[offset]=t
        chunk[offset+1]=g.n
        chunk[offset+2]=g.s
        chunk[offset+3]=g.x
        chunk[offset+4]=g.a
        chunk[offset+5]=g.v
        chunk[offset+6]=+g.cam
        chunk[offset+7]=g.yaw
        chunk[offset+8]=g.pitch
        chunk[offset+9]=g.route
        chunk[offset+10]=g.screen[0]
        chunk[offset+11]=g.screen[1]
        chunk[offset+12]=lag
        chunk[offset+13]=segment
        chunk[offset+14]=+g.done
        chunk[offset+15]=g.hits
        chunk[offset+16]=g.rescues
        chunk[offset+17]=g.horns
        count++
        if(g.done){reason='done';return}
      }else active=false
      handle=requestAnimationFrame(capture)
    }catch(e){reason='error';error=String(e)}
  }
  window[slot]=()=>{
    cancelAnimationFrame(handle)
    delete window[slot]
    document.removeEventListener('visibilitychange',hidden)
    const end=performance.now()
    // The existing context is queried only after the last sample. Never make
    // another canvas or create an extra renderer for timing.
    const hardware={ua:navigator.userAgent,cores:navigator.hardwareConcurrency,
      viewport:[window.innerWidth,window.innerHeight],dpr:window.devicePixelRatio}
    try{
      const gl=document.getElementById('world')?.getContext('webgl2')
      const ext=gl?.getExtension('WEBGL_debug_renderer_info')
      hardware.webgl2=!!gl
      hardware.renderer=gl ? gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER) : null
      hardware.buffer=gl ? [gl.drawingBufferWidth,gl.drawingBufferHeight] : null
      hardware.contextLost=gl?.isContextLost()??null
    }catch(e){hardware.queryError=String(e)}
    const blocks=chunks.map((c,i)=>Array.from(c.subarray(0,Math.min(rows,count-i*rows)*stride)))
    return JSON.stringify({hardware,start,end,count,blocks,reason,error})
  }
  handle=requestAnimationFrame(capture)
}

/** Arm after inspectVoyage becomes available, before the Start click. */
export async function start(page,{includeIntro=false}={}){
  await page.evaluate(install,{key:token,stride:fields.length,includeIntro})
}

/** Stop on the same page. All statistics and disk output run after sampling. */
export async function stop(page,root){
  const payload=await page.evaluate(key=>{
    const finish=window[Symbol.for(key)]
    if(!finish)throw Error('Trace not running in this page')
    return finish()
  },token)
  const {hardware,start:armed,end,count,blocks,reason,error}=JSON.parse(payload)
  const samples=[]
  for(const block of blocks){
    if(block.length%fields.length)throw new Error('Truncated trace block')
    for(let i=0;i<block.length;i+=fields.length){
      const row={}
      for(let j=0;j<fields.length;j++)row[fields[j]]=block[i+j]
      if(row.t===null||row.n===null||row.width===null||row.height===null)throw new Error('Incomplete ?test state')
      samples.push({t:row.t,n:row.n,s:row.s,x:row.x,a:row.a,v:row.v,cam:!!row.cam,
        yaw:row.yaw,pitch:row.pitch,route:row.route,screen:[row.width,row.height],
        callbackLagMs:Math.round(row.callbackLagMs*1000)/1000,segment:row.segment,done:!!row.done,
        hits:row.hits,rescues:row.rescues,horns:row.horns})
    }
  }
  if(count!==samples.length)throw new Error('Incomplete trace')
  const {summary,frames}=analyse(samples)
  Object.assign(hardware,{browser:page.context().browser()?.version()??null,
    host:{platform:os.platform(),release:os.release(),arch:os.arch(),cpu:os.cpus()[0]?.model}})
  Object.assign(summary,{hardware,reason,error,includeIntro:armed.includeIntro})
  const metadata={version:1,armed,stoppedAt:end,
    durationUnit:'ms',elapsedUnit:'seconds',quantile:'nearest rank',
    window:'frame-end timestamps in (t - 30000 ms, t], within one active segment',
    fps:'1000 / interval (median or mean)',thresholds:'strictly greater, integer microseconds',
    clock:'requestAnimationFrame DOMHighResTimeStamp',hardware}
  if(root){
    await fs.mkdir(root,{recursive:true})
    await fs.writeFile(path.join(root,'trace.json'),JSON.stringify({...metadata,summary,frames}))
    await fs.writeFile(path.join(root,'trace-summary.json'),JSON.stringify(summary,null,2)+'\n')
  }
  if(error)throw new Error('Trace interrupted: '+error)
  return summary
}
