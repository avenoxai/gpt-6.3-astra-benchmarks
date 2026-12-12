import {states,query,source,url} from './states.mjs'
import {sceneAt,pose} from './frame.mjs'
import {harbour} from './tension.mjs'
import {dial,variants} from './lens.mjs'
import {grid} from '../grid.mjs'
import fs from 'node:fs'
const trial=process.argv[2]||'test'
const candidates=JSON.parse(fs.readFileSync('qa/optic/candidates.json'))
const {socks}=harbour()
const views=[]
for(const [i,f] of [[0,48],[1,48],[2,49],[3,57]]){
 const {n,p}=variants[i],g=states[n+f]
 views.push({frame:g.n,pose:dial(g,f/89,p)})
}
for(const i of [5,4,3,9]){
 const {i:flag,n,p}=candidates[i],s=sceneAt(socks[flag],n+52)
 views.push({frame:n+52,pose:pose(p,s,.5)})
}
await grid({root:'qa/optic/'+trial,queries:['capture&'+query],views,source,url,width:864,cols:2,thumb:515})
