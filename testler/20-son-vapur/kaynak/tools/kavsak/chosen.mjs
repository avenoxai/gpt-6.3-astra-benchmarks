import {face,grid} from '../grid.mjs'
import {url,source} from './compare.mjs'
import fs from 'node:fs'
export const start=2143
export const shots=Array.from({length:180},(_,i)=>{
 const u=i/179, bend=u*(1-u)
 // The crane drifts starboard as the steamship turns into the left-hand channel.
 // Both routes separate around the mosque while the revolving light clears the bridge.
 const camera=[-17.15+3.8*u-5.95*bend,17.1+5.45*u+.94*bend,-285.4-18.95*u-5.3*bend]
 const aim=[17.85-5.65*u,6.62+6.52*u+.55*bend,-410.35-21.76*u]
 return face(camera,aim,44.8)
})
if(process.argv[1]?.endsWith('chosen.mjs')){
 const frames=[0,23,45,67,90,112,134,157,179]
 const views=frames.map(i=>({frame:start+i,pose:shots[i]}))
 await grid({root:'qa/kavsak/review',url,source,views,width:800,thumb:510,queries:['capture'],cols:3})
 fs.writeFileSync('qa/kavsak/candidate.json',JSON.stringify({start,shots}))
}
