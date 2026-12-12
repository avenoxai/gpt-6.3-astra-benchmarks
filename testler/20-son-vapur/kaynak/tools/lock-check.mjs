import fs from 'node:fs'
import {grid} from './grid.mjs'
const views=[]
for(const id of ['iskele','kemer','kavusma']){
 const p=JSON.parse(fs.readFileSync('qa/r1/lock/'+id+'.json'))
 for(const i of [0,120,240,359])views.push({frame:p.states[i][0],pose:p.shots[i]})
}
for(const [version,port] of [['v0',4076],['r1',4176]]){
 await grid({root:'qa/r1/lock/'+version,queries:[''],views,cols:4,thumb:440,width:1280,url:'http://127.0.0.1:'+port+'/'})
}
