// Validate the macro-only candidate against samples of the existing intro.
// All captures and draw filters are in a disposable WebGL context. No edits
// to the scene hierarchy, material definitions, lights or camera settings.
import { chrome } from '../browser.mjs'
import { collect } from './probe.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const label = process.argv[2] || 'macro'
assert(/^[a-z0-9_-]+$/.test(label))
const root = 'qa/hot/'+label
fs.mkdirSync(root,{recursive:true})
const url = new URL(process.env.URL || 'http://127.0.0.1:4176/')
assert(['127.0.0.1','localhost'].includes(url.hostname))
url.search = '?qa'
const begin = performance.now()
const browser = await chrome()
const timer = setTimeout(()=>browser.close(),12500)
let report
try {
  const page = await browser.newPage({viewport:{width:1920,height:1080}})
  await page.goto(url.href)
  await page.waitForFunction(()=>!!window.sv)
  const views = [-3,0.001,.58,1.15,1.59,1.70,1.80,1.90,2.08,2.22,2.4,2.85].map(intro=>({intro}))
  const data = await page.evaluate(collect, {source:{},views,reps:0,screenshots:false})
  const plan = data.out.map(({view,rows,raw})=>{
    assert(rows.length===raw.calls && rows.every(r=>r.calls===1))
    const mask = rows.map(r => {
      if (['beauty','teaBackdrop'].includes(r.stage) && !['ferry','tea'].includes(r.tag)) return 1
      if (r.stage === 'teaMirror' && ['cloudVolume','below'].includes(r.tag)) return 2
      if (r.stage === 'shadowMap' && r.tag!=='ferry') return 4
      return 0
    })
    return {intro:view.intro, mask, signature:rows.map(r=>r.triangles*3+r.points+r.lines*2), raw,
      removed:[1,3,7].map(bits=>({bits, calls:mask.filter(x=>x&bits).length,
        tris:rows.reduce((n,r,i)=>n+((mask[i]&bits)?r.triangles:0),0)}))}
  })
  const records = await page.evaluate(plan=>{
    const api=window.sv, gl=document.querySelector('#world').getContext('webgl2')
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const a = new Uint8Array(w*h*4), b = new Uint8Array(w*h*4)
    const undo = []
    let active=0, i=0, v
    for (const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']) {
      const fn = gl[name], own = Object.hasOwn(gl,name)
      gl[name] = function(...args){
        const n = args[name==='drawRangeElements'?3:name.startsWith('drawArrays')?2:1]
        const inst = name.endsWith('Instanced')?args.at(-1):1
        if (n*inst!==v.signature[i]) throw Error('Unstable sequence at '+v.intro+' draw '+i)
        if(v.mask[i++] & active) return
        return fn.apply(this,args)
      }
      undo.push(()=>{if(own)gl[name]=fn;else delete gl[name]})
    }
    const draw=(bits,pixels)=>{
      i=0;active=bits
      api.intro(v.intro)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      if(i!==v.signature.length)throw Error('Incomplete frame')
    }
    const difference=()=>{
      let changed=0,max=0,over2=0,over8=0
      for(let i=0;i<a.length;i+=4){
        const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
        if(d)changed++
        if(d>2)over2++
        if(d>8)over8++
        if(d>max)max=d
      }
      return {changed,max,over2,over8}
    }
    try{
      return plan.map(item=>{
        v=item
        // Mirror reads the previous beauty pass's shadow texture.
        // Prime each pose before measuring, and prime the restored shadows too.
        draw(0,a)
        draw(0,a)
        const {tea,camera} = api.world
        const distance=tea.tray.worldToLocal(camera.position.clone()).length()
        for(const x of item.removed){
          if (x.bits & 4) draw(x.bits,b)
          draw(x.bits,b)
          Object.assign(x,difference())
        }
        draw(0,b)
        draw(0,b)
        return {intro:item.intro,n:api.get().n,distance,focus:tea.focus.value,
                calls:item.raw.calls, triangles:item.raw.triangles,
                control:difference(),variants:item.removed}
      })
    } finally {for(const fn of undo)fn()}
  },plan)
  report = {device:data.device,records}
}finally {
  clearTimeout(timer)
  await browser.close()
  console.log('Chrome wall, ms', Math.round(performance.now()-begin))
}
report.browserWallMs = Math.round(performance.now()-begin)
fs.writeFileSync(root+'/range.json',JSON.stringify(report,null,2))
console.table(report.records.map(r=>({t:r.intro,n:r.n,d:+r.distance.toFixed(3),calls:r.calls,control:r.control.changed,
  macro:r.variants[0].changed,plusMirror:r.variants[1].changed,plusShadow:r.variants[2].changed, over2:r.variants[2].over2})))

assert(report.records.every(r => r.control.changed===0), 'Retest needed. Control frame drifted.')
