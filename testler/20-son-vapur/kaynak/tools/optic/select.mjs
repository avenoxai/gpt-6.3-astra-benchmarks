import {states,query,source,url} from './states.mjs'
import {sceneAt,pose} from './frame.mjs'
import {harbour} from './tension.mjs'
import {dial} from './lens.mjs'
import {grid} from '../grid.mjs'
import fs from 'node:fs'
const refined=JSON.parse(fs.readFileSync('qa/optic/refined.json'))
const {socks}=harbour()
const views=[]
for(const f of [0,89]){
 const n=163,g=states[n+f]
 views.push({frame:g.n,pose:dial(g,f/89,[-31,33,.817,-.195,.119,-.012,.011,.006,.152,-2.7,3.8,34.5])})
}
for(const [index,sub] of [[4,0],[4,104],[1,0],[1,104]]){
 const {i,n,p}=refined[index],s=sceneAt(socks[i],n+sub)
 views.push({frame:n+sub,pose:pose(p,s,sub/104)})
}
await grid({root:'qa/optic/edges',queries:['capture&'+query],views,source,url,width:864,cols:2,thumb:524})
