import {grid,url,source,query,position,data} from './steam.mjs'
const first=3095,frames=98
const views=[]
for(const k of [0,15,28,42,54,69,84,97]){
 const frame=first+k,u=k/(frames-1),v=u*u*(3-2*u)
 const {tx,tz}=data[frame]
 const options=[
  [[10.72-.69*u,7.08+1.83*u,6.18-5.82*u],[tx,10.95+1.49*v,tz+3.46+5.375*v],39.62],
  [[-12.63+1.26*u,7.97+1.74*u,-5.94+3.5*u],[tx,10.67+1.85*v,tz+2.95+5.319*v],40.3],
  [[-13.1+.78*u,7.22+1.39*u,5.62-6.21*u],[tx,10.871+1.51*v,tz+3.33+5.48*v],40.1],
  [[11.48-1.95*u,7.21+.94*u,-7.65-5.91*u],[tx,10.91+1.91*v,tz+3.64+5.234*v],38.6]
 ]
 for(const args of options)views.push({frame,pose:position(0,...args)})
}
await grid({views,url,queries:[query+'&capture'],source,width:576,root:'qa/duman/tune',thumb:395,cols:4})
