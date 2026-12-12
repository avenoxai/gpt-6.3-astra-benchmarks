import fs from 'node:fs'
import * as T from 'three'
import {gameCamera} from '../src/camera'
import {state,step,type State} from '../src/sim'
const dest=process.argv[2]||'qa/r4/boom-d'
fs.mkdirSync(dest,{recursive:true})
const rows=[]
const c=new T.PerspectiveCamera(50,16/9,.06,1700)
const view=gameCamera(c,{root:new T.Object3D(),eye:new T.Vector3()},new URLSearchParams())
const {keys}=JSON.parse(fs.readFileSync('qa/r4/lab-f/tide-inner-8.json','utf8'))
function compare(name:string,g:State,keys:number[],track?:any[]){
 const p=c.position.clone(),q=c.quaternion.clone()
 let tilt=0,peak=0,at=0,delta=0,frame=0,roll=0
 const e=new T.Euler()
 const u=track?.[0]?.n||g.n
 for(let i=0;i<keys.length;i++){
  step(g,keys[i])
  if(g.n<u)continue
  const row=track?.[g.n-u]
  if(track&&!row)break
  const b=view(g,row?.yaw||0,row?.pitch||0,'play')
  const r=q.angleTo(c.quaternion)*60*180/Math.PI
  const dx=c.position.distanceTo(p)
  if(i>0&&g.n>u+1){
   if(r>peak){peak=r;at=g.n}
   if(dx>delta){delta=dx;frame=g.n}
   roll=Math.max(roll,Math.abs(e.setFromQuaternion(c.quaternion,'YXZ').z)*180/Math.PI)
  }
  q.copy(c.quaternion);p.copy(c.position)
 }
 rows.push({name,peak:+peak.toFixed(2),at,delta:+delta.toFixed(3),frame,roll:+roll.toFixed(1)})
}
for(const name of ['aft','arch','rocks','pier']){
 const data=JSON.parse(fs.readFileSync('qa/r4/boom-c/'+name+'-g.json','utf8'))
 compare(name,state(),keys,data)
}
const dir='qa/helm-check/b/hot/'
for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
 const shot=JSON.parse(fs.readFileSync(dir+file,'utf8'))
 compare(shot.name,shot.init,shot.keys)
}
fs.writeFileSync(dest+'/rates.json',JSON.stringify(rows,null,1))
console.table(rows.filter((x,i)=>i<4||x.delta>.92||x.peak>40))
