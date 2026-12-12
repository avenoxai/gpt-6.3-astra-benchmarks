import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--ignore-gpu-blocklist','--mute-audio']});
try {
 let p=await b.newPage({viewport:{width:1280,height:720},offline:true});
 let err=[];p.on('pageerror',e=>{err.push(e.message)});p.on('console',e=>{if(e.type()==='error')err.push(e.text())});
 await p.goto(new URL('Punch.html',import.meta.url).href);
 await p.mouse.click(450,220);
 await p.waitForFunction(()=>document.querySelector('audio').currentTime>.3,null,{timeout:6000});
 await p.keyboard.press('Space');
 let data=await p.evaluate(()=>{let a=document.querySelector('audio');let c=document.querySelector('canvas');let d=[];for(let t of [0,14,25,37,48,58]){draw(t);d.push(c.toDataURL('image/jpeg',.6).length)}return [a.duration,a.paused,d]});
 console.log('Offline',data,err);if(err.length||!data[1]||data[2].some(j=>j<10000))throw Error('HTML');
}finally {await b.close()}
