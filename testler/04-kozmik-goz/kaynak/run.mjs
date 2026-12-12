import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { once } from 'node:events';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const [mode='live', input, resolution] = process.argv.slice(2);
const W = mode === 'film' ? 1920 : +(resolution || 1280), H = Math.round(W*9/16);
const mime={'.html':'text/html','.js':'text/javascript','.glsl':'text/plain'};
let expected=0, start=0;
const pad=i=>String(i).padStart(4,'0');
const srv=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  try {
    if(mode==='film' && req.method==='POST' && path==='/capture/'+expected){
      const chunks=[];
      for await(const chunk of req) chunks.push(chunk);
      const data=Buffer.concat(chunks);
      if(data.length!==W*H*4 || expected>=1200) throw Error('Incorrect frame');
      await writeFile('frames/'+pad(expected)+'.rgba',data);
      if (++expected%60===0) console.log(expected+'/1200',((performance.now()-start)/1000).toFixed(2)+' s');
      res.writeHead(200);res.end();return;
    }
    const p=path==='/'?'/index.html':path;
    if(!/^\/(index\.html|src\/[a-zA-Z0-9.-]+|node_modules\/three\/build\/three\.(core|module)\.js)$/.test(p))throw Error('path');
    const data=await readFile(join('.',p));
    res.writeHead(200,{'Content-Type':mime[extname(p)],'Cache-Control':'no-store'});res.end(data);
  }catch(e){res.writeHead(404);res.end(String(e));}
});
srv.listen(mode==='live'?+(input||4174):0,'127.0.0.1');
await once(srv,'listening');
let url='http://127.0.0.1:'+srv.address().port+'/';
if(mode==='live')console.log(url);
else {
  const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,
    args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=metal','--enable-gpu-rasterization','--disable-renderer-backgrounding','--disable-background-timer-throttling']});
  try{
    const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
    const errors=[];
    page.on('console',m=>{console.log(m.type(),m.text().slice(0,3500));if(m.type()==='error')errors.push(m.text());});
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
    if(input==='offline')url=pathToFileURL(join(process.cwd(),'The Universe Is Watching You.html')).href;
    await page.goto(url+(mode==='test'?'':'?manual'));
    await page.waitForFunction(()=>window.movie||window.failure,null,{timeout:60000});
    const failure=await page.evaluate(()=>window.failure);
    if(failure||errors.length)throw Error(failure||errors[0]);
    if(mode==='film'){
      await mkdir('frames',{recursive:true});
      start=performance.now();
      const log=await page.evaluate(async()=>{
        const gl=movie.gl, pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4), log=[];
        for(let i=0;i<1200;i++){
          const state=movie.frame(i);
          gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('GPU frame '+i);
          const r=await fetch('/capture/'+i,{method:'POST',body:pixels});
          if(!r.ok)throw Error(await r.text());
          log.push(state);
        }
        return log;
      });
      if(expected!==1200 || errors.length) throw Error('Incomplete capture');
      await writeFile('frames/timeline.json',JSON.stringify(log));
    } else if(mode==='test'){
      await page.waitForFunction(()=>movie.state().t>=12);
      for(const [x,y] of [[100,200],[1140,440],[640,360]]){
        await page.mouse.move(x,y);
        await page.waitForTimeout(620);
        const state=await page.evaluate(()=>movie.state());
        console.log('Pointer test',state);
        if(Math.abs(state.gaze[0]-(x/W*2-1)*0.40)>0.08)throw Error('tracking failed');
      }
      await page.mouse.click(640,360);
      await page.waitForFunction(()=>movie.state().blink>0.8);
      await page.waitForFunction(()=>movie.state().blink<0.01);
      await page.keyboard.press('r');
      await page.waitForFunction(()=>movie.state().t<1);
      console.log('Live gaze, blink and replay verified');
    }else{
      await mkdir('review',{recursive:true});
      for(const i of (input||'0,180,360,450,490,520,550,600,700,810,960,1199').split(',').map(Number)){
        const [b64,state]=await page.evaluate(i=>{
          const state=movie.frame(i);return [movie.gl.canvas.toDataURL('image/png').split(',')[1],state];
        },i);
        await writeFile('review/'+pad(i)+'.png',Buffer.from(b64,'base64'));
        console.log('Preview',i,state.h,state.gaze);
      }
    }
    if(errors.length)throw Error(errors[0]);
  }finally{await browser.close();srv.close()}
}
