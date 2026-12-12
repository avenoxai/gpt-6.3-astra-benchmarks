import {chrome} from './browser.mjs'
import {grid,face} from './grid.mjs'
import fs from 'node:fs'
const root=process.argv[2]||'qa/r3/windows'
const url=process.env.URL||'http://127.0.0.1:4176/'
const browser=await chrome()
const p=await browser.newPage()
await p.goto(url+'?qa')
await p.waitForFunction(()=>!!window.sv)
const keys=JSON.parse(fs.readFileSync('qa/inner.json','utf8')).keys
const poses=await p.evaluate(keys=>{
 const api=window.sv
 api.reset()
 api.advance(keys.slice(0,3420))
 api.draw('play')
 const {scene}=api.world
 const points=[]
 scene.traverse(o=>{
  const a=o.geometry?.attributes
  if(!a?.archUV||!a?.finish)return
  for(let j=0;j<a.position.count-3;j++){
   const lamp=a.finish.getX(j),finish=a.finish.getY(j)
   if(finish<8.81||finish>9||lamp<.24)continue
   const u=a.position,v=a.normal
   const x=(u.getX(j)+u.getX(j+3))*.5,y=(u.getY(j)+u.getY(j+3))*.5,z=(u.getZ(j)+u.getZ(j+3))*.5
   const ex=v.getX(j),ez=v.getZ(j)
   if(y>6&&y<17&&z< -519&&z> -677&&Math.abs(ex)>.59)points.push({x,y,z,ex,ez,lamp,finish,name:o.name,frame:3420})
   j+=3
  }
 })
 return points
},keys)
await browser.close()
const used=[]
poses.sort((a,b)=>b.lamp-a.lamp)
for(const a of poses)if(!used.some(b=>Math.abs(a.z-b.z)<8))used.push(a)
const views=used.slice(0,8).map(({x,y,z,ex,ez,frame},i)=>{
 const at=[x,y,z],scale=i>4?8.:3.5
 return {frame,pose:face([x+ex*scale,y-.47,z+ez*scale-.68],at,36)}
})
if(!views.length)throw Error('No windows found')
console.log(poses.length,views.length)
await grid({root,url,queries:[''],cols:3,thumb:390,views})
fs.writeFileSync(root+'/rooms.json',JSON.stringify(used,null,2))
