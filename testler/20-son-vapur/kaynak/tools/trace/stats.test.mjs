import test from 'node:test'
import assert from 'node:assert/strict'
import {analyse} from './stats.mjs'

function sequence(intervals,{t=2000,n=1,segment=1,cam=false}={}){
  const anchor=Math.round(t*1000)
  let elapsed=0
  return [0,...intervals].map((duration,i)=>{
    elapsed+=Math.round(duration*1000)
    return {t:(anchor+elapsed)/1000,n:n+i,s:i/8,x:i/4,cam,screen:[1920,1080],segment}
  })
}

test('No synthetic first duration or partial 30-second result',()=>{
  for(const rows of [[],sequence([])]){
    const {summary:r}=analyse(rows)
    assert.equal(r.frames,0)
    for(const key of ['medianMs','averageFPS','p95','worst30']) assert.equal(r[key],null)
    assert.deepEqual(r.worst,[])
  }
  const {summary,frames}=analyse(sequence([29999.999]))
  assert.equal(summary.worst30,null)
  assert.equal(frames[0].ms,null)
  assert.equal(frames[1].p95_30,null)
  assert.equal(summary.over50,1)
})

test('Median interval, throughput, nearest-rank p95, strict thresholds and stable descending top 30',()=>{
  const {summary:r}=analyse(sequence([10,20,30,40]))
  assert.equal(r.medianMs,25)
  assert.equal(r.averageMs,25)
  assert.equal(r.medianFPS,40)
  assert.equal(r.averageFPS,40)
  assert.equal(r.elapsed,.1)
  assert.equal(r.p95,40)
  const {summary:b}=analyse(sequence([16.7,25,25.001,50,50.001],{t:105025.88}))
  assert.equal(b.over25,3)
  assert.equal(b.over50,1)
  assert.equal(b.medianMs,25.001)
  assert.equal(b.worst[0].ms,50.001)
  assert.equal(b.worst[0].previous.index,4)
  const {summary:c}=analyse(sequence([...Array(39).fill(15),101]))
  assert.equal(c.p95,15)
  assert.equal(c.longestMs,101)
  assert.equal(c.worst.length,30)
  assert.equal(c.worst[0].index,40)
  assert.equal(c.worst[1].index,1)
  assert.equal(c.worst.at(-1).index,29)
  assert.equal(c.medianFPS,1000/15)
  assert.equal(c.averageFPS,40*1000/686)
})

test('Exact 30 s, right endpoint included, left excluded, long interval across left edge counted once',()=>{
  const {frames,summary}=analyse(sequence([75,25,...Array(299).fill(100),25,50,25]))
  const [boundary,plus25,plus75,plus100]=frames.slice(-4)
  assert.equal(boundary.elapsed,30)
  assert.equal(boundary.count30,301)
  assert.equal(plus25.count30,302)
  assert.equal(plus75.count30,302)
  assert.equal(plus100.count30,302)
  assert.equal(summary.windows30,4)
  assert.equal(summary.worst30.from,0)
  assert.equal(summary.worst30.to,30)
  assert.equal(summary.worst30.frames,301)
  assert.equal(summary.worst30.firstEnd.index,1)
  assert.equal(summary.worst30.lastEnd.index,301)
})

test('Longer-than-window GPU stall is a single uncapped observation even with only 30 simulation ticks',()=>{
  const samples=sequence([...Array(2100).fill(15),45123.4,20,20],{t:3.4})
  samples.at(-3).n+=29
  samples.at(-2).n+=29
  samples.at(-1).n+=29
  const {summary:r,frames}=analyse(samples)
  assert.equal(r.worst30.p95,45123.4)
  assert.equal(r.worst30.frames,1)
  assert.equal(r.worst30.to,76.6234)
  assert.equal(r.worst30.from,46.6234)
  assert.equal(r.worst30.firstEnd.s,2101/8)
  assert.deepEqual(r.worst30.cameraFrames,{follow:1,cabin:0})
  assert.equal(r.worst30.peak.ms,45123.4)
  assert.equal(r.worst30.peak.previous.index,2100)
  assert.equal(r.worst[0].steps,30)
  assert.equal(r.over25,1)
  assert.equal(r.over50,1)
  assert.equal(r.p95,15)
  assert.equal(frames.at(-1).count30,3)
  assert.equal(r.simulationDuration,2132/60)
})

test('A slow period can be worst even when whole-session p95 stays low',()=>{
  const {summary:r}=analyse(sequence([...Array(3000).fill(10),...Array(300).fill(100),...Array(3000).fill(10)]))
  assert.equal(r.p95,10)
  assert.equal(r.worst30.p95,100)
  assert.equal(r.worst30.averageMs,100)
  assert.equal(r.worst30.over50,300)
  assert.equal(r.worst30.from,30)
  assert.equal(r.worst30.to,60)
  assert.equal(r.worst30.frames,300)
  assert.equal(r.worst30.fromRafMs,32000)
  assert.equal(r.worst30.toRafMs,62000)
})

test('Window in elapsed time, repeated ticks, isolated outlier below p95, long frame visible elsewhere',()=>{
  const frames=sequence([...Array(1475).fill(20),500])
  frames.forEach((f,i)=>{f.n=Math.floor(i/2)})
  const {summary:r}=analyse(frames)
  assert.equal(r.worst30.p95,20)
  assert.equal(r.worst30.longestMs,500)
  assert.equal(r.worst30.over50,1)
  assert.equal(r.worst30.frames,1476)
  assert.equal(r.unchangedTicks,738)
  assert.equal(r.frames,1476)
  assert.equal(r.simulationDuration,738/60)
})

test('Pauses reset the moving window. Sessions keep resolutions, camera and wall time',()=>{
  const a=sequence(Array(1500).fill(20))
  const b=sequence(Array(200).fill(120),{t:99000,n:2300,segment:2,cam:true})
  b.forEach(f=>{f.screen=[1600,900]})
  const {summary:r,frames}=analyse([...a,...b])
  assert.equal(r.worst30.p95,20)
  assert.equal(r.windows30,1)
  assert.equal(r.segments,2)
  assert.equal(r.byCamera.follow.frames,1500)
  assert.equal(r.byCamera.cabin.frames,200)
  assert.deepEqual(r.resolutions,[[1920,1080],[1600,900]])
  assert.equal(r.elapsed,54)
  assert.equal(r.wallSpan,121)
  assert.equal(frames[a.length].ms,null)
  assert.equal(frames.at(-1).p95_30,null)
  assert.equal(r.longestMs,120)
  const short=analyse([...a.slice(0,1001),...b])
  assert.equal(short.summary.worst30,null)
})

test('Clock anomalies remain visible or fail validation',()=>{
  assert.equal(analyse(sequence([0,0])).summary.zeroIntervals,2)
  assert.equal(analyse(sequence([0])).summary.averageFPS,null)
  assert.throws(()=>analyse(sequence([5,-1])),/out of order/)
  assert.throws(()=>analyse([{t:NaN,n:2}]),/Non-finite/)
  assert.throws(()=>analyse([{t:0,n:3},{t:10,n:2}]),/backwards/)
})

test('Every rolling rank agrees with an independent exhaustive reference on jittering and stalling input',()=>{
  let seed=25
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/2**32
  }
  const durations=Array.from({length:2350},(_,i)=>i===902?25917.321:i===1498?31744.3:random()<.10?80+random()*290:11+random()*22)
  const samples=sequence(durations,{t:472391.123})
  const {frames,summary}=analyse(samples)
  let worst=0,complete=0
  for(let i=1;i<samples.length;i++){
    const right=Math.round(samples[i].t*1000)
    const lo=right-30_000_000
    const d=[]
    if(lo>=Math.round(samples[0].t*1000)){
      for(let j=i;j>0&&Math.round(samples[j].t*1000)>lo;j--)d.push(Math.round((samples[j].t-samples[j-1].t)*1000))
    }
    const order=d.sort((a,b)=>a-b)
    const expected=order.length ? order[Math.ceil(order.length*.95)-1]/1000 : null
    if(expected!==null){worst=Math.max(worst,expected);complete++}
    assert.equal(frames[i].p95_30,expected,'p95 at '+i)
    assert.equal(frames[i].count30,order.length,'count at '+i)
  }
  assert.equal(summary.worst30.p95,worst)
  assert.equal(summary.windows30,complete)
})
