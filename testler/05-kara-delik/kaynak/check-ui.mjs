import puppeteer from 'puppeteer-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
const browser=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,userDataDir:process.cwd()+'/chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist','--disable-background-networking','--disable-sync','--disk-cache-size=10485760'],protocolTimeout:120000})
try{
const p=await browser.newPage(),err=[]
await p.setViewport({width:1280,height:720})
p.on('console',m=>{console.log(m.text().slice(0,240));if(m.type()==='error')err.push(m.text().slice(0,120))})
p.on('pageerror',e=>err.push(String(e)))
await p.setOfflineMode(true)
await p.evaluateOnNewDocument(()=>{
 const Orig=window.Audio
 window.Audio=class extends Orig{constructor(...x){super(...x);window.testAudio=this}}
})
await p.goto(pathToFileURL(process.argv[2]||'Sinir.html').href,{timeout:90000})
await p.waitForSelector('body.ready',{timeout:45000})
const snap=async name=>p.screenshot({path:name+'.jpg',type:'jpeg',quality:93})
const state=async()=>p.evaluate(()=>Object.fromEntries(['time','yaw','tilt'].map(v=>[v,+document.getElementById(v).value]).concat([
 ['playing',document.body.classList.contains('playing')],['audio',window.testAudio.currentTime],['paused',window.testAudio.paused],['muted',window.testAudio.muted],['length',window.testAudio.duration],['width',document.body.scrollWidth]
])))
const set=async(id,x)=>{await p.$eval('#'+id,(e,x)=>{e.value=x;e.dispatchEvent(new Event('input'))},x);await sleep(150)}
const clickRange=async(id,x)=>{const b=await (await p.$('#'+id)).boundingBox();await p.mouse.click(b.x+x*b.width,b.y+b.height*.5);await sleep(240)}
console.log('loaded',await state())
await snap('ui')
await p.click('#play')
await p.waitForFunction('window.testAudio.currentTime > .8',{timeout:15000})
const running=await state()
console.log('running',running)
assert(running.playing && !running.paused && Math.abs(running.length-40)<.05 && Math.abs(running.audio-running.time)<.3)
await p.keyboard.press('Space');await sleep(120)
let a=await state();await sleep(430);let b=await state()
assert(a.time===b.time&&a.paused&&!a.playing);console.log('paused',a.time)
await clickRange('time',.584);a=await state()
assert(a.time>22&&a.time<25)
await snap('ui2')
await p.mouse.move(630,310);await p.mouse.down();await p.mouse.move(780,490,{steps:5});await p.mouse.up();await sleep(150)
b=await state();console.log('drag',a,b)
assert(Math.abs(a.yaw-b.yaw)>12&&Math.abs(a.tilt-b.tilt)>10)
await clickRange('yaw',.83);await clickRange('tilt',.43);b=await state()
assert(b.yaw>80&&b.tilt<50&&b.tilt>28)
await p.click('#reset');await sleep(150);b=await state()
assert(Math.abs(a.yaw-b.yaw)<.15&&Math.abs(a.tilt-b.tilt)<.15)
await p.click('#sound');assert((await state()).muted)
await p.keyboard.press('m');assert(!(await state()).muted)
await p.keyboard.press('h');assert(await p.evaluate(()=>document.body.classList.contains('quiet')))
await p.keyboard.press('h');await p.keyboard.press('f');await sleep(240)
assert(await p.evaluate(()=>!!document.fullscreenElement));await p.keyboard.press('f');await sleep(200)
await set('time',39.15)
await p.click('#play');await sleep(1400);console.log('finish check',await state());await p.waitForFunction('!document.body.classList.contains("playing")&&testAudio.ended',{timeout:15000})
console.log('end',await state());assert((await state()).time===40)
await p.click('#play');await sleep(550);b=await state()
assert(b.time<3&&b.time>.1&&b.playing)
await p.click('#play')
await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true})
await sleep(600);await snap('narrow')
assert(await p.evaluate(()=>document.body.scrollWidth===innerWidth))
assert.deepEqual(err,[])
console.log('PASS offline, play, time, pause, orbit, tilt, drag, reset, audio, fullscreen, replay, narrow layout')
}finally{await browser.close()}
