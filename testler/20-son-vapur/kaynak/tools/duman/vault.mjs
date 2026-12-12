import {grid,url,source,query,position,data} from './steam.mjs'
const frames=98,views=[]
for(const first of [3091,5004]){
 for(const k of [0,27,48,65,81,97]){
  const frame=first+k,u=k/97,v=u*u*(3-2*u)
  const {idx,tx,tz}=data[frame]
  const options=[
   [[11.55+2.31*u,5.39+.64*u,-6.32+3.91*u],[tx,10.79+1.39*v,tz+2.285+5.138*v],39.62],
   [[11.48-.44*u,7.21+.68*u,-7.39-2.8*u],[tx,10.63+1.52*v,tz+2.96+4.541*v],39.8],
   [[11.81+1.542*u,6.66+1.67*u,-7.15+.11*u],[tx,10.557+1.96*v,tz+2.86+5.395*v],38.9]
  ]
  for(const args of options)views.push({frame,pose:position(idx,...args)})
 }
}
await grid({views,url,queries:[query+'&capture'],source,width:576,root:'qa/duman/vault',thumb:363,cols:3})
