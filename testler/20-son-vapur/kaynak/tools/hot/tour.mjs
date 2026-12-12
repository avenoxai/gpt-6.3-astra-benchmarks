import {grid} from '../grid.mjs'
const seed='qa/r4/lab-g/tide-inner-8.json'
const views=[-14,0,.58,1.15,1.59,1.6833,1.7,1.73,1.85,2.1,9.61,10.1].map(t=>({intro:true,t}))
for(const frame of [0,948,3100,4317,4900,5656,7012,7034,7035,7128,8231,8563,8564,9420,9874,10033,10313,11090,11413,11414,11602,12374,14544,14901]){
 views.push({frame})
 if([948,4317,4900,5656,10313,11602,14544].includes(frame))views.push({frame,mode:'cabin'})
}
for(const [prefix,port] of [['before',4176],['after',5176]]){
 await grid({root:'qa/r7/'+prefix,views,url:'http://127.0.0.1:'+port+'/',width:1152,thumb:212,cols:6,fmt:'png',queries:[''],source:seed})
}
