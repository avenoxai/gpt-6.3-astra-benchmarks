import fs from 'node:fs'
import * as T from 'three'
import {state,time,step} from '../src/sim'
import {gameCamera} from '../src/camera'
import {smooth} from '../src/route'
import {capture} from './film.mjs'
import {execFileSync} from 'node:child_process'

const root=process.argv[2]||'qa/r3/orbit'
const sets=[
 {name:'aft',start:1,seconds:9,yaw:-.37,end:3.34,pitch:-1},
 {name:'arch',start:49.2,seconds:8,yaw:.12,end:3.64,pitch:1},
 {name:'rocks',start:136,seconds:10,yaw:.41,end:3.48,pitch:-3.1},
 {name:'pier',start:187.5,seconds:11,yaw:-2.95,end:.29,pitch:-1.4}
]
for(const a of sets){
 if(process.argv[3]&&!process.argv[3].split(',').includes(a.name))continue
 const source='qa/r4/lab-f/tide-inner-8.json'
 const camera=new T.PerspectiveCamera(56,16/9,.12,8600)
 const get=gameCamera(camera,{root:new T.Group(),eye:new T.Vector3()},new URLSearchParams(process.env.QUERY||''))
 const g=state(),keys=JSON.parse(fs.readFileSync(source,'utf-8')).keys
 const poses=[],states=[]
 const fps=60,width=1152
 const angles=[]
 for(let i=0;i<fps*a.seconds;i++){
  const f=a.start*60+i*60/fps
  while(g.n<f)step(g,keys[g.n])
  const mix=smooth(-.26,1.26,i/(fps*a.seconds-1))
  const yaw=a.yaw+(a.end-a.yaw)*mix
  const pitch=a.pitch+1.22*Math.cos(mix*6.28)
  const pose=get(g,yaw,pitch,'play')
  poses.push(pose);states.push({n:g.n,x:g.x,s:g.s,yaw,pitch,a:g.a})
 }
 const dest=root+'/'+a.name
 const result=await capture({dest,source,start:a.start,duration:a.seconds,width,fps,poses,collect:true,query:process.env.QUERY||''})
 fs.writeFileSync(dest+'-g.json',JSON.stringify(states))
 execFileSync('bash',['tools/strip.sh',dest,String(20/a.seconds),'5','4','252'])
 execFileSync('node',['tools/film-eval.mjs',dest,'0,'+a.seconds])
 const scan=JSON.parse(fs.readFileSync(dest+'-scan.json','utf-8'))
 const top=scan.sort((a,b)=>b.delta-a.delta).filter((u,i,set)=>!set.slice(0,i).some(v=>Math.abs(v.t-u.t)<.47)).slice(0,4)
 console.log('largest steps',top.map(x=>[x.i,x.t,x.delta,states[x.i].n]))
}
