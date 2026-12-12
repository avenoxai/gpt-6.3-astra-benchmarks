import fs from 'node:fs'
import {state,step,time,mist,echo} from '../../src/sim.ts'
const {keys}=JSON.parse(fs.readFileSync('qa/r4/lab-g/tide-inner-8.json','utf8'))
const g=state(),rows=[]
for(const k of keys){
 step(g,k)
 if(g.s>1650)break
 if(g.s<1072)continue
 const dt=g.n-Math.round(g.horn*60)
 if(![0,30,60,90,120,150,180,240,300,345].includes(dt))continue
 const r={n:g.n,dt,position:+g.s.toFixed(1),mist:+mist(g).toFixed(3),echo:+echo(g).toFixed(3),camera:g.cam}
 rows.push(r)
}
console.table(rows.filter(q=>q.dt===0||q.dt===135||q.dt===150||q.dt===300))
fs.writeFileSync('qa/coast/candidates.json',JSON.stringify(rows,null,2))
