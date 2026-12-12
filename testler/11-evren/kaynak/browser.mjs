import {chromium} from 'playwright-core';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export const file=resolve('../outputs/Evren.html');
export const local=pathToFileURL(file).href;
export const nap=ms=>new Promise(res=>setTimeout(res,ms));
export async function health(){
 let h=JSON.parse(fs.readFileSync('health.json'));
 while(h.disk<5.05||h.pressure>2){await nap(3000);h=JSON.parse(fs.readFileSync('health.json'))}
 await nap(h.delay)
}
export async function browserRun(f,w=960,h=540){
 let br=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--disable-dev-shm-usage','--no-first-run','--disable-background-networking','--disable-component-update','--mute-audio']});
 try{
 let page=await br.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.error(m.text().slice(0,2500))});page.on('pageerror',e=>console.error(e.message.slice(0,2000)));
 await f(page);
 }finally{await br.close()}
}
export async function load(pg,url=local+'#film'){
 await pg.goto(url,{waitUntil:'load',timeout:65000});await pg.waitForFunction(()=>window.ready,null,{timeout:60000});console.log(await pg.evaluate(()=>{let gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
}
