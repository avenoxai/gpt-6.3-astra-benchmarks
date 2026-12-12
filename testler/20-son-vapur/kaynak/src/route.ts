// World: y up, s = -z. Width is half the channel, in metres.
export const clip=(a:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,a))
export const smooth=(a:number,b:number,x:number)=>{const p=clip((x-a)/(b-a));return p*p*(3-2*p)}
export function center(s:number,outer=false){
 const d=smooth(310,670,s)*(1-smooth(735,1090,s))
 return 53*smooth(20,200,s)-53*smooth(200,420,s)
 + (outer ? 265*d+54*Math.sin((s-320)*.014)*d : -104*d+19*Math.sin((s-415)*.021)*d)
 + 52*Math.sin((s-1090)*.0114)*smooth(1090,1240,s)*(1-smooth(1430,1630,s))
 - 65*smooth(1710,2030,s)+57*smooth(2030,2220,s)
}
export function width(s:number,outer=false){
 if(outer&&s>310&&s<1090) return 57
 return 43+12*smooth(230,350,s)-37*smooth(360,430,s)*(1-smooth(960,1050,s))-26*smooth(1110,1230,s)*(1-smooth(1490,1620,s))+20*smooth(1710,1900,s)
}
export function tangent(s:number,o=false){return Math.atan((center(s+3,o)-center(s-3,o))/6)}
export function wind(x:number,s:number,t:number){
 const o=s>310&&s<1090&&x>(center(s)+center(s,true))/2
 const a=course(s,o),v=(o?3.5:6)+1.1*Math.cos(s*.018+t*.32)
 return {x:Math.sin(a)*v+1.2*Math.sin(s*.037+t*.5),z:-Math.cos(a)*v}
}
export const berths=[510,852]
export const rocks=[ [1155,14,6],[1235,-14,9],[1310,12,6],[1395,-12,7],[1476,15,8],[1545,-22,10] ]
// The fairway weaves around the rock faces. The stone banks themselves do
// not move. Cloth, drifting lights, current and the short echo use this bend.
const buoyOffsets=[-2.75,5.4,-4.65,5.65,-2.7,1.46]
export function fairway(s:number,outer=false){
 let x=center(s,outer)
 if(s>1106&&s<1592){
  for(let i=0;i<rocks.length;i++){
   const a=Math.abs(s-rocks[i][0])
   if(a<46)x+=buoyOffsets[i]*(1-smooth(2,46,a))
  }
 }
 if(s>1592&&s<1748)x-=1.38*smooth(1592,1631,s)*(1-smooth(1660,1690,s))
 return x
}
export function course(s:number,o=false){
 if(s<1100||s>1754)return tangent(s,o)
 return Math.atan((fairway(s+3,o)-fairway(s-3,o))/6)
}
export function random(seed:number){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
