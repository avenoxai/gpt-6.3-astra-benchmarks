import assert from 'node:assert/strict'
import fs from 'node:fs'
import {state,step,cool,K} from '../src/sim'
import {Keyboard,newTrip} from '../src/record'
const folder=process.argv[2]||'qa/r4/pulses'
fs.mkdirSync(folder,{recursive:true})
const suites=[]
for(const gap of [0,1,2,3,4,5,12,355,359,360,361]){
 const h=new Keyboard(),g=state(),tape=newTrip()
 const tap=()=>{for(const k of ['KeyR','Space','KeyC']){h.down(k);h.up(k)}}
 for(let i=0;i<375;i++){
  if(i===0)tap()
  if(i===gap)tap()
  const k=h.take(g.prev)
  tape.keys.push(k)
  step(g,k)
 }
 assert.equal(g.cam,false);assert.equal(g.rescues,2)
 assert.equal(g.horns,gap<360?1:2)
 if(gap<360)assert.equal(Math.round(g.waiting*60),Math.max(gap,2)+1)
 else assert.equal(g.waiting,-1000)
 const q=state()
 for(const k of tape.keys)step(q,k)
 assert.deepEqual(g,q)
 suites.push({gap,emissions:tape.keys.map((x,i)=>x?i+1:-1).filter(x=>x>0),horns:q.horns,recovery:q.rescues,early:q.waiting,camera:q.cam})
}
for(let start=1;start<18000;start++){
 const g=state();g.n=start-1;step(g,K.horn)
 g.n+=358;step(g,0);assert.equal(cool(g),1)
 step(g,K.horn);assert.equal(g.horns,2);assert.equal(cool(g),360)
}
fs.writeFileSync(folder+'/events.json',JSON.stringify({suites,cooldown:17999},null,1))
console.log('Keyboard pulses OK, 11 scenarios, 17999 exact ticks, stream identical')
