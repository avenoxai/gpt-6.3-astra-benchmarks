import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {collect,inspect,packageNotice,verifyFolder} from './index.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const qa=join(root,'qa/credits')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const read=p=>readFileSync(join(root,p),'utf8')
const lock=JSON.parse(read('package-lock.json')).packages
const first=await collect()
const {report,text}=first
const again=await collect()
assert.equal(again.text,text)
assert.equal(report.noticeSha256,digest(text))
assert.ok(!text.includes(root))
assert.ok(report.usesEarcut && report.usesPreload)
assert.deepEqual(report.notices.map(x=>x.name),['three','earcut','vite','rolldown'])
for (const n of report.notices) {
  const input=read(n.file)
  const notice=(n.name==='vite'?input.split('\n# Licenses of bundled dependencies\n')[0]:input)
  assert.equal(digest(notice),n.sha256)
  assert.equal(text.split(notice).length,2)
}
for(const key of ['playwright-core','typescript','ws','tsx','@types/three']) {
  assert.ok(report.directNotInBrowser.includes(key))
  assert.ok(!text.includes(key+' '))
}
for(const name of ['GLTFLoader','BufferGeometryUtils','SkeletonUtils','RoundedBoxGeometry']) {
  assert.ok(report.modules.some(x=>x.path.endsWith('/'+name+'.js')))
}
assert.doesNotMatch(text,/Licenses of bundled dependencies|lightningcss|@jridgewell/)
console.log('OK  Deterministic notice, source hashes, runtime modules, excluded tools')
const changed={...lock,'node_modules/three':{...lock['node_modules/three'],version:'0.0.1'}}
assert.throws(()=>packageNotice('three',changed),/sürüm/)
changed['node_modules/three']={...lock['node_modules/three'],license:'MPL-2.0'}
assert.throws(()=>packageNotice('three',changed),/lisans/)
changed['node_modules/three']={...lock['node_modules/three'],resolved:'file:other'}
assert.throws(()=>packageNotice('three',changed),/kaynağı/)
const sample={
  type:'chunk',fileName:'index.js',code:'demo',imports:[],dynamicImports:[],
  modules:{[join(root,'node_modules/three/build/three.module.js')]:{renderedLength:10}}
}
const plus=(key,renderedLength)=>({...sample,modules:{...sample.modules,[key]:{renderedLength}}})
assert.throws(()=>inspect([plus(join(root,'node_modules/ws/index.js'),15)]),/Yeni tarayıcı/)
assert.throws(()=>inspect([plus('\\0unknown-runtime-helper',20)]),/Yeni tarayıcı/)
assert.throws(()=>inspect([plus(join(root,'node_modules/three/examples/jsm/libs/other.js'),20)]),/Yeni tarayıcı/)
assert.throws(()=>inspect([{...sample,dynamicImports:['https://example.invalid/vendor.js']}]),/Harici/)
assert.equal(inspect([plus(join(root,'node_modules/ws/index.js'),0)]).modules.length,1)
console.log('OK  Version, license, archive, unknown module, virtual helper, external import, tree shaking')
mkdirSync(qa,{recursive:true})
const dir=mkdtempSync(join(qa,'fixture-'))
try {
  // Never stage fixtures in dist. Only the in-memory expected digest is substituted.
  const fixture={text,report:{artifacts:{'index.js':digest('demo')}}}
  writeFileSync(join(dir,'index.js'),'demo')
  verifyFolder(dir,fixture,false)
  assert.throws(()=>verifyFolder(dir,fixture,true),/ENOENT/)
  writeFileSync(join(dir,'THIRD-PARTY.txt'),text.slice(0,-3))
  assert.throws(()=>verifyFolder(dir,fixture,true),/eksik/)
  writeFileSync(join(dir,'THIRD-PARTY.txt'),text)
  verifyFolder(dir,fixture,true)
  writeFileSync(join(dir,'index.js'),'changed')
  assert.throws(()=>verifyFolder(dir,fixture,true),/içeriği/)
  writeFileSync(join(dir,'rogue.js'),'not part of the build')
  assert.throws(()=>verifyFolder(dir,fixture,true),/dosya listesi/)
} finally {
  rmSync(dir,{recursive:true})
}
console.log('OK  Missing or truncated notice, exact notice, modified content, stale file')
