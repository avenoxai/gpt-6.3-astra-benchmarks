import {state,step,K} from '../../src/sim.ts'
import {gameCamera} from '../../src/camera.ts'
import * as T from 'three'
import fs from 'node:fs'
export const source='qa/r4/lab-g/tide-inner-8.json'
export const {keys}=JSON.parse(fs.readFileSync(source))
const g=state()
export const states=[]
for(let n=0;n<=keys.length;n++){
 if(n)step(g,keys[n-1])
 states.push({...g,wake:[],alarms:[]})
 if(g.cam)throw Error('This source includes existing camera changes')
}
const c=new T.PerspectiveCamera(50,16/9,.12,8600),root=new T.Object3D(),eye=new T.Vector3(0,6.14,-3.86)
const shot=gameCamera(c,{root,eye},new URLSearchParams())
export const edit=(n,dx,dy,mode='play')=>({source,n,yaw:-dx*.0044,pitch:dy*.039,mode,dx,dy})
export function camera({n,yaw,pitch,mode},g=states[n]){
 const t=n/60
 root.position.set(g.x,.17*Math.sin(t*1.8)+g.boost*.82,-g.s)
 root.rotation.set(.012*Math.sin(t*1.4),-g.a,-g.spin*.17+.014*Math.sin(t),'YXZ')
 shot(g,yaw,pitch,mode);c.updateMatrixWorld()
 return c
}
export function at(c,x,y,z){
 const p=new T.Vector3(x,y,z).project(c)
 return {x:(p.x+1)*.5,y:(1-p.y)*.5,z:p.z}
}
if(process.argv[1]?.endsWith('/atlas/play.mjs')){
 const results=[]
 for(let n=75;n<320;n+=2)for(let dx=-170;dx<=100;dx+=2)for(let dy=-132;dy<22;dy+=14){
  const cam=camera(edit(n,dx,dy))
  const [cat,man,crown,base,bow,stern,pole]=[[-4.35,4.11,12],[-6.35,2.88,7.2],[-6.4,3.95,7.2],[-6.35,1.93,7.2],[states[n].x,2.2,-states[n].s-12],[states[n].x,2.2,-states[n].s+12],[-4.35,3.28,12]].map(a=>at(cam,...a))
  if([cat,crown,base,bow,stern].some(p=>p.z>1||p.z<0||p.x<.065||p.x>.935||p.y<.06||p.y>.936))continue
  const h=base.y-crown.y,t=Math.abs(cat.x-pole.x)
  const delta=Math.abs(cat.x-man.x)
  if(delta<h*.44)continue
  const score=(.55*h+delta*.83)-Math.abs(cat.y-.65)*.08-Math.abs(stern.x-.56)*.11
  results.push({n,dx,dy,h,score,cat,man,stern})
 }
 for(let i=0;i<5;i++){
  const row=results.sort((a,b)=>b.score-a.score)[0]
  if(!row)break
  console.log(row)
  for(let j=results.length-1;j>=0;j--)if(Math.abs(results[j].n-row.n)<19)results.splice(j,1)
 }
}
