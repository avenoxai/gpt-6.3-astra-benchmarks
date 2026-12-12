// Verify generated evidence and flag service regressions without calling the game renderer.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const [name='baseline',edgeName='edge']=process.argv.slice(2)
if(![name,edgeName].every(t=>/^[a-zA-Z0-9_-]+$/.test(t)))throw Error('Invalid take name')
const paths=[name,edgeName].map(t=>'qa/guide/'+t)
const [main,edge]=paths.map(p=>JSON.parse(fs.readFileSync(p+'/results.json')))
const pcm=JSON.parse(fs.readFileSync(paths[0]+'/pcm.json'))
const deck=Object.fromEntries([...main.cases,...edge.cases].map(c=>[c.id,c]))
const groups={control:['left60','left25','left8','mid','right8','right25','right60']}
groups.lamp=groups.control.map(id=>'beacon-'+id)
const lampPosition=b=>b.beacon??(Math.atan2(5.45-b.x,1680-b.s)*180/Math.PI-b.heading+540)%360-180
function actualLevel(r){return Math.round((20*Math.log10(r.mix.r/r.mix.l))*1000)/1000}
const tests={}
const verdict=(key,ok,detail)=>tests[key]={ok:!!ok,detail}
for(const report of [main,edge]){
 assert.equal(report.hz,48000)
 assert.equal(report.channels,2)
 verdict('source-'+report.take,JSON.stringify(report.version)===JSON.stringify(report.endVersion),report.engine)
}
const route=main.cases.filter(c=>c.kind==='recording')
const all=route.flatMap(c=>c.rows).filter(r=>!r.afterArrival)
const paired=all.filter(r=>r.bell&&r.bOn!==null&&r.hOn!==null)
const fog=paired.filter(r=>r.bell.fog>=.5)
const weak=fog.filter(r=>Math.abs(r.mix.ild)<1)
const opposite=fog.filter(r=>r.mix.ild*lampPosition(r.bell)<0)
const fullTests=pcm.filter(r=>Number.isInteger(r.error))
const sign=(x,delta)=>Math.abs(x)<=delta?0:Math.sign(x)
const test=(id,angle)=>{
 const r=deck[id]?.rows[0]
 return !!r?.bell&&sign(r.mix.ild,.5)===sign(angle(r.bell),.5)
}
const sideOK=groups.control.filter(id=>test(id,b=>b.local))
const lampOK=groups.lamp.filter(id=>test(id,lampPosition))
const expectedMissing=edge.cases.filter(c=>c.intended&&c.id.endsWith('-same')&&c.intended.bellResidualPeak<1e-4).map(c=>c.id)
const maxPeak=Math.max(...Object.values(deck).map(c=>c.peak))
verdict('direction',sideOK.length===7,sideOK)
verdict('physical-beacon',lampOK.length===7,lampOK)
verdict('pairing',paired.length===all.length&&paired.length>0,[paired.length,all.length])
verdict('direction-fog',fog.length>0&&fog.every(r=>r.mix.ild*r.bell.local>=0),{all:fog.length,weak:weak.length,oppositeLamp:opposite.length})
verdict('raw-audio',fullTests.every(r=>Math.abs(r.error)<48),fullTests.filter(r=>Math.abs(r.error)>=48).map(r=>[r.clip,r.error]))
verdict('onset',paired.every(r=>Math.abs(r.delayMs-r.delayTicks*1000/60)<2),[...new Set(paired.map(r=>r.delayMs))])
verdict('peak',maxPeak<1,maxPeak)
verdict('mute',deck.mute.peak===0,deck.mute.peak)
verdict('gain',Math.abs(deck.quiet.peak/deck.left25.peak-.25)<.005,deck.quiet.peak/deck.left25.peak)
verdict('no-overwrite',!expectedMissing.length&&deck['contact-horn'].intended.hornResidualPeak>1e-4,expectedMissing)
verdict('cooldown',edge.cooldown.misses===0&&deck['repeat-368'].intended.horns===2&&deck['repeat-367'].intended.horns===1,[edge.cooldown.misses,edge.cooldown.trials])
verdict('steering',deck.swing.rows.every(r=>r.tail?.ild*r.after?.local>=0),deck.swing.rows.map(r=>[r.bell?.local,r.after?.local,r.tail?.ild]))
verdict('route-playback',route.every(c=>c.done),route.map(c=>[c.id,c.done,c.events.filter(e=>e.cue==='hit').length]))
for(const id of groups.control)assert.ok(Math.abs(actualLevel(deck[id].rows[0])-deck[id].rows[0].mix.ild)<.003)
const header=['route','frame','time_s','speed','fog','to_route_deg','to_lamp_deg','mix_L','mix_R','mix_db_RminusL','bell_db_RminusL','delay_ms','measured_samples']
const csv=[header.join(',')]
for(const c of route)for(const r of c.rows){
 const b=r.bell
 if(!b)continue
 csv.push([c.id,b.n,b.t,b.speed,b.fog,b.local,lampPosition(b).toFixed(3),r.mix.l,r.mix.r,r.mix.ild,r.direct.ild,r.delayMs,r.delta].join(','))
}
fs.writeFileSync(paths[0]+'/routes.csv',csv.join('\n')+'\n')
fs.writeFileSync(paths[0]+'/checks.json',JSON.stringify(tests,null,2))
for(const [id,row] of Object.entries(tests))console.log(row.ok?'✓':'!',id,JSON.stringify(row.detail))
if(process.env.STRICT==='1'&&Object.values(tests).some(t=>!t.ok))process.exitCode=1
