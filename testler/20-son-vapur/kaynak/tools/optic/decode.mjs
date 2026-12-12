import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import * as T from 'three'
import {actor} from './frame.mjs'
import {states} from './states.mjs'
const read=path=>JSON.parse(fs.readFileSync('qa/optic/'+path+'.json'))
const w=864,h=486,bytes=w*h*3,frame=Buffer.alloc(bytes)
const {hypot,round,min,max}=Math
const camera=new T.PerspectiveCamera(37,w/h,.025,8600)
function checkNeedle(m,rgb,shot){
 // Evaluate the recorded red shaft, not just the simulation clock.
 const [x,y]=m.hub,dx=m.pointer[0]-x,dy=m.pointer[1]-y,L=hypot(dx,dy)
 let samples=0,valid=0,peak=0
 for(let g=25;g<81;g++){
  let red=0
  for(let j=-2;j<=2;j++){
   const a=round(x+g*.01*dx+dy*j/L),b=round(y+g*.01*dy-dx*j/L)
   const k=(b*w+a)*3,R=rgb[k],G=rgb[k+1],B=rgb[k+2]
   red=max(red,(R-max(B,G))/max(R,1))
  }
  peak=max(peak,red)
  if(red>.27)valid++
  samples++
 }
 // Scan only the spun case rings and measure bright warm speculars.
 camera.position.fromArray(shot);camera.quaternion.fromArray(shot,3)
 camera.fov=shot[7];camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const tr=actor(states[m.n])
 let brightest=0,hot=0,angle=0
 for(let j=0;j<720;j++){
  const phase=j*Math.PI/360
  let value=0
  for(let k=0;k<9;k++){
   const r=.196+k*.003
   const ab=tr.place(.634+r*Math.sin(phase),5.762+r*Math.cos(phase),-5.148).project(camera)
   const u=round(432*(1+ab.x)),v=round(243*(1-ab.y)),i=(v*w+u)*3
   if(u<0||v<0||u>=w||v>=h)continue
   value=max(value,.21*rgb[i]+.72*rgb[i+1]+.07*rgb[i+2])
  }
  if(value>brightest){brightest=value;angle=j/2}
  if(value>185)hot++
 }
 return {n:m.n,coverage:valid/samples,peak,brightest,angle,hot}
}
function checkFish(m,rgb){
 // The blue fabric is surrounded by dark brick and amber lamps. Only count
 // blue/teal pixels inside its predicted box, not the surrounding quay.
 let covered=0,l=w,r=0,t=h,b=0
 const f=m.fish
 for(let y=round(243*(1-f.maxY));y<round(243*(1-f.minY));y++){
  for(let x=round(432*(f.minX+1));x<round(432*(f.maxX+1));x++){
   const k=(w*y+x)*3
   const R=rgb[k],G=rgb[k+1],B=rgb[k+2]
   if(B-R<18||G-R<8||B<G-6)continue
   l=min(l,x);r=max(r,x);t=min(t,y);b=max(b,y);covered++
  }
 }
 return {n:m.n,covered,box:[l,t,r,b]}
}
const report={}
for(const id of ['ibre','balik']){
 const file='qa/optic/'+id+'-864.mp4'
 const ps=spawn('ffmpeg',['-loglevel','error','-i',file,'-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{stdio:['ignore','pipe','inherit']})
 const exited=once(ps,'exit')
 const metrics=read(id+'-metrics').metrics,pack=read(id),rows=[]
 let offset=0
 for await(const chunk of ps.stdout){
  let pos=0
  while(pos<chunk.length){
   const count=min(bytes-offset,chunk.length-pos)
   chunk.copy(frame,offset,pos,pos+count)
   offset+=count;pos+=count
   if(offset===bytes){
    const i=rows.length,metric=metrics[i]
    rows.push((id==='ibre'?checkNeedle:checkFish)(metric,frame,pack.shots[i]))
    offset=0
   }
  }
 }
 const [exit]=await exited
 assert.equal(exit,0);assert.equal(offset,0);assert.equal(rows.length,pack.frames)
 const summary=id==='ibre'?{
  minCoverage:min(...rows.map(x=>x.coverage)),minBrightest:min(...rows.map(x=>x.brightest)),
  maxBrightest:max(...rows.map(x=>x.brightest)),bright:rows.filter(x=>x.brightest>185).length
 }:{minBlue:min(...rows.map(x=>x.covered)),maxBlue:max(...rows.map(x=>x.covered))}
 console.log(id,summary)
 report[id]={summary,rows}
}
fs.writeFileSync('qa/optic/decode.json',JSON.stringify(report,null,2))
