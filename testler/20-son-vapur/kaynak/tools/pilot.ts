import {state,step,K,time,angle,type State} from '../src/sim'
import {center,clip} from '../src/route'
import {writeFileSync} from 'node:fs'
export function helm(g:State,outer:boolean){
 const ahead=clip(8+1.9*g.v,10,31)
 const aim=angle(Math.atan2(center(g.s+ahead,outer)-g.x,ahead)-g.a)
 const turn=aim-g.spin*.33-g.r*.11
 const s=g.s
 const v=g.mother>=0?1:g.arrival>=0?10:s>1665?1.75:s>1647?3.6:s>1625?7:13
 let k=(turn>.028?K.right:turn<-.028?K.left:0)|(g.v<v-.16?K.up:g.v>v+.4?K.down:0)
 if(time(g)-g.horn>7.75&&time(g)>2.5&&g.arrival<0)k|=K.horn
 if(g.arrival>=0&&time(g)-g.arrival<6.24)k=0
 return k
}
export function run(outer=false){
 const g=state(),keys:number[]=[],events:any[]=[]
 for(let i=0;i<60*360&&!g.done;i++){
  const k=helm(g,outer);keys.push(k);step(g,k)
  if(g.cue&&g.cue!=='seagull'&&g.cue!=='chime'&&g.cue!=='bell')events.push([g.n,g.cue,+time(g).toFixed(2),+g.s.toFixed(2),+g.x.toFixed(2),+g.v.toFixed(2)])
 }
 console.log({done:g.done,route:g.route,hits:g.hits,quality:g.quality,duration:time(g),s:g.s},events.filter(e=>e[1]!=='horn').slice(0,8))
 return {keys,events}
}
for(let r=0;r<2;r++)writeFileSync('qa/'+(r?'outer':'inner')+'.json',JSON.stringify(run(!!r)))
