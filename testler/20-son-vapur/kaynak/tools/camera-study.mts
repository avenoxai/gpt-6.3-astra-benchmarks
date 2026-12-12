import fs from 'node:fs'
import * as T from 'three'
import {gameCamera} from '../src/camera'
import {angle,state,step,type Response} from '../src/sim'
import {center,rocks} from '../src/route'
const [root='qa/r4/cameras',lab='qa/r4/lab-d',kind='near,long,center',feels='tide']=process.argv.slice(2)
const styles=kind.split(',')
fs.mkdirSync(root,{recursive:true})
const avg=(a:number[])=>+(a.reduce((s,v)=>s+v,0)/a.length).toFixed(3)
const per=(a:number[],k:number)=>+[...a].sort((a,b)=>a-b)[Math.floor((a.length-1)*k)].toFixed(2)
const rows=[]
const v=new T.Vector3(),p=new T.Vector3()
for(const feel of feels.split(',') as Response[])for(const route of ['inner','outer'])for(const cam of styles){
 const eye=new T.PerspectiveCamera(50,16/9,.06,1700)
 const f=new T.Object3D()
 const render=gameCamera(eye,{root:f,eye:new T.Vector3()},new URLSearchParams({cam}))
 const {keys}=JSON.parse(fs.readFileSync(lab+'/'+feel+'-'+route+'-8.json','utf8'))
 const g=state(feel),a=[],q0=new T.Quaternion(),c0=new T.Vector3()
 let j0=0,near=0,movement=0,behind=0,wrong=0,cut=0
 const turn:number[]=[],speed:number[]=[],jerk:number[]=[],screen:number[]=[],depth:number[]=[],drift:number[]=[],arc:number[]=[],block:number[]=[]
 for(const key of keys){
  step(g,key)
  if(g.mother>=0)break
  const b=render(g,0,0,'play')
  eye.updateMatrixWorld()
  const dy=q0.angleTo(eye.quaternion)*180/Math.PI*60,dx=c0.distanceTo(eye.position)*60
  const j=Math.abs(dy-j0);j0=dy
  q0.copy(eye.quaternion);c0.copy(eye.position)
  const cp=v.set(g.x,3.3,-g.s).project(eye)
  const x=cp.x,y=cp.y
  let low=Infinity,high=-Infinity
  for(const [d,h] of [[-11,0],[10,0],[-8,6],[10,5],[0,11]]){
   const a=v.set(g.x+d*Math.sin(g.a),h,-g.s-d*Math.cos(g.a)).project(eye)
   low=Math.min(low,a.y);high=Math.max(high,a.y)
  }
  if(low<-.98||high>.92)cut++
  if(Math.abs(x)>.65||Math.abs(y)>.68)wrong++
  const r=Math.hypot(g.x-c0.x,-g.s-c0.z)
  if(r<18)near++
  if(g.n>2){turn.push(dy);speed.push(dx);jerk.push(j)}
  if(g.s>425&&g.s<925)arc.push(dy)
  depth.push(r);screen.push((high-low)*.5);drift.push(Math.abs(x))
  let gap=100
  if(g.s>1090&&g.s<1610){
   for(const [s,q,rad] of rocks){
    const sx=center(s)+q
    for(let i=1;i<=12;i++){
     const pt=p.set(g.x,3,-g.s).lerp(c0,i/12)
     const d=Math.hypot((pt.x-sx)/rad,(pt.z+s)/rad,(pt.y-1)/(rad*1.47))-.96
     gap=Math.min(gap,d)
    }
   }
   if(gap<0)block.push(g.n)
  }
  if(dy>42||dx>32||j>5||gap<0||r<18||low<-.98||high>.92)a.push({n:g.n,s:g.s,dy,dx,gap,r,low,high,j,b})
 }
 const out={feel,route,cam,mean:avg(turn),p95:per(turn,.95),peak:per(turn,1),arch:per(arc,.95),j99:per(jerk,.99),maxJ:per(jerk,1),speed:per(speed,1),fill:avg(screen),offset:avg(drift),closest:per(depth,0),near,cut,wrong,block:block.length,first:block[0]}
 rows.push(out)
 fs.writeFileSync(root+'/'+feel+'-'+route+'-'+cam+'.json',JSON.stringify({out,a}))
}
console.table(rows)
fs.writeFileSync(root+'/summary.json',JSON.stringify(rows,null,2))
