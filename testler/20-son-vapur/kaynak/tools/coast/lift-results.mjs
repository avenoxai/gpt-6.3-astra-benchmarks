import fs from 'node:fs'
const dir='qa/coast/lift/'
const read=k=>JSON.parse(fs.readFileSync(dir+k+'.json'))
const q=(v)=>+v.toFixed(2)
const median=arr=>{const f=[...arr].sort((a,b)=>a-b);return f.length%2?f[f.length>>1]:q((f[f.length/2]+f[f.length/2-1])/2)}
const sum=arr=>arr.reduce((s,u)=>s+u,0)
const results=[]
for(const trial of ['static','motion']){
 const values=read(trial+'-metrics')
 for(const inside of [false,true]) for(const mode of [0,1,2]){
  const rows=values.filter(r=>r.inside===inside&&r.mode===mode)
  const lights=rows.flatMap(r=>r.lights.filter(q=>q.visible))
  const near=lights.filter(q=>q.d<66)
  const sight=rows.filter(r=>r.dy!==null)
  const visible=rows.filter(r=>r.streak>=2).map(r=>r.age)
  const r={trial,inside,mode,frames:rows.length,chain:visible.length,strong:lights.length,clear:lights.filter(q=>q.clear).length,
   reversals:sum(rows.map(r=>r.reversals)),reverseFrames:rows.filter(r=>r.reversals>0).length,near:near.length,nearEye:near.filter(l=>l.angle<2).length,
   allEyeMin:Math.min(...lights.map(l=>l.angle)),allEyeCrowd:lights.filter(l=>l.angle<2).length,maxAlt:Math.max(...lights.map(l=>l.alt)),maxRise:Math.max(...lights.map(l=>l.rise)),

   eyeMin:Math.min(...near.map(l=>l.angle)),dyMin:Math.min(...sight.map(r=>r.dy)),dyMax:Math.max(...sight.map(r=>r.dy)),gapMin:Math.min(...sight.map(r=>r.gap)),gapMedian:median(sight.map(r=>r.gap)),
   maxDx:Math.max(...lights.map(q=>Math.abs(q.dx))),maxDy:Math.max(...lights.map(q=>Math.abs(q.dy))),window:visible}
  results.push(r)
 }
}
console.table(results.map(({window,...r})=>r))
for(const r of results.filter(q=>q.trial==='motion'&&!q.inside))console.log(r.mode,r.window)
fs.writeFileSync(dir+'results.json',JSON.stringify(results,null,2))
