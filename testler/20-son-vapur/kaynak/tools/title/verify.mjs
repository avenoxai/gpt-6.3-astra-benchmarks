import {frames} from './render.mjs'
import {createHash} from 'node:crypto'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const table={}
const ids=process.argv.length>2?process.argv.slice(2):['yaldiz','yakamoz']
for(const variant of ids){
 const file='qa/title/'+variant
 const report=JSON.parse(fs.readFileSync(file+'.json'))
 const {width,height,hashes}=report
 const check={raw:new Set(hashes).size}
 const size=width*height
 const processVideo=spawn('ffmpeg',['-loglevel','error','-i',file+'.mp4','-pix_fmt','gray','-f','rawvideo','pipe:1'],{stdio:['ignore','pipe','inherit']})
 const exited=once(processVideo,'exit')
 let current=Buffer.alloc(size),previous=Buffer.alloc(size),offset=0
 const rows=[],distinct=new Set()
 for await(const chunk of processVideo.stdout){
  let p=0
  while(p<chunk.length){
   const n=Math.min(size-offset,chunk.length-p)
   chunk.copy(current,offset,p,p+n)
   p+=n;offset+=n
   if(offset===size){
    const sha=createHash('sha256').update(current).digest('hex')
    distinct.add(sha)
    let max=0,lum=0,changed=0,light=0,energy=0
    for(let i=0;i<size;i++){
     const val=current[i]
     max=Math.max(max,val);lum+=val
     if(val>150)light++
     if(previous[i]!==val)changed++
     energy+=Math.abs(previous[i]-val)
    }
    rows.push({n:rows.length,max,lum:lum/size,light:light/size,changed,energy:energy/size})
    ;[previous,current]=[current,previous]
    offset=0
   }
  }
 }
 const [exit]=await exited
 assert.equal(exit,0)
 assert.equal(offset,0);assert.equal(rows.length,120)
 check.decoded=distinct.size
 check.anchor=rows.filter(x=>[0,4,12,46,68,119].includes(x.n))
 check.minActiveLight=Math.min(...rows.slice(16).map(r=>r.light))
 check.minLumaChange=Math.min(...rows.slice(1).map(r=>r.changed))
 assert.equal(check.raw,120);assert.equal(check.decoded,120)
 // The lower seal is narrower. Compare to the same lockup's hold area.
 assert(rows[119].light>.01)
 assert(check.minActiveLight>.94*rows[119].light)
 const start=performance.now(),byteSizes=[]
 // Exercise native UHD strokes and deterministic seeks without generating a
 // release sequence. Discard the sample PNGs once their hashes are measured.
 const hd=await frames({variant,width:3840,indices:[119,0,4,46,68,4,119],write:(_n,png)=>byteSizes.push(png.length)})
 assert.equal(hd.width,3840);assert.equal(hd.height,2160)
 assert.equal(hd.hashes[0],hd.hashes[6])
 assert.equal(hd.hashes[2],hd.hashes[5])
 assert.equal(new Set(hd.hashes).size,5)
 check.native={dimensions:[hd.width,hd.height],elapsed:performance.now()-start,byteSizes,indices:hd.indices,hashes:hd.hashes}
 table[variant]={check,rows}
 console.log(variant,'decoded',distinct.size,'minLit%',check.minActiveLight*100,'minChange',check.minLumaChange,'UHD 7 frames',Math.round(check.native.elapsed),'ms')
}
fs.writeFileSync('qa/title/check.json',JSON.stringify(table,null,2))
