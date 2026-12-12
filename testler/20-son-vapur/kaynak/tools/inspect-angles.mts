import * as T from 'three'
import fs from 'node:fs'
import {gameCamera} from '../src/camera'
import {state,step} from '../src/sim'
import {grid} from './grid.mjs'
const root=process.argv[2]||'qa/r4/boom-c'
const cam=process.argv[3]||'sweep'
const c=new T.PerspectiveCamera(50,16/9,.06,1700)
const pose=gameCamera(c,{root:new T.Object3D(),eye:new T.Vector3()},new URLSearchParams({cam}))
const source='qa/r4/lab-f/tide-inner-8.json'
const {keys}=JSON.parse(fs.readFileSync(source))
const views=[]
for(const f of Object.values(JSON.parse(fs.readFileSync('qa/r4/boom-a/near.json')).faults)){
 const g=state()
 for(const k of keys.slice(0,f.frame))step(g,k)
 views.push({frame:f.frame,pose:pose(g,f.look*Math.PI/180,f.tilt,'play')})
}
await grid({source,queries:[''],root:root+'/proof',width:1280,cols:3,thumb:332,views,url:process.env.URL||'http://127.0.0.1:4176/'})
