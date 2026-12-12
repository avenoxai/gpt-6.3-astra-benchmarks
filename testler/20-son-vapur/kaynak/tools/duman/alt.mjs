import {check} from './sight.mjs'
export function settle(snapshot,u,trial){
 const {tx,tz}=snapshot,v=u*u*(3-2*u)
 const options=[
  [[8.62+1.41*u,5.33+.927*u,-10.14-4.81*u],[tx,10.68+1.871*v,tz+2.121+3.788*v],36.6],
  [[8.74+1.21*u,5.04+3.326*v,-10.52-4.54*u],[tx,10.6+1.866*v,tz+2.272+3.514*v],36.1],
  [[12.25-1.913*u,6.261+3.631*v,-5.15-9.131*u],[tx,10.418+2.196*v,tz+2.24+3.74*v],37.41]
 ]
 return options[trial]
}
if(process.argv[1]?.endsWith('/duman/alt.mjs'))await check(3083,98,[0,1,2],'alt',settle)
