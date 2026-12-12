import fs from 'node:fs'
import {step,state} from '../src/sim.ts'
import {smooth} from '../src/route.ts'
import {relative} from './grid.mjs'
const keys=JSON.parse(fs.readFileSync('qa/inner.json','utf8')).keys
const g=state()
const shots:number[][]=[]
const start=6.2
for(let j=0;j<300;j++){
 const n=Math.round(start*60)+j
 while(g.n<n)step(g,keys[g.n])
 const u=j/300,w=smooth(-.12,1.14,u)
 shots.push(relative(g,{cam:[8.63+1.24*Math.cos(3*w),1.06+.81*w, -18.81+34*w],at:[1.18,2.38-.69*w,-8.23+16*w],fov:46-4*w}))
}
fs.writeFileSync('qa/r2/bow-plan.json',JSON.stringify({start,shots}))
