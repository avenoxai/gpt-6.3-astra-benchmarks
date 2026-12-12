import {build} from 'esbuild';
import fs from 'node:fs';
import {chromium} from 'playwright-core';
import {serve} from './serve.mjs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const [mode='review',times='0,1,2,3,4,5',name='demo',fpsIn='30']=process.argv.slice(2), film=mode==='film',fps=+fpsIn;
const width=+(process.env.WIDTH||(film?1920:800)),height=Math.round(width*9/16);
const timesArray=times.split(',').map(Number), [a,b]=timesArray, total=(b-a)*fps;
const {outputFiles}=await build({entryPoints:['main.js'],bundle:true,minify:true,write:false,format:'iife',define:{WIDTH:String(width),HEIGHT:String(height),NAA:String(+(process.env.AA||4))}});
const html='<!DOCTYPE html><html><head><meta charset="utf-8"><title>Punch</title><link rel="icon" href="data:,"><style>body{margin:0;background:#080916;display:grid;place-items:center;min-height:100vh}canvas{display:block;max-width:100vw;max-height:100vh;object-fit:contain}</style></head><body><script>'+outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
if(mode==='bundle'){
 fs.writeFileSync('Punch.html',html.replace('</body>','<audio src="data:audio/mp4;base64,'+fs.readFileSync('takes/music.m4a').toString('base64')+'"></audio><script>const track=document.querySelector("audio");let on=false;function step(){draw(track.currentTime);if(!track.paused)requestAnimationFrame(step);else on=false}function play(){if(!track.paused)track.pause();else{if(track.ended)track.currentTime=0;track.play();if(!on){on=true;step()}}}window.onclick=play;window.onkeydown=e=>{if(e.code==="Space")play()};draw(0);</script></body>')); process.exit();
}
fs.writeFileSync('review/'+name+'.html',html);
let encoder,finish,idx=0;
if(film){
 encoder=spawn('ffmpeg',['-nostdin','-v','error','-n','-f','image2pipe','-c:v','mjpeg','-threads','2','-framerate',String(fps),'-i','pipe:0','-vf','scale=in_color_matrix=bt601:in_range=full:out_range=tv:out_color_matrix=bt709:flags=bilinear+accurate_rnd+full_chroma_int,format=yuv420p','-vcodec','libx264','-preset','fast','-crf','14','-threads','8','-g',String(2*fps),'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-an','takes/'+name+'.mp4'],{stdio:['pipe','ignore','inherit']});
 finish=once(encoder,'close');
}
const {srv,url}=await serve(0,async(req,res,path)=>{
 if(!film||path!=='/frame/'+idx||req.headers.origin!==url.slice(0,-1)||+req.headers['content-length']>width*height*4){res.writeHead(400);res.end();return}
 let bufs=[];for await(let chunk of req)bufs.push(chunk);if(!encoder.stdin.write(Buffer.concat(bufs)))await once(encoder.stdin,'drain');
 idx++;res.end('ok');
});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-webgl']});
try{
 const p=await browser.newPage({viewport:{width,height}});let errors=[];
 p.on('pageerror',e=>{console.log(e.message,e.stack);errors.push(e.message)});p.on('console',m=>{console.log(m.type(),m.text().slice(0,1600));if(m.type()==='error')errors.push(m.text())});
 await p.route(url,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:html}));
 await p.goto(url);if(errors.length)throw Error(errors[0]);
 const start=performance.now();
 if(!film){
 for(let t of timesArray){
 const data=await p.evaluate(t=>{draw(t);return document.querySelector('canvas').toDataURL('image/jpeg',.96)},t);
 fs.writeFileSync('review/'+name+t+'.jpg',Buffer.from(data.split(',')[1],'base64'));console.log(t,Math.round(performance.now()-start));
 }
 }else{
 await p.evaluate(({width,height,a,fps})=>{
 const gl=document.querySelector('canvas').getContext('webgl2'),data=new Uint8Array(width*height*4);
 console.log(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL));
 window.record=async(start,end)=>{let last;
 for(let i=start;i<end;i++){
 draw(a+i/fps);const im=await new Promise(ok=>gl.canvas.toBlob(ok,'image/jpeg',.985));
 if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('GPU failure '+i);
 if(last&&!(await last).ok)throw Error('Output rejected');
 last=fetch('/frame/'+i,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:im})
 }if(!(await last).ok)throw Error('Output error');}
 },{width,height,a,fps});
 for(let i=0;i<total;i+=fps){let end=Math.min(total,i+fps);await p.evaluate(([i,end])=>record(i,end),[i,end]);if(idx!==end||errors.length)throw Error(errors.join(' ')||'Frames');console.log(idx+'/'+total,((performance.now()-start)/1000).toFixed(2)+'s')}
 }
}finally{srv.close();await browser.close();if(encoder){encoder.stdin.end();if((await finish)[0])throw Error('Encode failed')}}
