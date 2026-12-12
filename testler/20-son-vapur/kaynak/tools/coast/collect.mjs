import fs from 'node:fs'
import {chrome} from '../browser.mjs'
import {execFileSync} from 'node:child_process'
const dir='qa/coast/'
const source='qa/r4/lab-g/tide-inner-8.json'
const {keys}=JSON.parse(fs.readFileSync(source,'utf8'))
const slots=[6623,6999,7375,7751,8503,9255,10007,10383]
const phase=[7631,7691,7841,7901]
const width=832,height=468
const names='CLTSINHPRFBMQEGAOKDJ'.split('')
const out=[]
const browser=await chrome()
try{
 const page=await browser.newPage({viewport:{width,height}})
 const errors=[]
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 page.on('pageerror',msg=>{errors.push(String(msg))})
 await page.goto('http://127.0.0.1:4176/?qa')
 await page.waitForFunction(()=>!!window.sv)
 await page.evaluate(({keys,width,height})=>{window.inputs=keys;window.sv.resize(width,height)},{keys,width,height})
 for(const enabled of [true,false]){
  await page.evaluate(()=>window.sv.reset())
  let prev=0
  for(const n of [...slots,...enabled?phase:[]].sort((a,b)=>a-b)){
   const data=await page.evaluate(({n,prev,enabled})=>{
    const api=window.sv
    const segment=window.inputs.slice(prev,n)
    api.advance(enabled?segment:segment.map(k=>k&~16))
    const pose=api.draw().p
    const {scene,camera,renderer}=api.world
    const list=scene.children.filter(q=>q.isInstancedMesh&&q.instanceMatrix.count===80)
    const obj=list.find(q=>q.geometry.type==='SphereGeometry')
    const info=list.map(q=>[q.geometry.type,q.count,q.material.type])
    const projected=[]
    if(obj){
     const m=obj.matrixWorld.clone(),v=obj.position.clone()
     const project=(pos)=>{
      const q=pos.clone().project(camera)
      return [(q.x+1)*.5*renderer.domElement.width,(1.-q.y)*.5*renderer.domElement.height]
     }
     for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,m);v.setFromMatrixPosition(m)
      const at=project(v),head=project(v.clone().set(0,.528,0).applyMatrix4(m))
      const foot=project(v.clone().set(0,-.528,0).applyMatrix4(m))
      const diameter=Math.hypot(head[0]-foot[0],head[1]-foot[1])
      const tint=[...obj.instanceColor.array.slice(i*3,i*3+3)]
      projected.push({id:i,v:v.toArray(),px:at,h:diameter,tint})
     }
    }
    const g=api.get()
    const summary={n:g.n,x:g.x,s:g.s,a:g.a,v:g.v,horn:g.horn,hs:g.hs,hx:g.hx,cam:g.cam,fog:scene.fog.density}
    const b64=renderer.domElement.toDataURL('image/png').split(',')[1]
    return {summary,pose,projected,info,b64}
   },{n,prev,enabled})
   prev=n
   const name=names[out.length]
   const {b64,...rest}=data
   if(rest.summary.n!==n)throw Error('mismatched tick')
   fs.writeFileSync(dir+name+'.png',Buffer.from(b64,'base64'))
   out.push({name,enabled,phase:phase.includes(n),...rest})
   fs.writeFileSync(dir+'samples.json',JSON.stringify({width,height,source,out,errors},null,2))
  }
 }
 console.log('shots',out.length,'errors',errors.length,'batches',out[0].info)
}finally{await browser.close()}
for(let row=0;row<4;row++){
 const files=[...names].sort().slice(row*5,(row+1)*5).map(n=>dir+n+'.png')
 execFileSync('montage',[...files,'-tile','1x','-geometry','684x385+1+1','-background','#041222','-quality','96',dir+'blind-'+row+'.jpg'])
}
