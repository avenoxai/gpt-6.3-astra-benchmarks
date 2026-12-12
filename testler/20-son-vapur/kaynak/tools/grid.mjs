import {chrome} from './browser.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import * as T from 'three'
export function face(cam,target,fov=50,roll=0){
 const c=new T.PerspectiveCamera(fov,16/9,.05,1700)
 c.position.fromArray(cam);c.lookAt(...target);c.rotateZ(roll)
 return [...cam,...c.quaternion.toArray(),fov]
}
export function relative(g,{at=[0,3,0],cam=[9,9,31],fov=50,roll=0,world=false}={}){
 const angle=world?0:g.a,cs=Math.cos(angle),sn=Math.sin(angle)
 const p=([x,y,z])=>[g.x+x*cs-z*sn,y,-g.s+x*sn+z*cs]
 return face(p(cam),p(at),fov,roll)
}
export async function grid({root='qa/r1/lighting',width=1280,thumb=460,queries=['look=amber','look=indigo','look=jade'],views,source='qa/inner.json',url=process.env.URL||'http://127.0.0.1:5176/',fmt='jpg',cols=views.length}){
 fs.mkdirSync(root,{recursive:true})
 const b=await chrome(),{keys,init}=JSON.parse(fs.readFileSync(source)),images=[],report=[],errors=[]
 try{
 for(const [row,query] of queries.entries()){
  const page=await b.newPage({viewport:{width,height:width*9/16}})
  page.on('console',m=>{if(['warning','error'].includes(m.type())){console.log(m.text().slice(0,1200));if(m.type()==='error')errors.push(m.text())}})
  page.on('pageerror',e=>{console.log(e);errors.push(String(e))})
  await page.goto(url+'?qa&'+query)
  await page.waitForFunction(()=>window.sv!==undefined,null,{timeout:30000})
  await page.evaluate(keys=>window.gridKeys=keys,keys)
  if(init)await page.evaluate(init=>window.sv.set(init),init)
  let prev=init?.n||0,shot=false
  for(const [i,v] of views.entries()){
   const f=v.frame??Math.round(v.t*60)
   if(f<prev||shot){await page.evaluate(init=>init?window.sv.set(init):window.sv.reset(),init);prev=init?.n||0}
   shot=!!(v.intro||v.film)
   const state=await page.evaluate(keys=>{const x=window.sv;x.advance(keys);const {n,x:px,s,a,r,v,arrival,child,mother}=x.get();return {n,x:px,s,a,r,v,arrival,child,mother}},shot?[]:keys.slice(prev-(init?.n||0),f-(init?.n||0)))
   prev=f
   const pose=v.pose??(v.cam?(v.local||v.fixed?face(v.cam,v.at,v.fov,v.roll):relative(state,v)):undefined)
   if(v.local){v.mode='local';pose.push(v.near??.0045)}
   const output=await page.evaluate(({pose,mode,fmt,v})=>{
    const api=window.sv
    const meta=v.intro?api.intro(v.t):v.film?api.film(v.film,v.t,window.gridKeys):api.draw(mode??'play',pose)
    return {meta,data:document.querySelector('#world').toDataURL('image/'+(fmt==='jpg'?'jpeg':'png'),.97)}
   },{pose,mode:v.mode,fmt,v})
   const dest=root+'/'+String(row+1)+'-'+String(i+1).padStart(2,'0')+'.'+fmt
   fs.writeFileSync(dest,Buffer.from(output.data.split(',')[1],'base64'));images.push(dest)
   report.push({dest,query,...state,...output.meta})
  }
  console.log('row',row+1,query,'frames',views.length)
  await page.close()
 }
 if(errors.length)throw Error('browser errors, inspect output')
 fs.writeFileSync(root+'/poses.json',JSON.stringify(report,null,2))
 execFileSync('montage',[...images,'-tile',cols+'x','-geometry',thumb+'x+2+2','-background','#121620','-quality','94',root+'/sheet.jpg'])
 }finally{await b.close()}
}
if(process.argv[1]?.endsWith('/grid.mjs')){
 const views=[{t:0,cam:[31,6,13],at:[0,4,0],fov:52},{t:6,cam:[7.4,11.2,32],at:[1.6,3.7,-6],fov:48},{t:44,mode:'play'},{t:49,mode:'cabin'}]
 await grid({views,root:process.argv[2]||'qa/r1/lighting'})
}
