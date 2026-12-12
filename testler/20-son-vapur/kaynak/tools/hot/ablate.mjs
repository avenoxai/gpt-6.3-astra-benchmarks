// Compare disabled draw submissions in an isolated QA tab. The only changes
// are temporary filters at the WebGL API boundary. No scene or shader edits.
// Run after 'node tools/hot/run.mjs baseline', with the exact same server asset.
import { chrome } from '../browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const label = process.argv[2] || 'baseline'
assert(/^[a-z0-9_-]+$/.test(label))
const root = 'qa/hot/' + label
const data = JSON.parse(fs.readFileSync(root+'/full.json'))
assert(['localhost','127.0.0.1'].includes(new URL(data.url).hostname))
const keys = JSON.parse(fs.readFileSync(data.source)).keys
function compare(view, rows) {
  const below = r => r.tag === 'below'
  const under = r => below(r) || r.tag === 'cloudVolume'
  const mirror = r => r.stage === 'teaMirror'
  const macro = r => ['beauty','teaBackdrop'].includes(r.stage) && !['ferry','tea'].includes(r.tag)
  const minor = r => r.tag === 'ferry' && r.stage === 'shadowMap' &&
    /Kenevir|Kauçuk|Kurtağzı|Yolcular|Perde|krokisi|baskısı|plakası|Pusula|Ampul/.test(r.mesh)
  const variants = {base:()=>false, below, under, minor}
  if (view.id === 'tea') {
    variants.macro = macro
    variants.pick = r => macro(r) || mirror(r) && under(r)
  }
  if (view.id === 'cabin') {
    variants.mirror = mirror
    variants.pick = r => mirror(r) || below(r)
  }
  if (view.id === 'arch') variants.pick = below
  if (view.id === 'mother') variants.pick = minor
  const masks = {}
  for (const [name, test] of Object.entries(variants)) {
    masks[name] = rows.map(test)
  }
  return masks
}
const views = data.out.map(({view,rows}) => {
  assert(rows.every(r=>r.calls===1))
  return {view, masks:compare(view,rows), signature: rows.map(r=>r.triangles*3+r.points+r.lines*2)}
})
const begin = performance.now()
const browser = await chrome()
const timer = setTimeout(()=>browser.close(), +(process.env.BUDGET_MS || 15000))
const dest = root + '/variants'
fs.mkdirSync(dest, {recursive:true})
let metadata
try {
  const page = await browser.newPage({viewport:{width:1920,height:1080}})
  await page.goto(data.url)
  await page.waitForFunction(()=>window.sv!==undefined)
  const asset = await page.evaluate(()=>document.querySelector('script[type=module]').src)
  assert.equal(data.device.asset,asset,'New build. Re-run baseline first.')
  metadata = await page.evaluate(({keys,views,reps}) => {
    const api = window.sv
    const gl = document.querySelector('#world').getContext('webgl2')
    const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
    const rgba = new Uint8Array(4)
    const sync = ()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    const undo = [], pending = [], out = []
    let active = null, seq = 0, signature = [], problem = ''
    for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']) {
      const fn = gl[name], own = Object.hasOwn(gl,name)
      gl[name] = function(...args) {
        if(active !== null) {
          const n = args[name==='drawRangeElements'?3:name.startsWith('drawArrays')?2:1]
          const inst = name.endsWith('Instanced') ? args.at(-1) : 1
          if (n*inst !== signature[seq] && !problem) problem = 'draw signature changed at '+seq
          if (active[seq++]) return
        }
        return fn.apply(this,args)
      }
      undo.push(()=>{if(own)gl[name]=fn;else delete gl[name]})
    }
    try {
      for(const v of views) {
        const {view,masks} = v
        api.reset()
        if(view.n) api.advance(keys.slice(0,view.n))
        const draw = view.intro ? ()=>api.intro(view.intro) : ()=>api.draw(view.mode)
        for(let i=0;i<3;i++) draw()
        sync()
        signature = v.signature
        const shots = {}, samples = []
        function filtered(mask) {
          seq=0
          active=masks[mask]
          draw()
          active=null
          if(problem || seq!==signature.length) throw Error(view.id+' '+mask+': '+(problem||'incomplete '+seq))
        }
        for(let i=0;i<reps;i++) {
          for(const mask of i%2===0 ? ['base','pick'] : ['pick','base']) {
            const query = ext && gl.createQuery()
            if(query) gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
            const begin = performance.now()
            filtered(mask)
            if(query) gl.endQuery(ext.TIME_ELAPSED_EXT)
            sync()
            const sample = {i,mask,complete:performance.now()-begin}
            samples.push(sample)
            if(query)pending.push({query,sample})
          }
        }
        // An auxiliary reflection reads the previous frame's shadow map.
        // Prime it once at the same mask before collecting the still.
        for(const mask of Object.keys(masks)) {
          filtered(mask)
          filtered(mask)
          sync()
          shots[mask]=gl.canvas.toDataURL('image/png').split(',')[1]
        }
        filtered('base')
        filtered('base')
        sync()
        const restored = gl.canvas.toDataURL('image/png').split(',')[1] === shots.base
        out.push({id:view.id,shots,samples,restored})
      }
    }finally{
      for(const restore of undo)restore()
    }
    return (async()=>{
      let disjoint = false
      for(let i=0;i<24 && pending.length;i++) {
        await new Promise(done=>setTimeout(done,4))
        if(gl.getParameter(ext.GPU_DISJOINT_EXT))disjoint = true
        for(let j=pending.length-1;j>=0;j--) {
          const {query,sample} = pending[j]
          if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))continue
          sample.gpu = gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6
          gl.deleteQuery(query)
          pending.splice(j,1)
        }
      }
      for (const {query} of pending)gl.deleteQuery(query)
      return {disjoint, pending:pending.length, glError:gl.getError(), out}
    })()
  },{keys, views, reps:Math.max(2,Math.min(20,+(process.env.REPS||7)))})
} finally {
  clearTimeout(timer)
  await browser.close()
  console.log('Chrome wall, ms', Math.round(performance.now()-begin))
}
metadata.browserWallMs = Math.round(performance.now()-begin)
for(const [i, row] of metadata.out.entries()) {
  row.dropped = {}
  for(const [mask,image] of Object.entries(row.shots)) {
    fs.writeFileSync(dest+'/'+row.id+'-'+mask+'.png',Buffer.from(image,'base64'))
    const omit = data.out[i].rows.filter((_,j)=>views[i].masks[mask][j])
    row.dropped[mask] = {calls:omit.length, triangles:omit.reduce((s,r)=>s+r.triangles,0)}
  }
  delete row.shots
  console.log(row.id, 'restored', row.restored, row.dropped)
}
fs.writeFileSync(dest+'/run.json',JSON.stringify(metadata,null,2))
assert.equal(metadata.glError,0)
assert.equal(metadata.disjoint,false)
