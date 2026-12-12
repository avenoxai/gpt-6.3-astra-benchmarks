// Reconstruct the camera directly from the input file and compare to renderer
// transforms at ALL frames in the gameplay section(s), not just keyframes.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {gameCamera} from '../../src/camera'
import {step,state,time} from '../../src/sim'
import {openPose,overture} from '../../src/opening'
const get=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
const [folder,movie='trailer']=process.argv.slice(2)
const trip=movie==='trip'
const video=get(folder+'/'+(trip?'sailing':'picture')+'.json')
const plan=trip?get('qa/r7/live-inner/reconstruction.json'):get(folder+'/picture-plan.json')
const cut=trip?{n:-750,f:0,length:plan.receipt+1}:plan.cuts.find((k:any)=>k.name==='dümen')
if(!trip){assert.equal(cut.f,720);assert.equal(cut.length,600)}
const file=trip?'qa/r7/live-inner/keys.json':plan.gameSource
const {keys,view}=get(file)
const g=state(),root=new T.Group(),camera=new T.PerspectiveCamera(48,16/9,.12,8600)
const frame=gameCamera(camera,{root,eye:new T.Vector3(0,6.14,-3.86)},new URLSearchParams())
let i=0,yaw=0,pitch=0,worst=0,matched=0
const events:any[]=[]
for(let n=Math.min(0,cut.n);n<cut.n+cut.length;n++){
 if(n>0){
  while(i<view.length&&view[i][0]<n){yaw=view[i][1];pitch=view[i++][2]}
  step(g,keys[n-1])
 }
 if(n<cut.n)continue
 const scene=n<0?overture((n+750)/60):g
 const sec=time(scene),f=cut.f+n-cut.n
 root.position.set(scene.x,.17*Math.sin(1.8*sec)+scene.boost*.82,-scene.s)
 root.rotation.set(.012*Math.sin(sec*1.4),-scene.a,-scene.spin*.17+.014*Math.sin(sec),'YXZ')
 const p=n<0?openPose(scene,root,camera):frame(scene,yaw,pitch,'play')
 const target=video.shots[f]
 for(let j=0;j<9;j++)worst=Math.max(worst,Math.abs(target[j]-p[j]))
 if(scene.cue)events.push([f,scene.cue])
 matched++
}
assert.equal(matched,cut.length)
assert.ok(worst<1e-8,'pose mismatch '+worst)
assert.deepEqual(events,plan.cues.filter(([f]:any)=>f>=cut.f&&f<cut.f+cut.length))
if(trip){
 assert.equal(g.done,true)
 const audio=get(folder+'/voice.json')
 assert.equal(video.receipt.n,keys.length)
 assert.equal(video.receipt.quality,g.quality)
 assert.deepEqual(audio.events.map((e:any)=>[e.n,e.cue]),events)
 assert.equal(video.frames*800,audio.samples)
}
const result={file,first:cut.f,last:cut.f+matched-1,worst,matched,events,measured:'camera position + quaternion + fov + near'}
writeFileSync(folder+'/pose-proof.json',JSON.stringify(result,null,2))
console.log(matched,'poses',worst,'max delta',events.length,'events')
