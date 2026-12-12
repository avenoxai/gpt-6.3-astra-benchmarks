const {chromium}=require(process.env.DEPS+'/playwright-core'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 let browser;
 try{
 browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-breakpad','--no-first-run','--disable-default-apps','--no-default-browser-check','--mute-audio','--disk-cache-size=1','--disable-gpu-shader-disk-cache','--use-angle=metal'],timeout:15000});
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:720},deviceScaleFactor:1});
 page.setDefaultTimeout(6400);
 const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message+' '+e.stack?.slice(0,400)));
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text().slice(0,2300))});
 page.on('request',r=>{if(!r.url().startsWith('file:'))external.push(r.url())});
 await page.addInitScript(()=>{window.stats={frames:0,hidden:0};let f0;function frame(t){stats.frames++;if(!f0)f0=t;stats.ms=t-f0;requestAnimationFrame(frame)}requestAnimationFrame(frame);
 window.addEventListener('visibilitychange',()=>{if(document.hidden)stats.hidden++});
 if(window.AudioContext){const AC=window.AudioContext;window.AudioContext=class extends AC{constructor(...params){super(...params);window.sound=this}}}
 });
 const capture=async filename=>{await page.screenshot({path:'work/'+filename+'.jpg',quality:94,type:'jpeg',timeout:4500})};
 const status=async name=>console.log(name,await page.evaluate(()=>{let $=id=>document.getElementById(id);return {n:$('speed').textContent,gear:$('gear').textContent,lap:$('timer').textContent,label:$('toast').textContent,pause:$('pause').style.display,sound:window.sound?.state,res:[$('view').width,$('view').height],...stats}}));
 try{
 const start=Date.now();
 await page.goto(pathToFileURL(path.resolve('outputs/27-Yagmurda-Gece.html')).href,{timeout:11000});
 await page.waitForFunction(()=>!document.querySelector('#wait'));
 await capture('start');await status('file');
 if(errors.some(x=>/shader error|referenceerror|typeerror|validate_status/i.test(x)))throw Error('display');
 const k=page.keyboard,wait=t=>page.waitForTimeout(t);
 await k.down('w');await wait(1100);await k.down('a');await wait(472);await k.up('a');await status('W+A');
 await capture('turn');await k.up('w');
 await k.down('ArrowUp');await k.down('ArrowRight');await wait(526);await k.up('ArrowRight');
 await k.press('c');await wait(340);await capture('driver');await status('arrows & C');
 await k.up('ArrowUp');await k.down('s');await wait(436);await k.up('s');await status('brake');
 await k.press('c');await wait(148);await capture('wide');
 await k.press('c');await k.press('r');await wait(128);await status('R');
 await k.down('ArrowDown');await wait(760);await k.up('ArrowDown');await status('reverse');
 await k.press('r');await k.press('p');await wait(95);await status('pause');
 await k.press('p');await k.press('m');await wait(120);await status('mute');await k.press('p');
 console.log('elapsed',Date.now()-start)
 }finally{console.log('network',external,'errors',errors.length,errors.slice(0,8))}
 }finally{if(browser)await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
