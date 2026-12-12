import test from 'node:test'
import {strict as assert} from 'node:assert'
import {state,time,step,K,cool} from '../src/sim'
import {navigate} from './drill'
for(const [outer,rough] of [[false,false],[true,false],[false,true]]){
 test((outer?'outer':'inner')+(rough?' fast approach':' soft approach')+' and complete tape roundtrip',()=>{
  const g=state(),replay=state(),tape:number[]=[],sounds=new Set<string>()
  let command=0,braked=false
  for(let i=0;i<60*360&&!g.done;i++){
   if(i%8===0)command=navigate(g,outer,rough)
   tape.push(command)
   step(g,command)
   if(g.cue)sounds.add(g.cue)
   if(g.recoil>0)braked=true
  }
  assert.equal(g.done,true)
  assert.equal(g.route,outer?2:1)
  assert.equal(g.rescues,0)
  assert.equal(braked,rough)
  if(!rough)assert.equal(g.hits,0)
  assert.ok(g.arrival>=0&&g.call>g.arrival&&g.child>g.call&&g.mother>g.child)
  assert.ok(time(g)>180&&time(g)<300)
  for(const word of ['horn','bell','child','mother'])assert.ok(sounds.has(word),word)
  for(const button of tape)step(replay,button)
  assert.deepEqual(replay,g)
  step(replay,K.up);assert.deepEqual(replay,g)
 })
}
test('a single press, cooldown and hold do not retrigger the horn or view',()=>{
 const g=state()
 for(let i=0;i<130;i++)step(g,K.up|K.horn|K.cam)
 assert.equal(g.horns,1);assert.equal(g.cam,true)
 step(g,0);step(g,K.horn|K.cam)
 assert.equal(g.horns,1);assert.equal(g.cam,false)
 while(cool(g)>1)step(g,0)
 step(g,K.horn)
 assert.equal(g.horns,2)
 step(g,K.rescue)
 assert.equal(g.rescues,1)
 assert.equal(g.hits,0)
 assert.ok(Math.abs(g.v)<.1)
})

import * as T from 'three'
import {gameCamera} from '../src/camera'
import {openPose,overture,duration} from '../src/opening'
test('opening arrives at the real helm position, lens and roll',()=>{
 const camera=new T.PerspectiveCamera(48,16/9,.12,8600)
 const root=new T.Group()
 const helm=gameCamera(camera,{root,eye:new T.Vector3(0,6.14,-3.86)},new URLSearchParams())
 const end=openPose(overture(duration),root,camera)
 const start=helm(state(),0,0,'play')
 assert.equal(start.length,end.length)
 for(let j=0;j<start.length;j++)assert.ok(Math.abs(start[j]-end[j])<1e-10,'camera component '+j)
})
