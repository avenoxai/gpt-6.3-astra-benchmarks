import {camera,states,keys} from './play.mjs'
import {state,step,K} from '../../src/sim.ts'
import {clip} from '../../src/route.ts'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync as run} from 'node:child_process'

const root='qa/atlas/'
const all=['main','fine'].flatMap(file=>JSON.parse(fs.readFileSync(root+file+'.json')))
assert.equal(all.length,18)
const choices=[
 [16,'İki Balık','Kediyle el sallayan görevli aynı iskelede. Kalkışın yönü, vapurun adı ve martılar okunuyor.'],
 [17,'Çinili Kemer','Pruva önde. İki kıyıdaki kahveler, balık biçimli rüzgar tulumu ve köprüden geçen kırmızı tramvay arka planda seçiliyor.'],
 [18,'Kaptan köşkü','Tam dümen, çay, pusula ve ibre önde. İkinci kemer ile yol fenerleri camın ortasında kalıyor.'],
 [14,'Kapalı Kemer','Ayrıntılı tuğla örgü ve pencere ışıkları kıçtan bakışa derinlik veriyor. İlk üçü tamamlayan yedek açı.']
]
const view=(v,g)=>{
 const c=camera(v,g)
 return [...c.position.toArray(),...c.quaternion.toArray(),c.fov,c.near]
}
function verify(v){
 const g=state()
 const schedule=[]
 let targetYaw=0,targetPitch=0,yaw=0,pitch=0
 let settled=0
 const start=v.n-135
 const chunks=Math.max(1,Math.ceil(Math.abs(v.dx)/166),Math.ceil(Math.abs(v.dy)/130))
 let lastX=0,lastY=0
 while(g.n<v.n){
  const i=g.n
  let k=keys[i]
  if(i===start&&v.mode==='cabin'){
   k|=K.cam
   schedule.push({tick:i,key:'C'})
  }
  if(i>start&&i<=start+chunks){
   const x=Math.round(v.dx*(i-start)/chunks),y=Math.round(v.dy*(i-start)/chunks)
   const dx=x-lastX,dy=y-lastY
   lastX=x;lastY=y
   schedule.push({tick:i,drag:[dx,dy]})
   targetYaw-=clip(dx,-185,185)*.0044
   targetPitch=clip(targetPitch+clip(dy,-150,150)*.039,-5.15,10.5)
  }
  if((k&~g.prev)&(K.rescue|K.cam))targetYaw=targetPitch=yaw=pitch=0
  else{
   const dy=targetYaw-yaw,dp=targetPitch-pitch
   yaw+=Math.abs(dy)<.00012?dy:clip(.235*dy,-.068,.068)
   pitch+=Math.abs(dp)<.0004?dp:clip(.215*dp,-.56,.56)
  }
  if(yaw===targetYaw&&pitch===targetPitch&&i>start+chunks&&!settled)settled=i
  step(g,k)
 }
 assert.equal(g.cam,v.mode==='cabin')
 assert(settled>0)
 for(const prop of ['x','s','a','n','v','r','spin','boost','follow','route','horn','arrival'])assert.equal(g[prop],states[v.n][prop])
 const target=view(v,states[v.n])
 const actual=view({n:v.n,mode:'play',yaw,pitch},g)
 const error=Math.max(...actual.map((p,i)=>Math.abs(p-target[i])))
 assert(error<1e-11)
 return {file:v.file,n:v.n,schedule,settled,error}
}
const controls=all.map(verify)
const picks=choices.map(([i,title,reason])=>({...all[i-1],title,reason}))
fs.writeFileSync(root+'controls.json',JSON.stringify(controls,null,2))
fs.writeFileSync(root+'picks.json',JSON.stringify(picks,null,2))
run('magick',['montage',...all.map(v=>v.file),'-tile','3x6','-geometry','462x+2+2','-background','#141922','-quality','96',root+'overview.jpg'])
run('magick',['montage',...picks.map(v=>v.file),'-tile','2x2','-geometry','672x378+2+2','-background','#141922','-quality','96',root+'choices.jpg'])
console.log(controls.length,'shots, max pose difference',Math.max(...controls.map(c=>c.error)))
console.log(picks)
