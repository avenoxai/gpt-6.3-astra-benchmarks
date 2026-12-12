import {grid,url,source,query,position,data} from './steam.mjs'
import * as T from 'three'
export function motion(snapshot,u,trial){
 const {tx,tz}=snapshot,v=u*u*(3-2*u)
 const options=[
  [[9.2+2.05*u,4.91+1.84*u,-12.2-.46*u],[tx,10.23+1.87*v,tz+1.56+4.04*v],37.5],
  [[7.3+2.4*u,5.4+.3*u,-10.67-4.215*u],[tx,10.82+1.65*v,tz+2.7+2.64*v],37.7],
  [[11.55+.05*u,5.7+.35*u,-11.56+1.92*u],[tx,10.6+1.51*v,tz+2.17+4.25*v],34.7]
 ]
 return options[trial]
}
export function measure(snapshot,track){
 const {lips,cx,cy,cz}=snapshot
 const [camera,target,fov]=track
 const c=new T.PerspectiveCamera(fov,16/9,.059,8600)
 c.position.fromArray(camera);c.lookAt(...target);c.updateProjectionMatrix();c.updateMatrixWorld()
 const project=a=>{
  const p=new T.Vector3(...a).project(c)
  return [(p.x+1)*.5,(1-p.y)*.5]
 }
 const edge=lips.map(a=>{
  let x0=1,x1=0,y0=1,y1=0
  for(let j=0;j<40;j++){
   const t=j*Math.PI/20,[x,y]=project([a[0]+.822*Math.cos(t),a[1]-.05-.066*Math.sin(t),a[2]+.822*Math.sin(t)])
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
  }
  return {x0,x1,y0,y1}
 })
 const contact=Number.isFinite(cx)?project([cx,cy,cz]):null
 return {edge,contact}
}
export async function check(first,frames,ids,folder,move=motion){
 const views=[],quality=ids.map(()=>[])
 for(let k=0;k<frames;k++){
  const frame=first+k,u=k/(frames-1),s=data[frame]
  for(const [i,id] of ids.entries()){
   const pose=move(s,u,id)
   quality[i].push(measure(s,pose))
   if([0,16,28,43,57,71,83,frames-1].includes(k))views.push({frame,pose:position(s.idx,...pose)})
  }
 }
 for(const [i,id] of ids.entries()){
  const q=quality[i],edge=q.flatMap(t=>t.edge)
  const e={id,
   right:Math.max(...edge.map(e=>e.x1)),left:Math.min(...edge.map(e=>e.x0)),
   bottom:Math.max(...edge.map(e=>e.y1)),small:Math.min(...edge.map(e=>e.x1-e.x0)),big:Math.max(...edge.map(e=>e.x1-e.x0)),
   contact:q.at(-1).contact}
  console.log(e)
 }
 if(!process.env.METRIC)await grid({views,url,queries:[query+'&capture'],source,width:576,root:'qa/duman/'+folder,thumb:437,cols:ids.length})
}
if(process.argv[1]?.endsWith('/duman/sight.mjs'))await check(3086,98,[0,1,2],'sight')
