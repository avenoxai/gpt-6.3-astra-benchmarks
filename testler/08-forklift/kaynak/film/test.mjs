import assert from 'node:assert/strict'
import { fresh, step, replay, inside, deck, dt, world, local, goal } from '../src/sim.mjs'
const near=(x,y,e=.00001)=>assert.ok(Math.abs(x-y)<e,'expected '+x+' near '+y)
const hold=(s,n,opts={})=>{
 for(let i=0;i<n;i++)step(s,{manual:true,drive:0,turn:0,lift:0,tilt:0,...opts})
 return s
}
const a=replay(),b=replay()
assert.deepEqual(a,b)
assert.equal(a.length,2400)
assert.deepEqual(a.at(-1).contacts.map(c=>c[1]),['pickup','shelf'])
assert.ok(a.at(-1).won)
assert.ok(a.at(-1).err<.005)
for(let i=1;i<a.length;i++){
 const p=a[i-1],q=a[i]
 assert.ok(Math.hypot(q.load.x-p.load.x,q.load.z-p.load.z)<.043)
 assert.ok(Math.abs(q.load.y-p.load.y)<.012)
 if(q.held){
  let u=local(q,q.load)
  near(u.x,q.held.x)
  near(q.load.a-q.a,q.held.a)
  near(q.load.y,.25+(q.h-.25-.091)*Math.cos(q.t)-q.held.z*Math.sin(q.t))
 }
 if(!p.held&&!q.held)assert.deepEqual(q.load,p.load)
}
console.log('Fixed replay, 2400 states, error in metres',a.at(-1).err)
{
 let s=fresh()
 hold(s,174,{lift:1})
 assert.equal(s.held,null)
 hold(s,520,{drive:1})
 assert.ok(s.blocked)
 assert.equal(s.load.z,11.6)
 assert.ok(s.z>=13.96)
 console.log('No pickup at a distance or through the upper deck')
}
{
 let s=fresh()
 s.x=.283
 hold(s,480,{drive:1})
 assert.ok(s.z>=13.96)
 assert.equal(s.held,null)
 assert.equal(s.blocked,'Girişleri hizala')
 console.log('Tines blocked by wood stringers')
}
{
 let s=fresh()
 hold(s,410,{drive:1});assert.ok(inside(s))
 hold(s,101,{lift:1});hold(s,70)
 assert.ok(s.held)
 hold(s,51,{tilt:1});assert.ok(s.load.t>.04)
 hold(s,71,{level:true});near(s.t,0)
 hold(s,129,{drive:1})
 hold(s,78,{brake:true})
 hold(s,107,{lift:-1});hold(s,52)
 assert.equal(s.held,null);assert.equal(s.load.y,0)
 const where={...s.load}
 hold(s,154,{drive:-1});assert.deepEqual(s.load,where)
 hold(s,605,{drive:1});hold(s,87,{lift:1});assert.ok(s.held)
 console.log('Floor release, independent rest and second pickup')
}
{
 let s=fresh()
 hold(s,410,{drive:1})
 hold(s,98,{lift:1});hold(s,48)
 hold(s,680,{drive:1})
 hold(s,136,{turn:-1,drive:1,creep:true})
 hold(s,207,{drive:1})
 hold(s,139,{turn:1,drive:1,creep:true})
 hold(s,633,{drive:1})
 assert.equal(s.blocked,'Engel');assert.ok(s.load.z>=-10.791)
 hold(s,374,{lift:1});hold(s,50)
 hold(s,380,{drive:1})
 assert.equal(s.blocked,'Engel');assert.ok(s.load.z>=-12.061)
 hold(s,32,{lift:-1});hold(s,42)
 assert.equal(s.load.y,deck)
 assert.equal(s.held,null)
 const saved={...s.load}
 assert.ok(!s.won)
 hold(s,210,{drive:-1})
 assert.ok(s.won)
 assert.deepEqual(s.load,saved)
 console.log('Manual controls only, rack obstruction, set-down, clear withdrawal, error in metres',s.err)
}
console.log('PASS')
