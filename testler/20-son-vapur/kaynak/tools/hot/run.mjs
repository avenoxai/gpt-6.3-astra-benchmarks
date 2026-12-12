// Node project-root run: node tools/hot/run.mjs baseline
// Existing QA server, never starts Vite or edits any application assets.
import {chrome} from '../browser.mjs'
import {collect} from './probe.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'

const label = process.argv[2] || 'baseline'
assert(/^[a-z0-9_-]+$/.test(label))
const root = 'qa/hot/' + label
fs.mkdirSync(root, {recursive: true})
const sourceName = 'qa/r4/lab-g/tide-inner-8.json'
const source = JSON.parse(fs.readFileSync(sourceName))
const views = [
  {id:'tea', intro:1.59},
  {id:'arch', n:3100, mode:'play'},
  {id:'cabin', n:4900, mode:'cabin'},
  {id:'mother', n:14560, mode:'play'}
]
const reps = Math.max(3, Math.min(14, +(process.env.REPS || 7)))
const screenshots = process.env.IMAGES !== '0'
const url = new URL(process.env.URL || 'http://127.0.0.1:4176/')
assert(['127.0.0.1', 'localhost'].includes(url.hostname))
url.search = '?qa&' + (process.env.QUERY || '')
function median(values) {
  if (!values.length) return null
  const sorted = [...values].sort((a,b)=>a-b)
  const mid = Math.floor(sorted.length/2)
  return values.length % 2 ? sorted[mid] : (sorted[mid-1] + sorted[mid])/2
}
const begin = performance.now()
const browser = await chrome()
const timer = setTimeout(() => { console.error('QA deadline reached'); browser.close() }, +(process.env.BUDGET_MS || 15000))
const errors = []
let result
try {
  const page = await browser.newPage({viewport:{width:1920,height:1080}})
  page.on('console', m => {if (m.type()==='error') errors.push(m.text())})
  page.on('pageerror', e => errors.push(String(e)))
  await page.goto(url.href)
  await page.waitForFunction(() => !!window.sv)
  result = await page.evaluate(collect, {source,views,reps,screenshots})
} finally {
  clearTimeout(timer)
  await browser.close()
  console.log('Chrome wall, ms', Math.round(performance.now() - begin), errors)
}
result.browserWallMs = Math.round(performance.now() - begin)
result.source = sourceName
result.url = url.href
result.errors = errors
console.log(result.device, 'disjoint', result.disjoint, 'waiting', result.waiting, 'glError', result.glError)
const summary = []
for (const o of result.out) {
  if (o.frame) fs.writeFileSync(root + '/' + o.view.id + '.png', Buffer.from(o.frame, 'base64'))
  delete o.frame
  const sums = {}
  for (const key of ['calls','triangles','points']) {
    sums[key] = o.rows.reduce((sum,row) => sum + row[key], 0)
    if (sums[key] !== o.raw[key]) errors.push(o.view.id + ' unmatched ' + key)
    if (sums[key] !== o.passes.reduce((sum,p) => sum + p[key],0)) errors.push(o.view.id + ' unmatched pass ' + key)
  }
  const timing = key => median(o.samples.map(s=>s[key]).filter(Number.isFinite))
  summary.push({id:o.view.id, s:+o.state.s.toFixed(2), ...sums,
    hiddenTris: sums.triangles - o.exported.triangles, cpu:timing('cpu'), complete:timing('complete'), gpu:result.disjoint?null:timing('gpu')})
}
fs.writeFileSync(root + '/full.json', JSON.stringify(result, null, 2))
fs.writeFileSync(root + '/summary.json', JSON.stringify(summary, null, 2))
console.table(summary)
assert.deepEqual(errors, [])
assert.equal(result.glError, 0)
