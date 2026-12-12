import fs from 'node:fs'
const file='qa/clock.jsonl'
const lines=fs.existsSync(file)?fs.readFileSync(file,'utf8').trim().split('\n').map(x=>JSON.parse(x)):[]
const [kind='status',remark='',evidence='']=process.argv.slice(2)
const stamp=()=>Math.floor(Date.now()/1000)
const now=stamp()
const format=t=>new Date(t*1000).toLocaleTimeString("tr-TR",{timeZone:'Europe/Istanbul',hour12:false})
if(kind!=='status'){
 if(!['start','check','close','resume','exclude'].includes(kind))throw Error('bad action')
 if(!lines.length||lines.at(-1).kind==='close'||lines.at(-1).kind==='exclude'){
  if(!['start','resume'].includes(kind))throw Error('no running round')
 }else if(kind==='start'||kind==='resume')throw Error('already running')
 if(evidence)for(const path of evidence.split(','))if(!fs.existsSync(path))throw Error('Missing evidence '+path)
 const rec={epoch:lines.length?now:1797041840,kind,remark,evidence,deduct:Number(process.env.EXCLUDE_SEC||0)}
 fs.appendFileSync(file,JSON.stringify(rec)+'\n');lines.push(rec)
}
let total=0,start=0,round=0,active=0,roundStart=0
const md=['# Son Vapur | Kalite günlüğü','', '12 Aralık 2026, İstanbul saati. v0 etiketi d9f8860. Saat kaynağı sistem UNIX zamanı. İlk kurulum, ilk çalışan sürüm, pasif bekleme ve teslim çıktılarının kodlanması süreye dahil edilmez. Paralel çalışmaların ortak zamanı bir kez sayılır. Dondurulan kayıt qa/inner.json, altı poz ve ilk 300 karelik örnek qa/v0/data.json içinde. İlk ölçüm 1920×1080, 59,88 FPS ortanca ve 16,7 ms p95. Bu kısa örnek finaldeki uzun testten ayrıdır.', '']
for(const row of lines){
 const {kind:k,epoch:t,remark,evidence}=row
 if(k==='start'){
  round++;roundStart=t;active=0
  md.push('## Tur '+round+' | '+remark,'','Başlangıç '+format(t),'')
 }
 if(k==='start'||k==='resume')start=t
 if(k==='close'||k==='exclude'){
  const deduction=row.deduct||0
  if(deduction)md.push('- Süre dışında tutulan işlem veya bekleme payı '+deduction+' sn.')
  total+=t-start-deduction;active+=t-start-deduction;start=0
 }
 if(k!=='start')md.push('- '+format(t)+' · '+remark+(evidence?'  '+evidence.split(',').map(p=>'['+p+']('+p+')').join(' '):''))
 if(k==='close')md.push('','Bitiş '+format(t)+'. Bu tur '+(active/60).toFixed(2)+' dakika. Birikimli süre '+(total/60).toFixed(2)+' dakika.','')
}
const open=start?now-start:0
if(kind!=='status')fs.writeFileSync('QUALITY.md',md.join('\n')+'\n')
console.log({round,start:format(roundStart),now:format(now),roundMin:(active+open)/60,totalMin:(total+open)/60,remainingTo180:(10800-total-open)/60,remainingTo210:(12600-total-open)/60})
