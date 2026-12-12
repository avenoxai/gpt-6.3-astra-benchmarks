import {capture} from './film.mjs'
import {relative} from './grid.mjs'
import {state,step} from '../src/sim'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const root=process.argv[2]
const cases=[
 ['shore',9.6,4,[-7.3,3.9,13],[0,1.9,1],51],
 ['angle',33.88,4,[7.71,6.7,22],[3,3.4,-9],53],
 ['veil',118.8,5,[7.6,11.7,31.6],[1.3,3.6,-6.5],50],
 ['down',180.04,5,[12,24,12],[4,-7,-4],56],
 ['cold',106.03,5,[-8,5.51,14],[-.97,2.17,-14],53]
]
for(const [name,start,duration,cam,at,fov] of cases){
 if(process.argv[3]&&!process.argv[3].split(',').includes(name))continue
 const source='qa/inner.json',keys=JSON.parse(fs.readFileSync(source,'utf-8')).keys,g=state()
 const poses=[]
 for(let i=0;i<duration*60;i++){
  while(g.n<Math.round(start*60)+i)step(g,keys[g.n])
  poses.push(relative(g,{cam,at,fov}))
 }
 const dest=root+'/'+name
 await capture({dest,source,start,duration,width:1280,fps:60,poses,query:process.env.QUERY||'',collect:true})
 execFileSync('bash',['tools/strip.sh',dest,'2','5','2','236'])
 execFileSync('node',['tools/film-eval.mjs',dest,'0,'+duration])
}
