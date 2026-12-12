import {grid} from '../grid.mjs'
for(const [name,port] of [['full',4176],['fast',5176]]){
 const views=[6200,6922,7105,7162,7232,7244,7338,7588,8241,8492,9142,11268].map(frame=>({frame}))
 await grid({root:'qa/r7/fog-fast/'+name,views,url:'http://127.0.0.1:'+port+'/',width:1920,thumb:295,cols:4,
   fmt:'png',queries:[''],source:'qa/r4/lab-g/tide-inner-8.json'})
}
