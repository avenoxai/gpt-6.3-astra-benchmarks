import {grid,url,source,query,position,data} from './steam.mjs'
const first=3099,frames=98
const views=[]
for(const k of [0,16,32,48,64,80,97]){
 const frame=first+k,u=k/(frames-1),v=u*u*(3-2*u)
 const {tx,tz}=data[frame]
 const options=[
  [[11.76+u,8.04+1.47*u,-2.75-u*3.73],[tx,10.8+2.06*v,tz+2.91+8.68*v],36.4],
  [[-12.73-.32*u,7.07+2.55*u,6.97-6.8*u],[tx,10.91+1.72*v,tz+3.36+6.17*v],41],
  [[10.57+2.37*u,5.77+4.24*u,-7.64+6.08*u],[tx,10.52+2.55*v,tz+3.76+7.02*v],40.6],
  [[-12.4+3.4*u,7.74+1.92*u,-6.55-8.7*u],[tx,10.61+2.01*v,tz+3.07+6.7*v],38.5]
 ]
 for(const args of options)views.push({frame,pose:position(0,...args)})
}
await grid({views,url,queries:[query+'&capture'],source,width:576,root:'qa/duman/pair',thumb:377,cols:4})
