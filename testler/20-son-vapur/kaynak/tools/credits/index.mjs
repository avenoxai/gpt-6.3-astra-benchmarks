// Local browser bundle audit for Son Vapur. Does not write to dist.
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, renameSync} from 'node:fs'
import {join, relative, resolve, isAbsolute} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {build} from 'vite'

const root = fileURLToPath(new URL('../../', import.meta.url))
const qa = join(root,'qa/credits')
const notice = 'THIRD-PARTY.txt'
const polyfill = '\0vite/modulepreload-polyfill.js'
const local = file => readFileSync(join(root,file))
const json = file => JSON.parse(local(file))
const sha = data => createHash('sha256').update(data).digest('hex')
const requireThat = (ok,message) => { if (!ok) throw Error(message) }
const reviewed = {
  three: ['0.187.0','LICENSE','8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc'],
  vite: ['8.4.2','LICENSE.md','e373c2e74cd342b9e74d0b8813a8fddf3c9788515669a79c2ac238195673d38b'],
  rolldown: ['1.4.0','LICENSE','23ecfff35a5a2e80d92142f75228912c3b1abc4b5a8337a821ff4397e2f9f734']
}
const reviewedThree = new Set([
  'build/three.core.js','build/three.module.js',
  'examples/jsm/loaders/GLTFLoader.js','examples/jsm/utils/BufferGeometryUtils.js',
  'examples/jsm/utils/SkeletonUtils.js','examples/jsm/geometries/RoundedBoxGeometry.js'
])
const earcut = {
  name:'earcut',version:'3.0.2',license:'ISC',file:'tools/credits/earcut-3.0.2.LICENSE',
  sha256:'324139c19d87af03fda38afea1590e00ca354c4159bdb2ae9e9cec070cfa46a8',
  source:'https://github.com/mapbox/earcut/blob/v3.0.2/LICENSE',
  role:'Three.js çekirdeğindeki Mapbox Earcut üçgenleme kodu.'
}
const watch = /\b(?:[AL]?GPL|MPL|EPL|EUPL|CDDL|OSL|CC-BY-SA|SSPL)(?:-|\b)/i

function files(dir,base=dir) {
  const all = []
  for (const item of readdirSync(dir,{withFileTypes:true})) {
    const f=join(dir,item.name)
    if (item.isDirectory()) all.push(...files(f,base))
    else {
      requireThat(item.isFile(),'Beklenmeyen dosya türü '+f)
      all.push(relative(base,f))
    }
  }
  return all.sort()
}

export function packageNotice(name,lock) {
  const key='node_modules/'+name
  const [version,basename,digest]=reviewed[name]
  const pkg=json(key+'/package.json')
  const pin=lock[key]
  requireThat(pkg.name===name && pin?.version===pkg.version && pkg.version===version,
    name+' sürüm veya kilit değişikliği, kaynak incelemesi gerekiyor')
  requireThat(pkg.license==='MIT' && pin.license===pkg.license, name+' lisans uyuşmazlığı')
  requireThat(pin.resolved==='https://registry.npmjs.org/'+name+'/-/'+name+'-'+version+'.tgz',name+' paket kaynağı değişti')
  const file=key+'/'+basename
  let text=local(file).toString('utf8')
  // Only the polyfill enters the browser. Vite's Node-only dependency inventory
  // begins after the core notice. Its marker and the core hash are checked.
  if (name==='vite') {
    const parts=text.split('\n# Licenses of bundled dependencies\n')
    requireThat(parts.length===2,'Vite lisans bölüm sınırı değişti')
    text=parts[0]
  }
  requireThat(sha(text)===digest,name+' lisans metni değişti')
  const role=name==='three' ? 'Three.js tarayıcı modülleri ve eklentileri.' :
    name==='vite' ? 'Tarayıcıya eklenen modulepreload yardımcısı.' :
    'Vite yardımcısını üreten Rolldown eklentisi için ek kaynak bildirimi.'
  return {name,version,license:pkg.license,sha256:digest,file,source:pin.resolved,role,text}
}

export function inspect(outputs) {
  const modules=[], artifacts={}
  const internal=new Set(outputs.map(x=>x.fileName))
  let usesEarcut=false, usesPreload=false
  for (const f of outputs) {
    const bytes=Buffer.from(f.type==='chunk'?f.code:f.source)
    artifacts[f.fileName]=sha(bytes)
    if (f.type==='asset') {
      requireThat(/\.css$|^index\.html$/.test(f.fileName),'Ek varlık incelenmeli '+f.fileName)
      requireThat(!/\b(?:src|href)\s*=\s*["'](?:https?:)?\/\/|(?:@import|url\()\s*["']?(?:https?:)?\/\//i.test(bytes.toString()),'Harici kaynak incelenmeli')
      continue
    }
    for (const dep of [...f.imports,...f.dynamicImports])
      requireThat(internal.has(dep),'Harici modül incelenmeli '+dep)
    for (const [id,m] of Object.entries(f.modules)) {
      const path=isAbsolute(id)?relative(root,id):id
      if (path==='index.html'||(path.startsWith('src/')&&!path.includes('/node_modules/'))) continue
      requireThat(Number.isFinite(m.renderedLength),'Eksik çıktı bilgisi '+path)
      if (m.renderedLength===0 && !path.endsWith('.css')) continue
      const record={chunk:f.fileName,renderedLength:m.renderedLength}
      if (id===polyfill) {
        requireThat(m.code?.includes('processPreload') && f.code.includes('modulepreload'),'Önyükleme yardımcısı incelenmeli')
        usesPreload=true
        modules.push({...record,name:'vite',path:polyfill.slice(1),virtual:true})
        continue
      }
      const modulePath=path.slice('node_modules/three/'.length)
      requireThat(path.startsWith('node_modules/three/') && reviewedThree.has(modulePath),
        'Yeni tarayıcı modülü incelenmeli '+path)
      if (modulePath==='build/three.core.js') {
        requireThat(local(path).includes('copy of mapbox/earcut version '+earcut.version),'Earcut sürüm belgesi değişti')
        usesEarcut ||= /\bearcutLinked\s*\(/.test(m.code)
      }
      modules.push({...record,name:'three',path:modulePath})
    }
  }
  requireThat(modules.some(x=>x.name==='three'),'Three.js modül izi bulunamadı')
  for (const file of files(join(root,'public'))) {
    requireThat(['tea.glb','whale.glb'].includes(file),'Yeni public varlığı incelenmeli '+file)
    artifacts[file]=sha(local('public/'+file))
  }
  return {modules,artifacts,usesEarcut,usesPreload}
}

export async function collect() {
  requireThat(!readdirSync(root).some(f=>/^vite\.config\./.test(f)),'Yeni Vite yapılandırması incelenmeli')
  const result=await build({root,configFile:false,cacheDir:join(qa,'cache'),logLevel:'error',build:{write:false}})
  const data=inspect([result].flat().flatMap(item=>item.output))
  const lock=json('package-lock.json').packages
  const notices=[packageNotice('three',lock)]
  if (data.usesEarcut) {
    const text=local(earcut.file).toString('utf8')
    requireThat(sha(text)===earcut.sha256,'Earcut metni değişti')
    notices.push({...earcut,text})
  }
  if (data.usesPreload) notices.push(packageNotice('vite',lock),packageNotice('rolldown',lock))
  const runtime=new Set(data.modules.map(m=>m.name))
  const tools=Object.keys({...lock[''].dependencies,...lock[''].devDependencies}).filter(name=>!runtime.has(name)).sort()
  const indirectWatch=Object.entries(lock).filter(([k,p])=>k && watch.test(p.license) &&
    existsSync(join(root,k,'package.json'))).map(([path,p])=>({path,version:p.version,license:p.license}))
  const sections=notices.map(n=>[
    n.name+' '+n.version+' | '+n.license,n.role,n.source,
    ...[...new Set(data.modules.filter(m=>m.name===n.name).map(m=>'  '+m.path))].sort(),
    '',n.text
  ].join('\n'))
  const text='SON VAPUR | Tarayıcı sürümü | Üçüncü taraf bildirimleri\n\n'+sections.join('\n'+'='.repeat(72)+'\n\n')
  const report={...data,notices:notices.map(({text,...meta})=>meta),directNotInBrowser:tools,
    installedToolLicensesForReview:indirectWatch,noticeSha256:sha(text)}
  return {report,text}
}

// Read-only. A stale, incomplete or augmented dist cannot receive a passing report.
export function verifyFolder(dir,product,checkNotice) {
  const hashes=product.report.artifacts
  const actual=files(dir).filter(k=>k!==notice && k!=='.DS_Store')
  requireThat(JSON.stringify(actual)===JSON.stringify(Object.keys(hashes).sort()),'dist dosya listesi farklı, üretim derlemesini yenile')
  for (const path of actual)
    requireThat(sha(readFileSync(join(dir,path)))===hashes[path],'dist içeriği farklı '+path)
  if (checkNotice) requireThat(readFileSync(join(dir,notice),'utf8')===product.text,'THIRD-PARTY.txt eksik veya eski')
}

function save(name,content) {
  const path=join(qa,name),tmp=path+'.'+process.pid+'.tmp'
  writeFileSync(tmp,content,{flag:'wx'})
  renameSync(tmp,path)
}
async function run(args) {
  const [mode='--prepare',dir='dist']=args
  requireThat(args.length<=2 && ['--prepare','--check','--inspect'].includes(mode),
    'node tools/credits/index.mjs [--prepare|--check|--inspect] [dist]')
  const product=await collect()
  if (mode!=='--inspect') verifyFolder(resolve(dir),product,mode==='--check')
  const report={...product.report,distCompared:mode!=='--inspect',noticeCompared:mode==='--check'}
  if (mode!=='--check') {
    mkdirSync(qa,{recursive:true})
    save(notice,product.text)
    save('audit.json',JSON.stringify(report,null,2)+'\n')
  }
  console.log(mode,report.modules.length+' tarayıcı modülü',report.notices.map(n=>n.name+' '+n.version).join(', '))
  console.log(mode==='--check'?'Dağıtım ve bildirim doğrulandı':'qa/credits/'+notice,report.noticeSha256)
  if(mode==='--inspect') console.warn('Yalnız bellekteki üretim grafiği ölçüldü. dist karşılaştırılmadı.')
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  run(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1})
