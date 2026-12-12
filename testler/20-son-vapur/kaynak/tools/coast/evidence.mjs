import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const dir='qa/coast/'
const read=name=>JSON.parse(fs.readFileSync(dir+name+'.json','utf8'))
const {out}=read('samples'),rays=read('occlusion'),manual=read('first-pass')
const gallery=(photos,dest,cols,w)=>execFileSync('montage',[...photos.map(k=>dir+k+'.png'),'-tile',cols+'x','-geometry',w+'x+2+2','-background','#131623','-quality','96',dir+dest+'.jpg'])
const main=out.filter(r=>r.enabled&&!r.phase).sort((a,b)=>a.name.localeCompare(b.name))
const pairs=main.flatMap(q=>[out.find(r=>!r.enabled&&r.summary.n===q.summary.n).name,q.name])
gallery(pairs.slice(0,8),'pairs-a',2,636)
gallery(pairs.slice(8),'pairs-b',2,636)
gallery(['S','I','N','H','P'],'pulse',1,556)
const adjustments=[]
for(const r of rays.filter(q=>q.enabled&&!q.phase)){
 const chain=n=>{
  let now=0,max=0,stop=0
  for(const q of r.lights){
    if(q.obstructed||q.h<n[0]||q.lit<n[1]||q.meanY<q.median+n[2]){now=0;continue}
    now++
    if(now>=2&&now>=max){max=now;stop=q.d}
  }
  return {n:max,stop}
 }
 const easy=chain([1.8,2,25]),balanced=chain([2.2,3,35]),hard=chain([3.0,5,45])
 const photo=out.find(q=>q.name===r.name)
 const visible=photo.projected.filter(q=>q.v[1]<3.2)
 let matches=0
 const used=new Set()
 for(const [x,y] of manual.points[r.name].points||[]){
  const hit=visible.filter(q=>!used.has(q.id)).map(q=>({q,dist:Math.hypot(q.px[0]-x*832/684,q.px[1]-y*832/684)})).sort((a,b)=>a.dist-b.dist)[0]
  if(hit&&hit.dist<=7.5){used.add(hit.q.id);matches++}
 }
 adjustments.push({id:r.name,easy,balanced,hard,marks:manual.points[r.name].points?.length??0,matches})
}
console.log(adjustments)
fs.writeFileSync(dir+'sensitivity.json',JSON.stringify(adjustments,null,2))
