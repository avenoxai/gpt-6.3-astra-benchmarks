import {grid} from './grid.mjs'
import {state,step} from '../src/sim'
import {lull} from './lull.mts'
import {readFileSync} from 'node:fs'
const source='qa/r4/lab-g/tide-inner-8.json'
const {keys}=JSON.parse(readFileSync(source,'utf8')),views=[]
for(let id=1;id<=4;id++){
 const g=state()
 for(const delta of [0,46,79,94,114,154,205,251]){
  const frame=11414+delta
  while(g.n<frame)step(g,keys[g.n])
  views.push({frame,pose:lull(g,id)})
 }
}
await grid({views,source,root:'qa/r6/lull',queries:[''],url:'http://127.0.0.1:4176/',cols:4,width:1008,thumb:297})
