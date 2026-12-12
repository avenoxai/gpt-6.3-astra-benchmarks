import fs from 'node:fs'
import {state,step} from '../../src/sim.ts'
import {center,width,wind} from '../../src/route.ts'

export const url='http://127.0.0.1:4176/'
export const source='qa/r4/lab-g/tide-inner-8.json'
export const {keys}=JSON.parse(fs.readFileSync(source))
export const query='feel=tide'
export const states=[]
export function knots(v){return Math.abs(v)*3600/1852}
export function azimuth(v){return 2.24-4.48*Math.min(knots(v)/32,1)}
const g=state('tide')
function save(){
 const {x,n,a,s,v,spin,r,boost,horn,hits,cue,arrival,route}=g
 states.push({x,n,a,s,v,spin,r,boost,horn,hits,cue,arrival,route})
}
save()
for(const k of keys){step(g,k);save()}
const round=x=>+x.toFixed(3)
if(process.argv[1]?.endsWith('/optic/states.mjs')){
 const out=[]
 for(let i=0;i<states.length-89;i++){
  const a=states[i],b=states[i+89],d=knots(b.v)-knots(a.v)
  out.push({n:i,s:a.s,x:a.x,a:a.a,speed:a.v,end:b.v,d,deg:(azimuth(a.v)-azimuth(b.v))*180/Math.PI})
 }
 const filter=(sign=1)=>{
  const rows=[]
  for(const el of out.slice().sort((a,b)=>sign*(b.d-a.d))){
   if(rows.some(q=>Math.abs(q.n-el.n)<175))continue
   if(sign*el.d<1)break
   rows.push(el)
  }
  console.table(rows.slice(0,16).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,round(v)]))))
 }
 filter(1);filter(-1)
 console.log('Wind at the signal mast')
 for(const o of states.filter(a=>a.s>315&&a.s<447&&a.n%45===0)){
  const {x,s,a,n,v}=o,w=wind(3.75,418.65,n/60-.19)
  console.log([n,x,s,a,v,Math.hypot(x-3.75,s-418.65),w.x,w.z,Math.hypot(w.x,w.z)].map(round).join(' '))
 }
 console.log('inner; cues',states.filter(o=>o.cue==='horn').map(o=>[o.n,round(o.s)]))
}
