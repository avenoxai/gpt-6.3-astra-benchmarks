import bed from './bed.m4a'
import fx from './steps.m4a'
let ctx,bedBuffer,eventsBuffer,source,start=0,muted=false,didLand=-1
const load=async data=>ctx.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)
export function unlock(){
 if(!ctx){
 ctx=new AudioContext()
 Promise.all([load(bed),load(fx)]).then(s=>{[bedBuffer,eventsBuffer]=s})
 }
 if(ctx.state==='suspended')ctx.resume()
}
export function silence(){
 if(source)source.stop()
 source=null;didLand=-1
}
export function mute(){muted=!muted;if(muted)silence()}
export function sync(p){
 if(!bedBuffer||muted||ctx.state!=='running'){p.events.length=0;return}
 if(!source||Math.abs(ctx.currentTime-start-p.t)>.23){
 silence()
 source=ctx.createBufferSource();source.buffer=bedBuffer
 source.connect(ctx.destination);source.start(0,p.t);start=ctx.currentTime-p.t
 }
 for(let [ts,k,g] of p.events){
 if(k==='step'&&ts-didLand<.14)continue
 if(k==='land')didLand=ts
 let i=({step:g<.91?0:1,jump:2,land:3,fail:4})[k]
 if(i==null)continue
 let b=ctx.createBufferSource(),vol=ctx.createGain();vol.gain.value=g*.90;b.buffer=eventsBuffer
 b.connect(vol);vol.connect(ctx.destination);b.start(0,i*1.5+.089,1.394)
 }
 p.events.length=0
}
