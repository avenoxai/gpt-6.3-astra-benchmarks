import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {capture} from '../film.mjs'
import {url,source,query,data,position} from './steam.mjs'
import {measure} from './sight.mjs'
import {lower} from './lower.mjs'
const first=3083,frames=98,fps=60,duration=frames/fps,start=first/fps
const sha256=createHash('sha256').update(fs.readFileSync(source)).digest('hex')
function bank(s,u,id){
 const v=u*u*(3-2*u)
 if(id==='yukari')return lower(s,u,2)
 if(id==='alcak')return [[8.874+1.528*u,5.283-2.06*v,-10.58+1.06*u],
  [s.tx,10.72+1.195*v,s.tz+2.28+4.002*v],39.22]
 if(id==='kemer')return [[9.62+.82*u,5.56-2.283*v,-9.47-.274*u],
  [s.tx,10.616+1.282*v,s.tz+2.126+4.116*v],38.289]
 if(id==='tonoz')return [[9.341+2.04*u,5.77+.31*v,-9.72-2.93*u],
  [s.tx,10.61+1.64*v,s.tz+2.233+3.751*v],37.54]
 throw new Error('unknown lens')
}
for(const id of process.argv.slice(2)){
 const metrics=[],shots=[]
 for(let i=0;i<frames;i++){
  const n=first+i,s=data[n],u=i/(frames-1)
  const track=bank(s,u,id)
  const {edge,contact}=measure(s,track)
  const shot=position(s.idx,...track)
  const [x,y,z]=track[0]
  const air=Math.abs(z)>5?Infinity:4+12.49*Math.sqrt(1-(x/17.59)**2)-y
  assert(air>2)
  assert(shot.length===9&&shot.every(Number.isFinite))
  assert(Math.abs(Math.hypot(...shot.slice(3,7))-1)<1e-9)
  shots.push(shot)
  metrics.push({n,edge,contact,total:s.contact,press:s.maxPressure,horn:n/60-s.horn})
 }
 const lips=metrics.flatMap(s=>s.edge)
 const summary={id,
   right:Math.max(...lips.map(e=>e.x1)),left:Math.min(...lips.map(e=>e.x0)),
   bottom:Math.max(...lips.map(e=>e.y1)),small:Math.min(...lips.map(e=>e.x1-e.x0)),big:Math.max(...lips.map(e=>e.x1-e.x0)),
   contact:metrics.at(-1).contact,pressureFrames:metrics.filter(s=>s.press>.7).length}
 console.log(summary)
 assert(summary.right<.975&&summary.left>.2)
 const meta={first,shots,start,duration,frames,source,sha256,query,mode:'play',fps,id}
 const dest='qa/duman/'+id
 fs.writeFileSync(dest+'-pose.json',JSON.stringify(meta))
 fs.writeFileSync(dest+'-measure.json',JSON.stringify({summary,metrics}))
 if(process.env.METRIC)continue
 const run=await capture({url,source,start,duration,mode:meta.mode,width:672,fps,query,dest,poses:shots,collect:true,bitrate:8800000})
 assert.deepEqual(run.shots,shots)
 assert(run.inOrder&&run.uniqueTimes===frames)
 const taps=[0,12,22,32,39,46,52,59,66,74,81,88,94,97]
 const select=taps.map(n=>'eq(n\\,'+n+')').join('+')
 execFileSync('ffmpeg',['-loglevel','error','-y','-i',dest+'.mp4','-vf','select='+select+',scale=448:-1,tile=2x7','-q:v','2','-frames:v','1',dest+'.jpg'])
}
