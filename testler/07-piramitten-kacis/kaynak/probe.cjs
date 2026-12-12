const {chromium}=require('playwright-core'),fs=require('fs');
const boot=async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--no-first-run']})
let page=await browser.newPage({viewport:{width:1920,height:1080}})
page.on('console',msg=>{if(!msg.text().includes('ReadPixels'))console.log(msg.text().slice(0,2400))})
page.on('pageerror',e=>console.error(e.stack));
await page.goto(require('url').pathToFileURL(process.cwd()+'/Piramidin Kalbi.html').href+'?capture')
if(!await page.evaluate(()=>window.ready))throw Error("not ready")
return {browser,page}
}
module.exports=boot
if(require.main===module)(async()=>{
let {browser,page}=await boot();
for(let t of process.argv.slice(2)){
 const res=await page.evaluate(f=>{let r=window.run;r.seek(f);let c=r.gl.domElement,prev=document.createElement('canvas');prev.width=960;prev.height=540;prev.getContext('2d').drawImage(c,0,0,960,540);return [prev.toDataURL('image/jpeg',.95),r.gl.info.render.calls,r.state().s]},Math.round(+t*60))
 fs.writeFileSync('p'+t+'.jpg',Buffer.from(res[0].split(',')[1],'base64'));console.log(t,res[1],res[2])
}
await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
