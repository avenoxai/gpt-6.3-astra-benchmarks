import {chrome} from './browser.mjs'
import fs from 'node:fs'
import {createInterface} from 'node:readline'
import {execFileSync} from 'node:child_process'
import {state,step} from '../src/sim'
import {stem} from './mix.mts'
const [dest='qa/r5/blind',source='qa/r4/lab-g/tide-inner-8.json']=process.argv.slice(2)
const tags=Object.entries({w:1,s:2,a:4,d:8,h:16,r:32,c:64})
// The pilot sees only a view through the windows or over the stern, with
// no textual hint, speed, debug input, minimap, heading or position readout.
const b=await chrome()
const p=await b.newPage({viewport:{width:1024,height:576}})
const errors=[],actions=[],keys=[]
fs.mkdirSync(dest,{recursive:true})
try{
 p.on('pageerror',e=>errors.push(e.message))
 const g=state()
 for(const k of stem(source)){
  if(g.s>=1070)break
  step(g,k);keys.push(k)
 }
 const first=keys.length
 await p.goto('http://127.0.0.1:4176/?qa')
 await p.waitForFunction(()=>!!window.sv)
 await p.evaluate(keys=>{
  const a=window.sv
  a.advance(keys.slice(0,keys.length-300))
  window.ambient=[]
  for(const k of keys.slice(-300)){
   a.advance([k]);window.ambient.push(a.audioFrame(a.get()))
  }
 },keys)
 let i=0
 async function advance(line:string){
  const controls=[]
  if(line)for(const term of line.trim().split(/ +/)){
   const [_,cmd,duration]=term.match(/^([wsadhcrx]*)([0-9.]+)$/)||[]
   if(!duration)throw Error('invalid control '+term)
   let k=tags.reduce((out,[name,mask])=>cmd.includes(name)?out|mask:out,0)
   for(let n=0;n<Math.round(Number(duration)*60);n++){
    controls.push(n===0?k:k&15)
   }
  }
  keys.push(...controls)
  const info=await p.evaluate(async keys=>{
   const a=window.sv,events=window.ambient
   for(const k of keys){
    a.advance([k]);events.push(a.audioFrame(a.get()))
   }
   a.draw()
   const still=document.querySelector('#world').toDataURL('image/jpeg',.95)
   const context=new OfflineAudioContext(2,events.length*800,48000)
   const sound=new a.Sound(context)
   events.forEach((f,n)=>sound.tick(n/60,f))
   const player=await context.startRendering(),l=player.getChannelData(0),r=player.getChannelData(1)
   const start=(events.length-(keys.length||180))*800
   const data=new Int16Array((l.length-start)*2)
   for(let i=start;i<l.length;i++){
    data[2*(i-start)]=Math.round(32767*l[i])
    data[2*(i-start)+1]=Math.round(32767*r[i])
   }
   window.ambient=events.slice(-320)
   const u=new Uint8Array(data.buffer)
   let s=''
   for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192))
   return {still,bytes:btoa(s)}
  },controls)
  const name=String(i++).padStart(3,'0')
  fs.writeFileSync(dest+'/'+name+'.jpg',Buffer.from(info.still.split(',')[1],'base64'))
  execFileSync('ffmpeg',['-loglevel','error','-y','-f','s16le','-ar','48000','-ac','2','-i','pipe:0','-b:a','160k',dest+'/'+name+'.mp3'],{input:Buffer.from(info.bytes,'base64')})
  actions.push({name,line,n:keys.length})
  fs.writeFileSync(dest+'/keys.json',JSON.stringify({version:3,keys,view:[],first,actions,errors}))
  console.log('VIEW '+name)
 }
 await advance('')
 for await(const line of createInterface({input:process.stdin,terminal:false})){
  if(line==='end')break
  await advance(line)
 }
}finally{await b.close()}
