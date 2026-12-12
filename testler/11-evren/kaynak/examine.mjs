import {browserRun,load,local,health,nap} from './browser.mjs';
import fs from 'node:fs';
await browserRun(async pg=>{
 let errors=[];pg.on('pageerror',e=>errors.push(e.message));
 await load(pg,local);
 await pg.click('#audio');await pg.click('#play');await nap(360);await pg.click('#play');
 await pg.click('#compare');await pg.selectOption('#lhs','5');console.log('comparison',await pg.innerText('#ratio'));await pg.keyboard.press('Escape');
 await pg.selectOption('#jump','t19.4');await nap(230);
 await pg.mouse.dblclick(640,360);await nap(290);console.log('approach',await pg.evaluate(()=>stat()));
 await pg.click('#reset');await pg.selectOption('#jump','f6');await nap(100);
 await pg.dispatchEvent('#bar','input');await pg.mouse.move(640,360);await pg.mouse.wheel(0,90);await nap(140);
 await pg.click('#mode');await pg.click('#reset');console.log('reset',await pg.evaluate(()=>stat()));
 if(errors.length)throw Error(errors.join(' '));
},1280,720)
