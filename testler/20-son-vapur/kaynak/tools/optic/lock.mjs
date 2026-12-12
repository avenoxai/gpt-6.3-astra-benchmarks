import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {states,source,query,knots} from './states.mjs'
import {actor,sceneAt,pose,metric} from './frame.mjs'
import {harbour} from './tension.mjs'
import {dial,needle} from './lens.mjs'

const V=T.Vector3
const camera=new T.PerspectiveCamera(48,16/9,.025,8600)
const {socks}=harbour()
const hash=createHash('sha256').update(fs.readFileSync(source)).digest('hex')
const labels=['ibre','balik']

// Distances are in metres, focal length is expressed as vertical angle.
// Ease into the glass and slide across real brass while the needle rises.
const instruments=[-33,41,.844,-.098,.112,-.017,.018,-.010,.114,-2.7,3.8,34.5]
const tracking=[2.2236457546231785,10.61736470270236,8.219456030311,-1.3074319240705,1.156509080682,.087492943684,.482411827139,-.029889689165,59.62]
const mast=socks[15]
assert.equal(mast.kind,1)
assert(Math.abs(mast.at.z+873.76)<.02)

function pixel(v){
 const point=v.clone().project(camera)
 return [(point.x+1)*432,(1-point.y)*243]
}
function gauge(g,u){
 const shot=dial(g,u,instruments)
 const tr=actor(g),d=needle(g)
 const transform=v=>v.applyQuaternion(tr.q).add(tr.xyz)
 camera.position.fromArray(shot)
 camera.quaternion.fromArray(shot,3);camera.fov=shot[7]
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const pointer=pixel(transform(d.end)),hub=pixel(transform(d.center))
 let top=1e3,bottom=0,left=1e3,right=0
 for(let j=0;j<360;j++){
  const a=j*Math.PI/180
  const [x,y]=pixel(tr.place(.634+.222*Math.sin(a),5.762+.222*Math.cos(a),-5.15))
  top=Math.min(top,y);bottom=Math.max(bottom,y);left=Math.min(left,x);right=Math.max(right,x)
 }
 assert(top>10&&bottom<480&&pointer[0]>0&&pointer[1]>0)
 return {shot,metric:{n:g.n,ms:g.v,knots:knots(g.v),radians:d.a,pointer,hub,top,bottom,left,right}}
}
function silk(g,u){
 const s=sceneAt(mast,g.n,true),shot=pose(tracking,s,u),q=metric(shot,s)
 const {taut,length,wind,d,mouth,tail}=s.silk
 for(const {maxX,maxY,minX,minY} of [q.b,q.f])assert(minX>-.95&&maxX<.96&&minY>-.97&&maxY<.965)
 assert(q.xGap>.4)
 return {shot,metric:{n:g.n,wind,taut,metres:length,clothPx:q.L,mastToShip:d,eyeToShip:q.d,
  hullHeight:q.b.h*243,gapPx:q.xGap*432,fish:q.f,ferry:q.b,mouth:mouth.toArray(),tail:tail.toArray()}}
}
for(const [i,id] of labels.entries()){
 const first=i===0?163:4940,frames=i===0?90:105
 const pack={id,first,start:first/60,duration:frames/60,frames,fps:60,source,query,sha256:hash,mode:'play',shots:[]}
 const metrics=[]
 for(let j=0;j<frames;j++){
  const g=states[first+j],u=j/(frames-1)
  const {shot,metric}=(i?silk:gauge)(g,u)
  assert(shot.length===9&&shot.every(Number.isFinite))
  assert(Math.abs(Math.hypot(...shot.slice(3,7))-1)<1e-9)
  pack.shots.push(shot)
  metrics.push(metric)
 }
 const before=metrics[0],after=metrics.at(-1)
 const summary=i?{
  taut:[before.taut,after.taut],wind:[before.wind,after.wind],contact:[before.mastToShip,after.mastToShip],
  hullHeight:[before.hullHeight,after.hullHeight],gapMin:Math.min(...metrics.map(m=>m.gapPx)),
  size:[before.clothPx,after.clothPx],minSize:Math.min(...metrics.map(m=>m.clothPx))
 }:{
  knots:[before.knots,after.knots],travel:(before.radians-after.radians)*180/Math.PI,
  pointer:[before.pointer,after.pointer],topMargin:Math.min(...metrics.map(m=>m.top)),bottomMargin:486-Math.max(...metrics.map(m=>m.bottom))
 }
 console.log(id,summary)
 fs.writeFileSync('qa/optic/'+id+'.json',JSON.stringify(pack))
 fs.writeFileSync('qa/optic/'+id+'-metrics.json',JSON.stringify({summary,metrics}))
}
