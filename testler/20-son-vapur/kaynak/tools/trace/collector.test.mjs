// No browser/lifecycle changes in these tests. A virtual callback queue supplies
// timestamps and immutable snapshots. Chromium is reserved for sanity.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {start,stop} from './index.mjs'

function mockPage(){
  let handle=0,callbacks=new Map(),inspect=0,gpu=0,ipc=0,visibility
  const scene={hidden:false,
    addEventListener(name,fn){assert.equal(name,'visibilitychange');visibility=fn},
    removeEventListener(name,fn){assert.equal(visibility,fn);visibility=null},
    getElementById(id){assert.equal(id,'world');return {
      getContext(){gpu++;return {getExtension:()=>null,getParameter:()=>'GPU',isContextLost:()=>false,drawingBufferWidth:1600,drawingBufferHeight:900}}
    }}}
  const context=vm.createContext({
    window:{innerWidth:1920,innerHeight:1080,devicePixelRatio:1},
    navigator:{userAgent:'test',hardwareConcurrency:8},
    document:scene,performance:{now:()=>clock,timeOrigin:99},
    requestAnimationFrame(fn){callbacks.set(++handle,fn);return handle},
    cancelAnimationFrame(id){callbacks.delete(id)}
  })
  let state,clock=0
  context.window.inspectVoyage=()=>{inspect++;return state}
  const page={
    async evaluate(f,p){
      ipc++
      context.input=p
      return vm.runInContext('('+f.toString()+')(input)',context)
    },
    context(){return {browser:()=>({version:()=>'1.0'})}}
  }
  return {page,context,
    send(t,n,changes={}){
      clock=t+1.7
      state=Object.freeze({n,s:n/10,x:1,a:0,v:5,yaw:0,pitch:0,cam:false,hits:0,rescues:0,horns:0,
        route:1,playing:true,done:false,screen:[1600,900],...changes})
      const list=callbacks
      callbacks=new Map()
      for(const fn of list.values())fn(t)
    },
    hidden(flag){scene.hidden=flag;visibility()},
    status(){return {gpu,ipc,inspect,pending:callbacks.size,listener:!!visibility}}
  }
}

test('No per-frame bridge or WebGL query. Menu, intro and ticket wait do not enter active measurement',async()=>{
  const t=mockPage()
  await start(t.page)
  t.send(20,-1,{playing:false})
  t.send(40,-1)
  t.send(80,0)
  t.send(90,0)
  t.send(130,2,{cam:true})
  t.send(240,4,{cam:true,done:true,playing:false})
  t.send(2800,4,{done:true,playing:false})
  assert.deepEqual(t.status(),{gpu:0,ipc:1,inspect:6,pending:0,listener:true})
  const r=await stop(t.page)
  assert.equal(r.reason,'done')
  assert.equal(r.callbacks,4)
  assert.equal(r.frames,3)
  assert.equal(r.over25,2)
  assert.equal(r.over50,1)
  assert.equal(r.unchangedTicks,1)
  assert.equal(r.worst[0].done,true)
  assert.equal(r.worst[0].ms,110)
  assert.equal(r.worst[0].callbackLagMs,1.7)
  assert.equal(r.worst[0].previous.cam,true)
  assert.equal(r.byCamera.cabin.frames,2)
  assert.equal(r.hardware.renderer,'GPU')
  assert.deepEqual(r.screen,[1600,900])
  assert.deepEqual(t.status(),{gpu:1,ipc:2,inspect:6,pending:0,listener:false})
})

test('Block boundaries preserve the last row and chronological output in long sessions',async()=>{
  const t=mockPage()
  await start(t.page)
  for(let i=0;i<18433;i++){
    t.send(i*16.667+(i>=2048?329.7:0),i,{cam:i>=2048})
  }
  assert.equal(t.status().ipc,1)
  assert.equal(t.status().inspect,18433)
  const r=await stop(t.page)
  assert.equal(r.reason,'manual')
  assert.equal(r.worst[0].index,2048)
  assert.equal(r.worst[0].ms,346.367)
  assert.equal(r.worst[0].previous.cam,false)
  assert.equal(r.worst[0].cam,true)
  assert.equal(r.callbacks,18433)
  assert.equal(r.end.n,18432)
  assert.equal(r.end.s,1843.2)
  assert.equal(r.over50,1)
  assert.equal(r.worst30.p95,16.667)
  assert.equal(t.status().pending,0)
})

test('Pause and hide exclusion do not conceal long visible foreground stalls',async()=>{
  const t=mockPage()
  await start(t.page,{includeIntro:true})
  t.send(20,-1)
  t.send(40,0)
  t.send(50,1,{playing:false})
  t.send(500,1)
  t.send(520,2)
  t.hidden(true)
  t.hidden(false)
  t.send(5500,2)
  t.send(5670,10)
  const r=await stop(t.page)
  assert.equal(r.start.n,-1)
  assert.equal(r.segments,3)
  assert.equal(r.longestMs,170)
  assert.equal(r.elapsed,.21)
  assert.equal(r.wallSpan,5.65)
})

test('Repeated calls are guarded. A stopped page can be used again',async()=>{
  const t=mockPage()
  await start(t.page)
  await assert.rejects(start(t.page),/already running/)
  await stop(t.page)
  await assert.rejects(stop(t.page),/not running/)
  await start(t.page)
  t.send(500,0)
  assert.equal((await stop(t.page)).callbacks,1)
  delete t.context.window.inspectVoyage
  await assert.rejects(start(t.page),/ready production/)
})

test('A detached observer reports a failed sample rather than a misleading partial pass',async()=>{
  const t=mockPage()
  await start(t.page)
  t.send(20,1)
  t.context.window.inspectVoyage=()=>{throw Error('Closed game')}
  t.send(50,2)
  await assert.rejects(stop(t.page),/Closed game/)
  assert.equal(t.status().pending,0)
})
