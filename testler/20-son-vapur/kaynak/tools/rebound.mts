import {state,step,DT,K} from '../src/sim.ts'
import {strict as assert} from 'node:assert'
for(const approach of [1.24,2.5,5.15,10.25]){
 for(const hold of [false,true]){
  const g=state()
  g.n=7392;g.s=1668.5;g.v=approach;g.route=1
  let impact=-1,last=0
  for(let i=0;i<380;i++){
   const release=hold&&impact>0&&(i-impact>110&&i-impact<183)
   const thrust=approach>3&&hold&&!release
   const accelerate=impact>0&&!hold&&i-impact>120
   if(g.arrival<0)step(g,thrust||accelerate?K.up:0)
   if(g.recoil>0&&impact<0){impact=i;assert.ok(g.v<0)}
   if(g.arrival>=0){
    if(approach>3){
     assert.ok(i>impact+71);assert.ok(g.v>=0);assert.ok(g.hits>=1)
    }else assert.ok(g.hits===0)
    last=i;break
   }
  }
  console.log({approach,hold,impact,last,quality:g.quality,hits:g.hits,position:g.s,speed:g.v})
  assert.ok(last>0)
 }
}
