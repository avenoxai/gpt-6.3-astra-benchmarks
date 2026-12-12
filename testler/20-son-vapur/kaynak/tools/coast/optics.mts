import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fairway} from '../../src/route.ts'
import {angle,mist,bearing} from '../../src/sim.ts'
const dir='qa/coast/'
const read=(name:string)=>JSON.parse(fs.readFileSync(dir+name+'.json','utf8'))
const {width,height,out,errors}=read('samples')
const blind=read('first-pass'),pixelScale=width/blind.width
const {abs,PI,min,max,hypot,ceil,floor,round,sign}=Math
const band=5
const grade=(theta:number)=>abs(theta)<=band?0:sign(theta)
const round1=(n:number)=>+n.toFixed(1)
const report=[]
for(const row of out){
 const {name,summary:s,projected,enabled,phase}=row
 const frame=execFileSync('magick',[dir+name+'.png','-depth','8','RGB:-'],{maxBuffer:4*1024**2})
 if(frame.length!==width*height*3)throw Error(name+' crop')
 const at=(x,y)=>{
  const k=3*(y*width+x),R=frame[k],G=frame[k+1],B=frame[k+2]
  return {x,y,R,G,B,Y:round(.2126*R+.7152*G+.0722*B),warm:R-B}
 }
 const fog=mist(s)
 const rhumb=angle(Math.atan2(fairway(s.s+45)-s.x,45)-s.a)*180/PI
 const game=bearing(s)*180/PI
 const manual=blind.points[name]
 const lights=[]
 for(const q of projected.filter(l=>l.v[1]<3.2)){
   const [u,v]=q.px
   const d=-q.v[2]-s.s,m=hypot(q.v[0]-s.x,d)
   const near=[],far=[]
   const radius=max(1.25,q.h*.42)
   for(let y=floor(v)-10;y<=ceil(v)+10;y++)for(let x=floor(u)-10;x<=ceil(u)+10;x++){
    if(x<0||y<0||x>=width||y>=height)continue
    const dist=hypot(x+.5-u,y+.5-v)
    if(dist<=radius)near.push(at(x,y))
    if(dist>=max(4,q.h*1.05)&&dist<max(6.5,q.h*1.66))far.push(at(x,y))
   }
   if(!near.length||!far.length)continue
   const median=far.sort((a,b)=>a.Y-b.Y)[far.length>>1].Y
   const maxY=max(...near.map(p=>p.Y))
   const meanY=round(near.reduce((s,p)=>s+p.Y,0)/near.length)
   const warm=round(near.reduce((s,p)=>s+p.warm,0)/near.length)
   const lit=near.filter(p=>p.Y>median+42&&p.warm>=12).length
   const hit=manual.points?.some(([x,y])=>hypot(u-x*pixelScale,v-y*pixelScale)<7.5)??false
   const strong=q.h>=2.2&&lit>=3&&meanY>=median+35
   lights.push({d:round1(d),m:round1(m),px:[round(u),round(v)],h:round1(q.h),median,meanY,maxY,warm,lit,hit,strong})
 }
 const correct=manual.read==='track'?grade(rhumb)===manual.guess:undefined
 const match=manual.read==='track'?grade(game)===manual.guess:undefined
 const delay=enabled?round1(s.n/60-s.horn):null
 report.push({name,enabled,phase,n:s.n,s:round1(s.s),fog:round1(fog*100),delay,read:manual.read,correct,match,errHeading:round1(rhumb),errGame:round1(game),points:manual.points?.length??0,lights})
}
const logs=[]
for(const r of report){
 const seen=r.lights.filter(q=>q.hit),found=r.lights.filter(q=>q.strong)
 const info=[r.name,r.n,r.s,r.read,r.errHeading,r.errGame,r.correct,r.match,r.points,seen.map(q=>q.d).join(','),found.map(q=>q.d).join(',')]
 logs.push(info.join(' '))
}
fs.writeFileSync(dir+'optics.json',JSON.stringify(report,null,2))
console.log(logs.join('\n'))
console.log('errors',errors)
const pairs=out.filter(r=>r.enabled&&!r.phase)
for(const a of pairs){
 const b=out.find(q=>!q.enabled&&q.summary.n===a.summary.n)
 for(const k of ['n','x','s','a','v'])if(a.summary[k]!==b.summary[k])throw Error(a.name+' mismatch '+k)
 if(JSON.stringify(a.pose)!==JSON.stringify(b.pose))throw Error(a.name+' camera mismatch')
}
console.log('matched',pairs.length)
