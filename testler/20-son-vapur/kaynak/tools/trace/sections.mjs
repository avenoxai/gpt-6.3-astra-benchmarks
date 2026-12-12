import fs from 'node:fs'
import assert from 'node:assert/strict'
import {analyse} from './stats.mjs'

for(const directory of process.argv.slice(2)){
 const {frames,summary,hardware}=JSON.parse(fs.readFileSync(directory+'/trace.json'))
 assert.equal(summary.reason,'done')
 assert.equal(summary.error,null)
 assert.equal(hardware.contextLost,false)
 const game=frames.filter(f=>f.n>=0)
 const slices={all:frames,play:game,opening:frames.filter(f=>f.n<0),macro:frames.filter(f=>f.n< -648),
  start:game.filter(f=>f.s<320),turn:game.filter(f=>f.s>=320&&f.s<444),
  canal:game.filter(f=>f.s>=444&&f.s<1024),mist:game.filter(f=>f.s>=1024&&f.s<1540),
  pier:game.filter(f=>f.s>=1540&&f.s<1722),sea:game.filter(f=>f.s>=1722&&f.s<2050),reunion:game.filter(f=>f.s>=2050)}
 const report={}
 for(const [id,rows] of Object.entries(slices)){
  if(rows.length<2)continue
  const {summary:s}=analyse(rows)
  const w=s.worst30
  report[id]={samples:s.frames,seconds:s.elapsed,median:s.medianFPS,average:s.averageFPS,p95:s.p95,p99:s.p99,max:s.longestMs,
    over25:s.over25,over50:s.over50,mean:s.averageMs,buffer:s.resolutions,sim:s.simulationDuration,
    worst:w?{p95:w.p95,from:w.from,to:w.to,averageFPS:w.averageFPS,peak:w.longestMs,ticks:[w.firstEnd.n,w.lastEnd.n],meters:[w.firstEnd.s,w.lastEnd.s],frames:w.cameraFrames}:null}
 }
 console.table(Object.fromEntries(Object.entries(report).map(([k,{seconds,median,average,p95,p99,over25,over50,max}])=>[k,{seconds,median,average,p95,p99,over25,over50,max}])))
 console.log('play',report.play.worst,hardware.host)
 fs.writeFileSync(directory+'/sections.json',JSON.stringify({report,hardware,finish:frames.at(-1)},null,2))
}
