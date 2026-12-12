import fs from 'node:fs'
import {chrome} from '../browser.mjs'
import {execFileSync} from 'node:child_process'
const base='qa/coast/'
const dir=base+'lift/'
const {source,out:old}=JSON.parse(fs.readFileSync(base+'samples.json'))
const {keys}=JSON.parse(fs.readFileSync(source))
const slots=old.filter(q=>q.enabled&&!q.phase)
const cabin='LNRB'
const motion=process.argv[2]==='motion',refine=process.argv.includes('--refine'),profiles=refine?[2]:[0,1,2]
const shots=[]
for(const q of slots){
 const n=q.summary.n
 if(motion&&q.name!=='B')continue
 const times=motion?Array.from({length:25},(_,i)=>n-126+10*i):[n]
 for(const time of times)for(const inside of cabin.includes(q.name)?[false,true]:[false]){
  if(motion&&inside&&(time-n+126)%20)continue
  const id=(inside?'K':'D')+q.name+(motion?String(time-n+126).padStart(3,'0'):'')
  shots.push({q,n:time,inside,id})
 }
}
const width=motion?672:832,height=width*9/16
const results=[],errors=[]
const browser=await chrome()
try{
 const page=await browser.newPage({viewport:{width,height}})
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto('http://127.0.0.1:15481/?qa')
 await page.waitForFunction(()=>!!window.sv)
 await page.evaluate(({keys,width,height})=>{
  window.inputs=keys;window.sv.resize(width,height)
  window.sv.reset()
 },{keys,width,height})
 let prev=0
 for(const {q,n,id,inside} of shots){
  await page.evaluate(({prev,n,inside})=>{
   const app=window.sv
   app.advance(window.inputs.slice(prev,n))
   app.get().cam=inside
  },{prev,n,inside})
  prev=n
  for(const mode of profiles){
   const data=await page.evaluate(mode=>{
    window.__lift=mode
    const api=window.sv
    const {p:pose}=api.draw()
    const {camera,scene,renderer}=api.world
    const lamps=scene.children.find(a=>a.isInstancedMesh&&a.instanceMatrix.count===80&&a.geometry.type==='SphereGeometry')
    const M=lamps.matrixWorld.clone(),v=lamps.position.clone()
    function project(pos){
     const p=pos.clone().project(camera)
     return [(1+p.x)*.5*renderer.domElement.width,(1-p.y)*.5*renderer.domElement.height]
    }
    const projected=[]
    for(let i=0;i<lamps.count;i++){
     lamps.getMatrixAt(i,M);v.setFromMatrixPosition(M)
     const tint=[...lamps.instanceColor.array.slice(i*3,i*3+3)]
     if(tint[1]/tint[0]<.2)continue
     const head=project(v.clone().set(0,.528,0).applyMatrix4(M))
     const foot=project(v.clone().set(0,-.528,0).applyMatrix4(M))
     const h=Math.hypot(head[0]-foot[0],head[1]-foot[1])
     const depth=Math.hypot(camera.position.x-v.x,camera.position.z-v.z)
     const depression=Math.atan2(camera.position.y-v.y,depth)*180/Math.PI
     const horizon=project(v.clone().setY(camera.position.y))
     projected.push({id:i,v:v.toArray(),px:project(v),h,depression,horizon,tint})
    }
    const g=api.get()
    const summary={n:g.n,x:g.x,s:g.s,a:g.a,v:g.v,horn:g.horn,hs:g.hs,hx:g.hx,cam:g.cam,fog:scene.fog.density}
    const b64=renderer.domElement.toDataURL('image/png').split(',')[1]
    return {summary,pose,projected,b64}
   },mode)
   const name=id+mode
   const {b64,...row}=data
   if(!motion&&(!inside&&JSON.stringify(q.pose)!==JSON.stringify(row.pose)||Math.abs(q.summary.s-row.summary.s)>1e-7))throw Error('mismatch '+name)
   fs.writeFileSync(dir+name+'.png',Buffer.from(b64,'base64'))
   results.push({name,mode,id,inside,...row})
  }
 }
 if(refine){
  const previous=JSON.parse(fs.readFileSync(dir+'draft/'+(motion?'motion':'static')+'.json'))
  results.push(...previous.out.filter(q=>q.mode!==2))
  results.sort((a,b)=>a.summary.n-b.summary.n||a.inside-b.inside||a.mode-b.mode)
 }
 fs.writeFileSync(dir+(motion?'motion':'static')+'.json',JSON.stringify({width,height,source,out:results,errors},null,2))
 console.log('frames',results.length,'errors',errors)
}finally{await browser.close()}
if(!motion){
 for(const [i,ids] of [['follow-1',['DB','DC','DF','DL']],['follow-2',['DM','DN','DR','DT']],['cabin',['KB','KL','KN','KR']]]) {
  const images=ids.flatMap(id=>[0,1,2].map(k=>dir+id+k+'.png'))
  execFileSync('montage',[...images,'-tile','3x','-geometry','492x+2+2','-background','#0D1725','-quality','96',dir+i+'.jpg'])
 }
}
