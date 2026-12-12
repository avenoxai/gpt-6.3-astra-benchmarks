import {check} from './sight.mjs'
export function lower(snapshot,u,trial){
 const {tx,tz}=snapshot,v=u*u*(3-2*u)
 const options=[
  [[8.796+.99*u,5.252-1.94*v,-10.34+1.262*u],[tx,10.81+1.18*v,tz+2.33+3.56*v],38.46],
  [[8.942+2.127*u,5.63-.67*u,-10.274+.641*u],[tx,10.653+1.49*v,tz+2.136+3.493*v],37.98],
  [[8.814+1.42*u,5.182+1.570*u,-10.86-3.141*u],[tx,10.676+1.641*v,tz+2.256+3.433*v],37.041]
 ]
 return options[trial]
}
if(process.argv[1]?.endsWith('/duman/lower.mjs'))await check(3083,98,[0,1,2],'lower',lower)
