import {state,step,type State} from '../src/sim'
import {overture,interpolate} from '../src/opening'
import {smooth} from '../src/route'
import {insignia} from '../src/mark'
import {audioFrame} from '../src/track'
import {station,reply,reunion} from '../qa/critique/shots.mts'
import {position,arches} from '../art/steam/frame.mjs'
import {lull} from './lull.mts'
import {iris,landing,amber} from './direct.mts'
import {face,relative} from './grid.mjs'
import {capture} from './film.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
const hash=(p:string)=>createHash('sha256').update(readFileSync(p)).digest('hex')
const tape='qa/r4/lab-g/tide-inner-8.json'
function timeline(source:string) {
 const {keys,view=[]}=read(source)
 const g=state(),frames=[]
 let i=0,yaw=0,pitch=0
 for(let n=0;n<=keys.length;n++){
  if(n){step(g,keys[n-1]);assert.equal(g.n,n)}
  while(i<view.length&&view[i][0]<n){yaw=view[i][1];pitch=view[i++][2]}
  frames.push({...g,yaw,pitch,wake:[],alarms:[]})
 }
 return {keys,frames}
}
// The canted bow uses the real angular velocity at the S bend.
// The orbit is a lens motion. It never modifies the in-game hull transform.
export function heel(g:State,u:number,port=false){
 const side=port?-1:1
 const cam=[side*(-4.9+2.7*u),1.21+.69*u,-20.6-2.59*u]
 const at=[.18,3.51+.79*u,-7.88]
 return [...relative(g,{cam,at,fov:48+.95*u,roll:0}),.07]
}
export function steam(g:State,u:number,side=1){
 const {x,s,az}=arches[0],c=Math.cos(az),d=Math.sin(az),a=g.x-x,b=s-g.s
 const tx=a*c+b*d,tz=b*c-a*d
 const offset=-8.55+16.61*u
 return position(0,[side*(13.3+.52*Math.sin(Math.PI*u)),6.99+2.72*u,tz+offset],
   [tx,7.67+.96*u,tz+offset*.23],48.7+6.95*Math.sin(u*Math.PI),.008*Math.sin(2*Math.PI*u))
}
const skyline=[
 [4.55,1.23,2.8,18.75,-1.24,5.75,-2.2,53],
 [5.22,6.41,1.52,20.82,.59,4.91,-.09,52],
 [6.40,15.48,.84,15.27,.49,4.36,-.31,59],
 [7.13,19.37,1.34,13.2,.28,4.71,-.31,56],
 [7.92,23.60,6.3,11.29,3.21,2.55,1.27,51],
 [8.72,24.46,20.11,9.66,5.71,-2.63,1.7,52],
 [9.60,15.67,36.7,8.01,5.8,-5.15,1.51,52],
 [10.48,10.11,37.1,11.41,4.94,-5.25,.91,52],
 [11.41,6.82,23.21,24.91,1.86,.12,-1.87,51],
 [12.09,7.46,11.4,31.25,1.49,3.71,-6.22,49.9]
]
function secondOpening(f:number){
 const [x,y,z,tx,ty,tz,lens]=interpolate(skyline,f/60)
 return [...face([x,y,z],[tx,ty,tz],lens),.094]
}
type Plan=Record<string,any>
type Eye=(g:State,u:number,i:number)=>number[]|undefined
export function plan(id:string){
 const A=id!=='B',revised=!['A','B'].includes(id)
 const gameSource=A?'qa/r6/actual/keys.json':'qa/r4/rough/keys.json'
 const base=timeline(tape),game=timeline(gameSource)
 const film:Plan[]=[],mix:Plan[]=[],cuts:Plan[]=[]
 const start=(name:string,n:number,length:number,track=0)=>{
  cuts.push({name,f:film.length,at:film.length/60,n,length,track})
 }
 const opening=(name:string,until:number,custom=false)=>{
  start(name,film.length-750,until-film.length,-1)
  for(let f=film.length;f<until;f++){
   const g=overture(f/60)
   film.push(custom?{state:g,n:g.n,pose:secondOpening(f)}:{n:f,opening:'glass'})
   const divisions=Number(process.env.STEPS||(['E','F'].includes(id)?9:0))
   if(divisions>1&&f>=151&&f<297){
    const span=Number(process.env.SPAN||.254)*smooth(151,188,f)*(1-smooth(244,297,f))
    if(span>.009)Object.assign(film.at(-1),{samples:divisions,span,clock:g})
   }
   mix.push(audioFrame(g))
  }
 }
 opening('çay',125)
 opening('pirinç',A?720:284)
 if(!A)opening('kıçtan',720,true)
 const add=(name:string,n:number,count:number,eye?:Eye,live=false)=>{
  start(name,n,count,+live)
  const from=live?game:base
  for(let i=0;i<count;i++){
   const g=from.frames[n+i],{x,s,a,v,spin,cam,r,boost,horn,child,mother,cue,yaw,pitch}=g
   const item:Plan={n:g.n,track:+live,pose:eye?.(g,i/(count-1),i),match:{x,s,a,v,spin,cam,r,boost,horn,child,mother,cue}}
   if(live){
    assert(!cam&&!eye&&!g.hits)
    Object.assign(item,{yaw,pitch})
   }
   film.push(item);mix.push(audioFrame(g))
  }
 }
 const sourceCue=game.frames.find(g=>g.cue==='horn'&&g.s>465&&g.s<523)
 assert(sourceCue,'no horn crossing')
 const follow=sourceCue.n-(A?289:238)
 add('dümen',follow,600,undefined,true)
 assert.equal(film.length,1320)
 const lock=(name:string,path:string,first=0,count?:number)=>{
  const pack=read('qa/'+path+'.json')
  const d=count??pack.shots.length-first
  assert(first>=0&&first+d<=pack.shots.length)
  add(name,(pack.first??pack.start)+first,d,(_,__,k)=>pack.shots[k+first])
 }
 if(revised){
  add('tulum',3020,86,(_,u)=>iris(u))
  lock('hız','optic/ibre',0,80)
  add('baş',3892,54,(g,t)=>heel(g,t))
  lock('buhar','duman/lock')
  lock('iki yol','kavsak/lock',0,162)
 }else if(A){
  lock('tulum','optic/balik',5,90)
  lock('hız','optic/ibre',10,64)
  add('baş',3900,48,(g,t)=>heel(g,t))
  add('buhar',3061,98,(g,t)=>steam(g,t))
  lock('iki yol','kavsak/lock')
 }else{
  lock('iki yol','kavsak/lock',0,150)
  lock('hız','optic/ibre',0,85)
  lock('tulum','optic/balik',21,80)
  add('baş',3886,64,(g,t)=>heel(g,t,true))
  add('buhar',3058,101,(g,t)=>steam(g,t,-1))
 }
 assert.equal(film.length,1800)
 if(A){
  add('yanaşma',11084,62)
  lock('halat','halat/lock',8,revised?121:108)
  if(revised)add('fener',11267,147,(_,u)=>landing(u))
  else add('fener',11254,160,()=>station())
  add('yankı',11414,252,g=>id==='F'?lull(g,5):process.env.LULL?lull(g,+process.env.LULL):reply(g))
  add('iki ışık',14322,378,revised?amber:g=>reunion(g))
 }else{
  lock('halat','halat/lock',0,121)
  add('fener',11259,115,(_,u)=>face([8.75-.95*u,5.31,-1669.4-3.1*u],[5.9,5.32,-1680],39.6-3.3*u))
  add('boşluk',11374,105)
  add('yankı',11479,259,g=>reply(g))
  add('iki ışık',14310,360)
 }
 assert.equal(film.length,2760)
 start('yaldız',0,120,-2)
 for(let n=0;n<120;n++){
  film.push({title:n})
  mix.push({...mix.at(-1),cue:n===4?'end':'',speed:0,rudder:0,thrust:0})
 }
 assert.equal(film.length,2880)
 for(const c of cuts)film[c.f].cut=true
 for(let i=0;i<2880;i++){mix[i].movie=i/60;mix[i].t=i/60}
 const title={variant:A?'yaldiz':'yakamoz',svg:insignia()}
 const turns=game.keys.slice(follow-1,follow+599)
 const movement=film.slice(720,1320)
 const counts={length:turns.length,port:turns.filter((k:number)=>k&4).length,starboard:turns.filter((k:number)=>k&8).length,
  horn:turns.filter((k:number)=>k&16).length,panSamples:new Set(movement.map(m=>m.yaw)).size}
 assert(counts.port+counts.starboard>0&&counts.horn)
 const records={id,shutter:film.map((v,i)=>v.samples?[i,v.samples,v.span]:null).filter(Boolean),source:tape,gameSource,tape:hash(tape),keyboard:hash(gameSource),counts,cuts,variant:title.variant,
  cues:mix.flatMap((g,i)=>g.cue?[[i,g.cue]]:[])}
 return {program:{id,timeline:film,game:game.keys,title},mix,records,cuts}
}
export async function reel(id:string,dest:string,width:number,from=0,until=2880){
 const {program,records}=plan(id)
 mkdirSync(dirname(dest),{recursive:true})
 writeFileSync(dest+'-plan.json',JSON.stringify({...records,from,until},null,2))
 program.timeline=program.timeline.slice(from,until)
 console.log(id,records.counts,records.cues)
 if(!width)return
 await capture({program,source:tape,dest,width,collect:true,duration:(until-from)/60,url:process.env.URL||'http://127.0.0.1:4176/'})
}
if(import.meta.url===new URL('file://'+process.argv[1]).href){
 const [id='A',dest='qa/r6/'+id,width='832',from='0',until='2880']=process.argv.slice(2)
 await reel(id,dest,+width,+from,+until)
}
