import fs from 'node:fs'
import * as trace from './trace/index.mjs'
const record=!!process.env.MOUSE_TAKE, timed=!!process.env.TRACE
const w=Number(process.env.WIDTH||1920)
import {chrome,gpu} from './browser.mjs'
import {navigate} from './drill'
import {center} from '../src/route'
import assert from 'node:assert/strict'
const [root='qa/r4/a',route='inner',query='']=process.argv.slice(2)
const outer=route==='outer',times:number[]=[],details:any[]=[],screens:any[]=[],errors:string[]=[]
const keys=outer?['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','r','c']:['w','s','a','d','Space','r','c']
const b=await chrome()
fs.mkdirSync(root,{recursive:true})
const url=process.env.URL||'http://127.0.0.1:4176/'
const start=performance.now()
let hardware:unknown
try{
 const p=await b.newPage({viewport:{width:w,height:w*9/16}})
 p.on('pageerror',(e:any)=>errors.push(String(e)))
 p.on('console',(m:any)=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(url+'?test&'+query)
 await p.waitForFunction(()=>window.inspectVoyage!==undefined)
 hardware=await gpu(p)
 if(timed)await trace.start(p,{includeIntro:!!process.env.INTRO})
 await p.locator(process.env.INTRO?'#start':'#fast').click()
 await p.waitForFunction(()=>window.inspectVoyage().n>0,null,{timeout:28000})
 const helm=performance.now()
 const shots=[18,90,233,318,372,417,471,507,569,632,794,836,870,985,1065,1135,1230,1320,1409,1490,1570,1622,1656,1668,1706,1802,1960,2067]
 const events=new Set<string>()
 let last=0,mask=0,cap=0,ended=false,miss=0
 async function photo(name:string,g:any){
  if((timed||record)&&name!=='ticket')return
  if(events.has(name))return
  events.add(name)
  screens.push({name,n:g.n,s:g.s,a:g.a,v:g.v})
  await p.screenshot({path:root+'/'+String(cap++).padStart(2,'0')+'-'+name+'.jpg',quality:89})
 }
 let dragging=false,completedDrag=false,drag=0
 const ease=(s:number)=>.5-.5*Math.cos(Math.min(1,Math.max(0,s))*Math.PI)
 for(let j=0;j<4000;j++){
  const g=await p.evaluate(async n=>{
   let x=window.inspectVoyage()
   for(let k=0;x.n<n&&x.playing&&!x.done&&k<25;k++){
    await new Promise(requestAnimationFrame)
    x=window.inspectVoyage()
   }
   return x
  },last+7)
  if(!g.playing&&!g.done)throw Error('paused '+g.n)
  if(g.n<=last)miss++
  if(miss>3||g.n>60*355)throw Error('no progress '+g.s)
  times.push(g.n-last);last=g.n
  let k0=navigate(g,outer,!!process.env.ROUGH,!!process.env.SOFT)
  if(process.env.DELAYED&&g.arrival>=0&&g.n/60-g.arrival<9.35)k0=0
  if(process.env.EARLY&&g.n>235&&g.n<252)k0|=16
  if(process.env.RECOVER&&g.mother>0&&g.n/60-g.mother>4.2&&g.rescues===0)k0|=32
  const k=k0|((g.s>61&&g.s<186||g.s>586&&g.s<695||g.s>949&&g.s<1032)!==g.cam?64:0)
  for(let i=0;i<keys.length;i++){
   const bit=1<<i
   if((bit&k)!==(bit&mask))await p.keyboard[k&bit?'down':'up'](keys[i])
  }
  mask=k
  if(record&&!completedDrag&&g.s>=454){
   if(!dragging){await p.mouse.move(w*.5,w*.32);await p.mouse.down();dragging=true}
   const next=ease((g.s-454)/34)*(1-ease((g.s-520)/40))
   if(next!==drag)await p.mouse.move(w*.5+Math.round(44*next),w*.32-Math.round(34*next))
   drag=next
   if(g.s>561){await p.mouse.up();completedDrag=true}
  }
  const d=g.x-center(g.s,g.route===2)
  if(j%90===0||g.done)console.log(g.n,'s',g.s.toFixed(1),'x',g.x.toFixed(1),g.hits,g.rescues,g.route,Math.round((performance.now()-start)/1000))
  details.push([g.n,g.s,g.x,g.a,g.r,g.v,g.boost,d,g.hits,g.horns,g.route,g.cam,k,g.quality,g.recoil])
  if(g.done){
    if(timed)await trace.stop(p,root)
    await p.evaluate(()=>Promise.all(document.getAnimations().map(a=>a.finished)))
    await photo('ticket',g)
    const tape=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('son-vapur-replay')).map(k=>JSON.parse(localStorage.getItem(k)!)).at(-1))
    fs.writeFileSync(root+'/keys.json',JSON.stringify(tape))
    assert.equal(tape.keys.length,g.n)
    ended=true;break
  }
  if(process.env.EARLY&&g.n>=243&&g.n<267)await photo('early',g)
  else if(g.recoil>0&&g.n/60-g.recoil<2.4)await photo('bounce'+Math.floor((g.n/60-g.recoil)*5),g)
  else if(g.child>=0&&g.n/60-g.child<5)await photo('reply'+Math.floor(g.n/60-g.child),g)
  else if(g.s>shots[0])await photo('s'+shots.shift(),g)
  else if(g.mother>=0)await photo('mother'+Math.floor(g.n/60-g.mother),g)
  else if(g.arrival>=0&&g.n/60-g.arrival<10)await photo('pier'+Math.floor(g.n/60-g.arrival),g)
  else if(g.hits)await photo('hit'+g.hits,g)
 }
 assert.ok(ended)
 assert.equal(details.at(-1)[10],outer?2:1)
 assert.ok(!errors.length)
 console.log('completed in',(performance.now()-helm)/1000,'s with',events.size,'stills')
 // On a full trace the clock has already stopped and the ticket has been
 // saved. Check the next trip from the actual button and the local replay.
 if(timed){
   const next=await p.locator('#start').textContent()
   assert.equal(next,outer?'Kemerli hattı dene':'Dış hattı dene')
   await p.keyboard.press('Enter')
   await p.waitForFunction(()=>window.inspectVoyage().playing&&window.inspectVoyage().n>=2)
   const fresh=await p.evaluate(()=>window.inspectVoyage())
   assert.ok(!fresh.replay&&!fresh.done&&fresh.route===0&&fresh.hits===0&&fresh.rescues===0)
   await p.keyboard.press('Escape')
   await p.reload()
   await p.waitForFunction(()=>window.inspectVoyage!==undefined)
   await p.keyboard.press('p')
   await p.waitForFunction(()=>window.inspectVoyage().replay&&window.inspectVoyage().s>1)
   const playback=await p.evaluate(()=>window.inspectVoyage())
   assert.ok(playback.playing&&playback.replay&&playback.ctx==='running')
   await p.screenshot({path:root+'/replay.jpg',quality:91})
   fs.writeFileSync(root+'/after-ticket.json',JSON.stringify({next,fresh,playback},null,2))
   assert.deepEqual(errors,[])
   console.log('Ticket, Enter, fresh page and saved replay OK')
 }
}finally{
 fs.writeFileSync(root+'/data.json',JSON.stringify({route,query,hardware,w,record,timed,times,screens,errors,details}))
 await b.close()
}
