import {browserRun,load,local,health,nap} from './browser.mjs';
import fs from 'node:fs';
let times=process.argv.slice(2).map(Number);if(!times.length)times=[0,1.8,2.8,4.5,5.65,6.8,8.8,10.35,11.85,12.34,13.85,16.4,17.95,19.13,20.37,21.3,22.6,24,25.9,27,28.3,29.25,30.36,31,32.5,33.5,35.5,37.3,38.3,39.99];
await browserRun(async pg=>{
 await load(pg);
 for(let i=0;i<times.length;i+=12){
 let batch=times.slice(i,i+12);
 await pg.evaluate(n=>{window.sheet=document.createElement('canvas');sheet.width=3*480;sheet.height=Math.ceil(n/3)*270;window.pen=sheet.getContext('2d')},batch.length)
 for(let j=0;j<batch.length;j++){await health();await pg.evaluate(([j,t])=>{window.shot(t);let x=j%3*480,y=Math.floor(j/3)*270;pen.drawImage(document.querySelector('canvas'),x,y,480,270);pen.fillStyle='white';pen.font='12px monospace';pen.fillText(t,x+6,y+18)},[j,batch[j]])}
 let b=await pg.evaluate(()=>sheet.toDataURL('image/jpeg',.94).split(',')[1]);fs.writeFileSync('check'+i+'.jpg',Buffer.from(b,'base64'));console.log('checked',batch);
 }
 if(process.env.UI){await load(pg,local);await nap(400);await pg.screenshot({path:'ui.png'});await pg.selectOption('#jump','f7');await nap(280);await pg.screenshot({path:'saturn.png'});await pg.selectOption('#jump','t40');await pg.click('#rev');await nap(450);let back=await pg.evaluate(()=>window.stat());console.log(back);await pg.click('#play');await pg.click('#reset');await pg.click('#play');await nap(410);let out=await pg.evaluate(()=>window.stat());console.log(out);if(!(out.T0>0&&out.dir==1&&back.T0<40&&back.dir==-1))throw Error('UI failed')}
});
if(process.env.UI)await (await import('./mix.mjs')).mix()
