import {chromium} from 'playwright-core';
import fs from 'node:fs';
import {serve} from './serve.mjs';
const mode=process.argv[2]||'preview',size=+(process.argv[4]||(mode==='film'?1920:960));
const isFilm=mode==='film';
const count=1200,bytes=1920*1080*4;
const take=isFilm?fs.mkdtempSync('frames/shot-'):null;
const raw=isFilm?fs.openSync(take+'/frames.rgba','wx'):null;
let index=0;
if(isFilm)console.log(take);
const {srv,url}=await serve(0,isFilm?async (req,res,route)=>{
 if(route!=='/frame/'+index||+req.headers['content-length']!==bytes||req.headers.origin!==url.slice(0,-1)||req.headers['content-type']!=='application/octet-stream'){res.writeHead(400);res.end();return}
 let chunks=[];for await(const chunk of req)chunks.push(chunk);
 let data=Buffer.concat(chunks);
 if(data.length!==bytes)throw Error('Short read');
 for(let at=0;at<bytes;)at+=fs.writeSync(raw,data,at,bytes-at,null);
 index++;
 res.end('ok')
}:null);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-webgl']});
try{
 const page=await browser.newPage({viewport:{width:size,height:Math.round(size*9/16)},deviceScaleFactor:1});
 let errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e)});page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,1600));if(m.type()==='error')errors.push(m.text())});
 await page.goto(process.env.OFFLINE ? new URL("./The Infinite Room.html",import.meta.url).href : url+(mode==='test'?'':'?capture&samples='+(process.env.LENS_SAMPLES||8)));
 await page.waitForFunction(()=>window.ready||window.failure,null,{timeout:60000});
 const error=await page.evaluate(()=>window.failure);if(error||errors.length)throw Error(error||errors[0]);
 if(isFilm){
  if(size!==1920)throw Error('Film must be full size');
  const start=Date.now();
  const setup=await page.evaluate(async()=>{
   await document.fonts.ready;
   const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2');
   if(canvas.width!==1920||canvas.height!==1080)throw Error('Raster changed');
   const data=new Uint8Array(canvas.width*canvas.height*4);
   window.record=async (start,stop)=>{
    for(let i=start;i<stop;i++){
     window.drawFrame(i);
     gl.readPixels(0,0,1920,1080,gl.RGBA,gl.UNSIGNED_BYTE,data);
     if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL error '+i);
     const response=await fetch('/frame/'+i,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:data});
     if(!response.ok)throw Error('Server rejected frame '+i)
    }
   };
   return {width:canvas.width,height:canvas.height,renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)};
  });
  console.log(setup);
  for(let j=0;j<count;j+=60){
   await page.evaluate(j=>window.record(j,j+60),j);
   if(index!==j+60||errors.length)throw Error(errors.join(' ')||'Frame count');
   console.log(index+'/'+count,'elapsed',Math.round((Date.now()-start)*.001)+'s')
  }
  fs.closeSync(raw);
  if(fs.statSync(take+'/frames.rgba').size!==bytes*count)throw Error('Wrong file size');
  fs.writeFileSync(take+'/capture.json',JSON.stringify({...setup,fps:60,frameCount:index,firstFrame:0,lastFrame:index-1,step:'1/60',format:'rgba bottom up',lensSamples:+(process.env.LENS_SAMPLES||8),elapsed:(Date.now()-start)/1000},null,2));
  fs.writeFileSync('tmp/latest',take);
 }else if(mode==='test'){
   const status=async name=>{const v=await page.evaluate(()=>window.currentView);console.log(name,v);return v};
   await page.waitForFunction(()=>window.currentView?.t>=.08);
   await page.keyboard.press('Space');
   await status('autopilot paused');
   await page.keyboard.down('w');await page.waitForFunction(()=>window.currentView?.level===1,null,{timeout:6500});await page.keyboard.up('w');await status('crossed to miniature');
   await page.keyboard.down('s');await page.waitForFunction(()=>window.currentView?.level===0,null,{timeout:6500});await page.keyboard.up('s');
   await status('returned to larger study');
   await page.mouse.move(120,280);await page.mouse.down();await page.mouse.move(960,278,{steps:10});await page.mouse.up();
   await page.waitForFunction(()=>window.currentView.yaw<-2.4);
   await page.keyboard.down('w');
   await page.waitForFunction(()=>window.currentView.night===true,null,{timeout:8500});
   await page.keyboard.up('w');await status('gravity reversal');
   await page.keyboard.press('r');await page.waitForFunction(()=>window.currentView.t>0);
   await status('replay');
   if(errors.length)throw Error(errors.join(' '));
 }else if(mode==='preview'){
 const times=(process.argv[3]||'0,2,3.5,5,6,8,10,11.5,13,14.5,16,18,19.983').split(',').map(Number);
 for(const t of times){
 let start=performance.now();
 const data=await page.evaluate(i=>{window.drawFrame(i);return document.querySelector('canvas').toDataURL('image/png')},Math.round(t*60));
 fs.writeFileSync('review/p'+t+'.png',Buffer.from(data.split(',')[1],'base64'));
 console.log(t,Math.round(performance.now()-start));
 }
 }
}finally{await browser.close();srv.close()}
