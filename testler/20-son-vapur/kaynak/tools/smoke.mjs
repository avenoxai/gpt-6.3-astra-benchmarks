import {chrome} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chrome()
try{
const p=await b.newPage(),errors=[]
p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto((process.env.URL||'http://127.0.0.1:5176/')+'?test')
await p.locator('#start').click()
await p.keyboard.down('w');await p.keyboard.press('Space',{delay:85});await p.keyboard.press('c',{delay:65})
await p.waitForFunction(()=>document.querySelector('#status').textContent.length>3)
await p.keyboard.up('w');await p.keyboard.press('Escape');await p.locator('#panel').waitFor()
console.log('pause',await p.locator('#report').textContent())
await p.keyboard.press('Enter');await p.locator('#panel').waitFor({state:'hidden'})
await p.setViewportSize({width:900,height:600});await p.waitForFunction(()=>document.querySelector('canvas').width===900)
await p.keyboard.press('r',{delay:75})
console.log('hud',await p.locator('#status').textContent(),'errors',errors);assert.equal(errors.length,0)
}finally{await b.close()}
