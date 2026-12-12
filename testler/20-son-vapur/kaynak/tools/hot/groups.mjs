// Group captured WebGL draws offline, and verify against independent counters.
import fs from 'node:fs'
import assert from 'node:assert/strict'

const root = process.argv[2] || 'qa/hot/paired'
assert(/^qa\/hot\/[a-z0-9_-]+$/.test(root))
const data = JSON.parse(fs.readFileSync(root+'/full.json'))
function median(v) {
  const arr = [...v].sort((a,b)=>a-b)
  const i = Math.floor(arr.length/2)
  if (!arr.length) return null
  return arr.length%2 ? arr[i] : +(0.5*(arr[i-1]+arr[i])).toFixed(5)
}
const keys = ['calls','triangles','points','lines']
const total = rows => Object.fromEntries(keys.map(k=>[k,rows.reduce((n,r)=>n+r[k],0)]))
const result = []
for (const frame of data.out) {
  const {rows,raw,passes,samples,exported,view} = frame
  assert.deepEqual(raw,total(rows))
  assert.deepEqual(raw,total(passes))
  const timing = key => {
    const v = samples.map(s=>s[key]).filter(Number.isFinite)
    return v.length ? {n:v.length, min:Math.min(...v), median:median(v), max:Math.max(...v)} : null
  }
  const tags = {}
  for (const tag of new Set(rows.map(r=>r.tag))) {
    const subset = rows.filter(r=>r.tag===tag)
    const byStage = {}
    for (const stage of new Set(subset.map(r=>r.stage))) byStage[stage]=total(subset.filter(r=>r.stage===stage))
    tags[tag] = {...total(subset), byStage}
  }
  const grouped = Object.fromEntries(Object.entries(tags).sort(([,a],[,b])=>b.triangles-a.triangles))
  const summary = {id:view.id, calls:raw.calls, triangles:raw.triangles, points:raw.points,
    hiddenTris:raw.triangles-exported.triangles, hiddenCalls:raw.calls-exported.calls,
    geometry:grouped, times:{cpu:timing('cpu'),complete:timing('complete'),gpu:data.disjoint?null:timing('gpu')}}
  result.push(summary)
  console.log(view.id,summary.calls,summary.triangles,'auxiliary',summary.hiddenCalls,summary.hiddenTris)
  console.table(Object.entries(grouped).slice(0,7).map(([group,r])=>({group,calls:r.calls,triangles:r.triangles,
    shadows:r.byStage.shadowMap?.triangles||0,mirrors:r.byStage.teaMirror?.triangles||0})))
}
fs.writeFileSync(root+'/groups.json',JSON.stringify(result,null,2))
