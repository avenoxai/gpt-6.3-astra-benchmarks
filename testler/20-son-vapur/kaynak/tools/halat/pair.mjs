import {face,grid} from '../grid.mjs'
import {url,source,query} from '../optic/states.mjs'
const views=[]
for(const frame of [11138,11206,11230,11238,11249,11260,11317]){
 const u=(frame-11138)/179,k=u*u*(3-2*u)
 const options=[
  [3.72-.52*k,2.52+.4*k,-1656.25-2.06*k,2.83+.69*k,2.23+.35*k,-1661.47-.68*k,38+4*k],
  [5.28-.73*k,4.25+.32*k,-1665.45+.95*k,2.86+.58*k,2.394+.317*k,-1661.1-.26*k,41+6*k]
 ]
 for(const a of options)views.push({frame,pose:[...face(a.slice(0,3),a.slice(3,6),a[6]),.045]})
}
await grid({root:'qa/halat/pair',views,source,url,queries:[query+'&capture'],cols:2,width:576,thumb:440})
