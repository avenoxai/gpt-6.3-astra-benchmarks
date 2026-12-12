import fs from 'node:fs';
import {chromium} from 'playwright-core';
import {serve,root} from './server.mjs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
process.chdir(root);
const [mode='preview',list='0,2.5,5,8,10.5,12.5,14,17,19.9',size='960']=process.argv.slice(2);
let W=mode==='film'?1920:Number(size),H=W*9/16;
const server=await serve();
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-webgl','--enable-gpu-rasterization','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const url='http://127.0.0.1:'+server.address().port+'/';
  let page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
  let errors=[];
  page.on('pageerror',err=>{errors.push(err);console.error(err)});
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());if(msg.type()!=='debug')console.log(msg.text().slice(0,1600))});
  await page.goto(url+(mode==='test'?'':'?film&w='+W+'&h='+H));
  await page.waitForFunction(()=>window.READY,null,{timeout:60000});
  console.log(await page.evaluate(()=>{let gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}));
  const check=()=>{if(errors.length)throw new Error(errors.join('\n'))};
  if(mode==='preview'){
    for(const t of list.split(',')){
      let i=Math.min(1199,Math.round(t*60));const start=Date.now();
      const data=await page.evaluate(i=>{window.frame(i);return document.querySelector('canvas').toDataURL().split(',')[1]},i);
      check();fs.writeFileSync('checks/f'+i+'.png',Buffer.from(data,'base64'));console.log(i,Date.now()-start)
    }
  }else if(mode==='test'){
    await page.mouse.move(W*.724,H*.373);await page.waitForTimeout(550);
    console.log('at rest',await page.evaluate(()=>window.state));
    await page.mouse.click(W*.724,H*.373);await page.waitForFunction(()=>window.state.rise>.95);
    console.log('activated',await page.evaluate(()=>window.state));
    await page.screenshot({path:'checks/interactive.png'});check()
  }else if(mode==='film'){
    await capture(page,check)
  }
}finally{
  if(browser)await browser.close();server.close()
}

// Only the WebGL canvas crosses the capture boundary. No desktop screenshots.
async function capture(page,check){
  fs.mkdirSync('frames',{recursive:true});
  const log=fs.createWriteStream('frames/timeline.csv');
  log.write('index,timeSeconds,bytes,actionSeconds\n');
  const start=Date.now();
  const expected=1200;
  let total=0;
  try{
    for(let i=0;i<expected;i++){
      const {a,png}=await page.evaluate(i=>{
        const {a}=window.frame(i),canvas=document.querySelector('canvas');
        if(canvas.width!==1920||canvas.height!==1080||canvas.getContext('webgl2').isContextLost())throw Error('Canvas failure');
        return {a,png:canvas.toDataURL('image/png').split(',')[1]}
      },i);
      check();
      const data=Buffer.from(png,'base64');
      if(data.length<16000||data.readUInt32BE(16)!==1920||data.readUInt32BE(20)!==1080)throw Error('Invalid frame '+i);
      const file='frames/'+String(i).padStart(4,'0')+'.png';
      fs.writeFileSync(file,data);total+=data.length;
      log.write([i,(i/60).toFixed(10),data.length,a.toFixed(10)].join(',')+'\n');
      if(!(i%100)||i===1199)console.log('frame',i,'seconds',((Date.now()-start)/1000).toFixed(2),'MB',Math.round(total/1e6));
    }
    check();
    fs.writeFileSync('frames/manifest.json',JSON.stringify({width:W,height:H,step:'1/60',frames:expected,trigger:270,bytes:total},null,2));
  }finally{log.end()}
}
