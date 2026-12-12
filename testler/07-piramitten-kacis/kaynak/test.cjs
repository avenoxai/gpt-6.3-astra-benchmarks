const {chromium}=require('playwright-core'),assert=require('assert'),path=require('path')
;(async()=>{
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
let tab=await browser.newPage({viewport:{width:800,height:450}}),errors=[]
tab.on('pageerror',e=>errors.push(e.message));tab.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
await tab.addInitScript(()=>{let cb,now=0;window.requestAnimationFrame=f=>{cb=f;return 1};window.advance=steps=>{for(let i=0;i<steps;i++)cb(now+=1000/60);let p=run.state();return [p.n,p.idx,p.x,p.y,p.fail,p.t,p.win,p.caught]};let O=AudioContext;window.AudioContext=class extends O{constructor(){super();window.audioTest=this}}})
await tab.goto(require('url').pathToFileURL(path.resolve(process.argv[2]||'Piramidin Kalbi.html')).href)
let step=async n=>{let state=await tab.evaluate(n=>window.advance(n),n);console.log(state);return state}
await step(8)
await tab.keyboard.down('w');await step(67)
assert((await step(1))[7])
await tab.keyboard.down('a');let left=await step(13);assert(left[2]<-.4);await tab.keyboard.up('a')
await step(55);await tab.keyboard.down('Space');let j=await step(11);assert(j[3]>.6&&j[1]===-1)
await tab.keyboard.up('Space');let b=await step(37);assert(b[1]===1)
await tab.keyboard.press('r');let restarted=await step(2);assert(restarted[0]<6)
let fail=await step(187);assert(fail[4]>0);let again=await step(25);assert(!again[4]&&again[5]<1)
await tab.keyboard.up('w');await tab.keyboard.press('p');let r=await step(178);assert(r[2]<-1&&r[3]>0)
await tab.keyboard.press('m')
console.log(await tab.evaluate(()=>[audioTest.state,run.gl.getContext().getError()]))
console.log(errors);assert(!errors.length)
}finally{await browser.close()}
})()
