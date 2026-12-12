import {chromium} from 'playwright-core'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {insignia} from '../../src/mark.ts'
import {makeCard} from './card.mjs'

// A deterministic in-memory canvas page. No server, source build, webcam,
// font lookup or network. The callback receives a complete native PNG.
export async function frames({variant='yaldiz',width=3840,indices=Array.from({length:120},(_,i)=>i),write}={}){
 const height=width*9/16
 assert(Number.isInteger(width)&&width>0&&Number.isInteger(height))
 assert(['yaldiz','yakamoz'].includes(variant))
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-background-timer-throttling']})
 const hashes=[]
 try{
  const page=await b.newPage({viewport:{width:800,height:450},offline:true})
  await page.addScriptTag({content:'window.makeCard='+makeCard.toString()})
  await page.evaluate(({svg,variant,width,height})=>{
   window.canvas=document.createElement('canvas')
   canvas.width=width;canvas.height=height
   window.draw=makeCard(canvas,svg,variant)
  },{svg:insignia(),variant,width,height})
  for(const n of indices){
   const data=await page.evaluate(n=>{
    window.draw(n)
    return canvas.toDataURL('image/png').split(',')[1]
   },n)
   const bytes=Buffer.from(data,'base64')
   assert.equal(bytes.readUInt32BE(16),width)
   assert.equal(bytes.readUInt32BE(20),height)
   const hash=createHash('sha256').update(bytes).digest('hex')
   hashes.push(hash)
   await write(n,bytes)
  }
 }finally{await b.close()}
 return {variant,width,height,fps:60,indices,hashes}
}
export async function renderTitle({variant='yaldiz',width=3840,dest='qa/title/'+variant,mode='mp4'}={}){
 assert(['mp4','png','sample','preview'].includes(mode))
 const directory=mode==='mp4'?path.dirname(dest):dest
 fs.mkdirSync(directory,{recursive:true})
 const indices=mode==='sample'?[4,12,28,46,68,119]:mode==='preview'?[67]:undefined
 let pipe,done
 if(mode==='mp4'){
  pipe=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','png','-framerate','60','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709,format=yuv420p','-vcodec','libx264','-threads','4','-preset','fast','-crf','14','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',dest+'.mp4'],{stdio:['pipe','ignore','inherit']})
  done=once(pipe,'exit')
 }
 const write=async(n,bytes)=>{
  if(pipe){
   if(!pipe.stdin.write(bytes))await once(pipe.stdin,'drain')
  }else fs.writeFileSync(path.join(dest,String(n).padStart(3,'0')+'.png'),bytes)
 }
 let report
 try{report=await frames({variant,width,indices,write})}
 finally{if(pipe){pipe.stdin.end();const [exit]=await done;assert.equal(exit,0)}}
 assert.equal(new Set(report.hashes).size,report.indices.length)
 if(mode==='mp4'){
  const stream=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,nb_frames,duration,avg_frame_rate','-of','json',dest+'.mp4'])).streams[0]
  assert.equal(+stream.nb_frames,120);assert.equal(stream.avg_frame_rate,'60/1')
  assert.equal(stream.width,width);assert.equal(+stream.duration,2)
  report.stream=stream
 }
 fs.writeFileSync(mode==='mp4'?dest+'.json':path.join(dest,'report.json'),JSON.stringify(report,null,2))
 console.log(variant,mode,report.width,report.height,'frames',report.indices.length)
 return report
}
if(fileURLToPath(import.meta.url)===process.argv[1]){
 const [variant='yaldiz',width='3840',dest='qa/title/'+variant,mode='mp4']=process.argv.slice(2)
 await renderTitle({variant,width:+width,dest,mode})
}
