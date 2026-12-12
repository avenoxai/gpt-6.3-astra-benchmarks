// Re-evaluate real pre-existing recordings with their original wall timestamps.
// This does not launch a browser or replace the final route measurement.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {analyse} from './stats.mjs'
const checks=[]
for(const tag of ['clock-fixed','hud-fps-c','hud-fps-d','balanced','light','noaudio']){
  const source='qa/r4/'+tag+'.json'
  const {frames,n0,summary}=JSON.parse(fs.readFileSync(source))
  let t=0
  const rows=[{n:n0,t},...frames.map(f=>({n:f.n,s:f.s,v:f.v,t:t+=f.ms,screen:f.full}))]
  const {summary:r}=analyse(rows)
  assert.ok(Math.abs(summary.p95-r.p95)<.001)
  assert.equal(summary.spikes,r.over25)
  if(t>=30000)assert.ok(Math.abs(summary.worst30.p95-r.worst30.p95)<.001)
  else assert.equal(r.worst30,null)
  checks.push({source,seconds:r.elapsed,simulationSeconds:r.simulationDuration,
    p95:r.p95,worst30:r.worst30?.p95??null,legacyWorst30:+summary.worst30.p95.toFixed(3),
    over25:r.over25,over50:r.over50,peakMs:r.longestMs})
}
console.table(checks)
fs.mkdirSync('qa/trace',{recursive:true})
fs.writeFileSync('qa/trace/archive.json',JSON.stringify(checks,null,2)+'\n')
