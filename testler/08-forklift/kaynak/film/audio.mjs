import {writeFileSync} from 'node:fs'
import {PerspectiveCamera,Vector3} from 'three'
import {Acoustics} from '../src/sound.mjs'
import {replay,clamp} from '../src/sim.mjs'
import {shot} from '../src/camera.mjs'
const states=replay(),rate=48000,N=rate*40,pcm=new Float32Array(N*2),camera=new PerspectiveCamera()
const audio=new Acoustics(rate)
let k=0,peak=0,rms=0
for(let s of states){
 shot(camera,s)
 let v=new Vector3(s.x,1,s.z+.26).sub(camera.position),r=new Vector3(1,0,0).applyQuaternion(camera.quaternion)
 let pan=clamp(v.dot(r)/(v.length()+.23)*.62,-.35,.35)
 let view=1.3/Math.sqrt(1+.305*v.length())
 let L=new Float32Array(800),R=new Float32Array(800)
 audio.render(L,R,{...s,held:!!s.held,pan,view})
 for(let i=0;i<L.length;i++){
  const fade=Math.min(1,k/(rate*.02),(2*N-k)/(rate*.58))
  pcm[k++]=L[i]*fade;pcm[k++]=R[i]*fade
 }
}
for(let x of pcm){peak=Math.max(Math.abs(x),peak);rms+=x*x}
let gain=Math.min(.735/peak,.12/Math.sqrt(rms/pcm.length))
for(let i=0;i<pcm.length;i++)pcm[i]*=gain
console.log('PCM',pcm.length, 'Peak',peak*gain,'RMS',Math.sqrt(rms/pcm.length)*gain)
writeFileSync(process.argv[2],pcm)
