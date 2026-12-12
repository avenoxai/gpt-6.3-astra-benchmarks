import {check} from './sight.mjs'
export function roof(snapshot,u,trial){
 const {tx,tz}=snapshot,v=u*u*(3-2*u)
 const options=[
  [[10.77+4.28*v,5.54-1.31*u,-8.233+4.628*v],[tx,10.5+1.853*v,tz+2.193+4.951*v],37.52],
  [[12.35+2.66*u,4.37+1.222*u,3.581-7.32*u],[tx,10.36+2.013*v,tz+2.339+5.471*v],37.27],
  [[8.251-.59*u,4.614+.511*u,-10.21-4.674*u],[tx,10.72+1.482*v,tz+2.44+2.758*v],38.42]
 ]
 return options[trial]
}
if(process.argv[1]?.endsWith('/duman/roof.mjs'))await check(3083,98,[0,1,2],'roof',roof)
