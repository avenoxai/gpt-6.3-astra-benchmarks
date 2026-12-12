// Work only after capture. Use integer microseconds to avoid classifying
// a binary floating point 25.0000000000036 ms difference as a spike.
const WINDOW = 30_000_000
const us = t => Math.round(t * 1000)
const ms = n => n / 1000
const second = n => n / 1_000_000
const fps = microseconds => microseconds > 0 ? 1_000_000 / microseconds : null
const rank = (count, percent) => Math.ceil(count * percent / 100)

// An exact order statistic for a moving set of intervals. No bins, resampling
// or GPU-time clipping. Index compression keeps a 45-second stall cheap.
function distribution(intervals) {
  const values = [...new Set(intervals)].sort((a,b) => a-b)
  const key = new Map(values.map((v,i) => [v,i+1]))
  const tree = new Int32Array(values.length+1)
  const high = values.length ? 2 ** Math.floor(Math.log2(values.length)) : 0
  let count=0, total=0, over25=0, over50=0
  function add(value, delta) {
    for(let i=key.get(value); i<tree.length; i+=i&-i) tree[i]+=delta
    count+=delta
    total+=delta*value
    if(value>25000) over25+=delta
    if(value>50000) over50+=delta
  }
  function kth(k){
    let i=0
    for(let j=high;j;j>>=1) {
      if(i+j<tree.length && tree[i+j]<k){
        i+=j
        k-=tree[i]
      }
    }
    return values[i]
  }
  function report() {
    const median=count ? (kth(Math.floor((count+1)/2))+kth(Math.floor((count+2)/2)))/2 : null
    return {
      frames:count, medianMs:count?ms(median):null,
      averageMs:count?ms(total/count):null,
      medianFPS:fps(median), averageFPS:count?fps(total/count):null,
      p95:count?ms(kth(rank(count,95))):null,
      p99:count?ms(kth(rank(count,99))):null,
      longestMs:count?ms(kth(count)):null, over25, over50
    }
  }
  return {add, report}
}

function point(row) {
  const {index,t,elapsed,n,s,x,a,v,cam,yaw,pitch,route,screen,callbackLagMs}=row
  return {index,t,elapsed,n,s,x,a,v,cam,yaw,pitch,route,screen,callbackLagMs}
}

/** The first callback in a continuous run anchors the first interval.
 * No interval crosses a pause, tab suspension or restart. A repeated sim tick
 * is still a valid animation interval. Window membership is by frame end.
 */
export function analyse(samples) {
  const frames=[]
  const gaps=[]
  const sizes=new Map()
  let first=0,previous,runStart=0,activeUs=0,simTicks=0,segments=0
  let zeroIntervals=0,unchangedTicks=0
  for(const row of samples) {
    const {t,n,segment=0}=row
    if(!Number.isFinite(t)||!Number.isFinite(n)) throw new Error('Non-finite rAF timestamp or simulation tick')
    const stamp=us(t)
    if(previous && t<previous.t) throw new Error('rAF timestamps out of order')
    if(!previous) first=stamp
    const anchor=!previous||previous.segment!==segment
    if(anchor) segments++
    const delta=anchor?null:stamp-us(previous.t)
    const steps=anchor?null:n-previous.n
    if(!anchor) {
      if(steps<0) throw new Error('Simulation time moved backwards in active segment')
      gaps.push(delta)
      activeUs+=delta
      simTicks+=steps
      if(!delta) zeroIntervals++
      if(!steps) unchangedTicks++
    }
    if(row.screen) sizes.set(row.screen.join('x'),row.screen)
    const frame={...row,index:frames.length,segment,elapsed:second(stamp-first),
      ms:delta===null?null:ms(delta),steps,p95_30:null,count30:0}
    frames.push(frame)
    previous=frame
  }
  const whole=distribution(gaps)
  const sliding=distribution(gaps)
  const cameras=[distribution(gaps),distribution(gaps)]
  let left=0,windows30=0,worst30=null
  for(const f of frames) {
    const t=us(f.t)
    if(f.ms===null) {
      // Discard everything belonging to the preceding active segment.
      while(left<f.index){
        if(frames[left].ms!==null) sliding.add(us(frames[left].ms),-1)
        left++
      }
      left=f.index+1
      runStart=t
      continue
    }
    const duration=us(f.ms)
    sliding.add(duration,1)
    whole.add(duration,1)
    cameras[f.cam?1:0].add(duration,1)
    const start=t-WINDOW
    while(left<f.index && us(frames[left].t)<=start){
      sliding.add(us(frames[left++].ms),-1)
    }
    if(start<runStart) continue
    const local=sliding.report()
    windows30++
    f.p95_30=local.p95
    f.count30=local.frames
    // Prefer the higher mean on a p95 tie, then the earliest matched window.
    if(!worst30 || local.p95>worst30.p95 || (local.p95===worst30.p95 && local.averageMs>worst30.averageMs)){
      worst30={...local,from:second(start-first),to:f.elapsed,
        fromRafMs:ms(start),toRafMs:ms(t),firstEnd:point(frames[left]),lastEnd:point(f)}
    }
  }
  if(worst30){
    const first=worst30.firstEnd.index, last=worst30.lastEnd.index
    let peak=frames[first],cabin=0
    for(let i=first;i<=last;i++){
      if(frames[i].ms>peak.ms) peak=frames[i]
      if(frames[i].cam)cabin++
    }
    worst30.cameraFrames={follow:worst30.frames-cabin,cabin}
    worst30.peak={...peak,previous:point(frames[peak.index-1])}
  }
  const worst=frames.filter(f=>f.ms!==null)
    .sort((a,b)=>b.ms-a.ms||a.index-b.index).slice(0,30)
    .map(f=>({...f,previous:point(frames[f.index-1])}))
  const summary={...whole.report(),callbacks:frames.length,segments,windows30,worst30,
    elapsed:second(activeUs),wallSpan:previous?previous.elapsed:0,
    simulationDuration:simTicks/60,zeroIntervals,unchangedTicks,
    screen:frames[0]?.screen??null,resolutions:[...sizes.values()],
    start:frames.length?point(frames[0]):null,end:previous?point(previous):null,
    byCamera:{follow:cameras[0].report(),cabin:cameras[1].report()},worst}
  return {summary,frames}
}
