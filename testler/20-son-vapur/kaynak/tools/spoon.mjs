import {chrome} from './browser.mjs'
import fs from 'node:fs'
const b=await chrome()
try{
 const p=await b.newPage({viewport:{width:640,height:360}})
 await p.goto((process.env.URL||'http://127.0.0.1:4176/')+'?qa')
 await p.waitForFunction(()=>!!window.sv)
 const d=await p.evaluate(()=>{
  const a=window.sv,tea=a.world.tea,tray=tea.tray
  const spoon=tray.getObjectByName('Spoon_Handle')
  const glass=tray.getObjectByName('TulipGlass')
  const coords=(obj)=>{
   const pos=obj.geometry.attributes.position
   const pts=[]
   for(let i=0;i<pos.count;i++){
    let q=tray.position.clone().fromBufferAttribute(pos,i)
    q.applyMatrix4(obj.matrixWorld)
    tray.worldToLocal(q).multiplyScalar(1000)
    pts.push([q.y,Math.hypot(q.x,q.z),q.x,-q.z])
   }
   return pts
  }
  const results=[]
  for(const t of [0,.26,.44,.50,.55,34/60,.6,.67,.88,1,1.15,1.3,1.7,2.08,2.91]){
   a.intro(t)
   const pts=coords(spoon)
   const shell=coords(glass)
   // Inner wall radius by the closest vertical ring sample and linear interpolation.
   const radius=(y)=>{
    let above,below
    for(const pt of shell){
      if(pt[0]<40||pt[0]>107.29)continue
      if(pt[0]>=y&&(!above||pt[0]<above[0]-.001||Math.abs(pt[0]-above[0])<.001&&pt[1]<above[1]))above=pt
      if(pt[0]<y&&(!below||pt[0]>below[0]+.001||Math.abs(pt[0]-below[0])<.001&&pt[1]<below[1]))below=pt
    }
    const inner=[[19.38,58.45],[20.64,70.2],[23.65,82.2],[27.34,94.1],[30.5,101.7],[31.24,105.6],[31.28,107.38],[31.71,107.98]]
    const i=inner.findIndex(v=>v[1]>y)
    if(i>0){
     const a=inner[i-1],b=inner[i]
     return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])
    }
    return 80
   }
   const slices=pts.filter(q=>q[0]>58&&q[0]<108).map(q=>[radius(q[0])-q[1],...q])
   const min=slices.sort((a,b)=>a[0]-b[0])[0]
   const surface=pts.slice().sort((a,b)=>Math.abs(a[0]-96.7)-Math.abs(b[0]-96.7)).slice(0,14)
   const mean=[0,1,2,3].map(i=>surface.reduce((a,x)=>a+x[i],0)/surface.length)
   const round=x=>Math.round(x*1000)/1000
   results.push({t:round(t),clear:round(min[0]),y:round(min[1]),rad:round(min[2]),x:round(mean[2]),z:round(mean[3]),edge:slices.filter(v=>v[0]<0).length})
  }
  return results
 })
 console.table(d)
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(d,null,2))
}finally{await b.close()}
