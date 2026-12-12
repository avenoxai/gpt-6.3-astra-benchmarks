import {face} from './grid.mjs'
import {smooth} from '../src/route'
import {time,type State} from '../src/sim'

// The freely moving yellow streamer is the same silk over the gold channel.
// Arc tracing the embroidered iris until it takes the shape of the dial.
export function iris(u:number){
 const q=u*(1.51-.51*u),b=u*u*(2.8-1.8*u)
 const cam=[-13.7+13.17*q,16.4+2.36*q,-410-5.21*q]
 const at=[1.8-.101*b,17.6+1.812*b,-424.4+3.695*b]
 return [...face(cam,at,35-14.09*u,-.198*b),.117]
}
export function landing(u:number){
 const q=u*u*(3.-2.*u)
 return face([8.25-.7*q,5.36,-1671.3-1.24*q],[5.9,5.39,-1680.1],36.47-q*1.5)
}

// Track the light source as well as the two silhouettes. The eye starts high
// enough to see the gap between the fore mast and the rising pectoral fin.
export function amber(g:State,u:number){
 const b=u*u*(3.-2.*u),a=.65*u+.35*b
 const x=(g.reunionX??-57)-5-31*a
 const y=20+7*a
 const z=-(g.reunionS??2070)+40+37*a
 return face([x,y,z],[x+15.5-1.35*b,5.53+14.14*b,z-108],45.5-2.4*b)
}
