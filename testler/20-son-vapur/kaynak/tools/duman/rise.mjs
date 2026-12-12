import {grid,url,source,query,position,data} from './steam.mjs'
const frames=98,views=[]
for(const k of [0,18,32,43,57,72,85,97]){
 const frame=3089+k,u=k/97,v=u*u*(3-2*u)
 const {idx,tx,tz}=data[frame]
 const options=[
  [[8.47+1.54*u,4.833+1.41*u,-12.32-1.05*u],[tx,10.25+1.923*v,tz+2.36+4.387*v],36.62],
  [[10.782+1.71*u,6.64+1.66*u,-7.39-1.65*u],[tx,10.654+1.723*v,tz+2.32+4.608*v],36.51],
  [[9.69+1.095*u,6.2+1.95*u,11.1-4.75*u],[tx,10.727+1.895*v,tz+2.718+4.887*v],36.74],
  [[-12.22+.7*u,6.86+1.16*u,-7.72-3.68*u],[tx,10.482+1.893*v,tz+2.48+4.467*v],36.8]
 ]
 for(const args of options)views.push({frame,pose:position(idx,...args)})
}
await grid({views,url,queries:[query+'&capture'],source,width:576,root:'qa/duman/rise',thumb:395,cols:4})
