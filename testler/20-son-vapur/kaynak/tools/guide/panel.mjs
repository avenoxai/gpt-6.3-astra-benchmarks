// Self-contained review page. The local WAVs stay untouched and need no server.
import fs from 'node:fs'
const [name='baseline',edgeName='edge']=process.argv.slice(2)
if(![name,edgeName].every(t=>/^[a-zA-Z0-9_-]+$/.test(t)))throw Error('Invalid take')
const load=t=>JSON.parse(fs.readFileSync('qa/guide/'+t+'/results.json'))
const a=load(name),b=load(edgeName)
const ids=['left60','left25','left8','mid','right8','right25','right60']
function card(take,c,index=0,clipId=c.id){
 const r=c.rows[index],bell=r?.bell
 const f=bell?.beacon??(bell?(Math.atan2(5.45-bell.x,1680-bell.s)*180/Math.PI-bell.heading+540)%360-180:null)
 return {path:take+'/clips/'+clipId,route:bell?.local,beacon:f,ild:r?.mix?.ild,events:c.events.filter(e=>e.n>=(c.intended?.firstTick??0)).map(e=>[e.n,e.cue]),frame:bell?.n}
}
const groups=[
 ids.map(id=>card(name,a.cases.find(c=>c.id===id))),
 ids.map(id=>card(edgeName,b.cases.find(c=>c.id==='beacon-'+id))),
 a.cases.filter(c=>c.kind==='recording').flatMap(c=>c.clips.map(clip=>{
    const idx=c.rows.findIndex(r=>r.hOn-clip.offset===clip.hornOn);return card(name,c,idx,clip.id)
 })),
 b.cases.filter(c=>c.intended).map(c=>card(edgeName,c))
]
fs.writeFileSync('qa/guide/'+name+'/listen.html',`<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Son Vapur · Çan ve yön</title><style>
*{box-sizing:border-box}body{background:#101d2e;color:#fff2d4;font:16px/1.55 system-ui,sans-serif;margin:0}
main{max-width:690px;padding:6vh 24px;margin:auto}h1{font:normal 3.2rem Georgia,serif;margin:.15em 0}
small{color:#e4bb7b;font-size:.8rem;letter-spacing:.12em}p{color:#d7dbe3}hr{margin:1.2em 0;border:0;border-top:1px solid #526274}
button,select{border:1px solid #8b9db6;border-radius:5px;background:#1b2d46;color:#f8efdb;font-size:1rem;padding:.7em 1em;cursor:pointer}
button:hover,button:focus{background:#405975}button.primary{background:#ffd587;color:#142035;border-color:#ffd587}
.bar{display:flex;align-items:center;flex-wrap:wrap;gap:.6em;margin:1em 0;justify-content:space-between}
strong{color:#ffd587}a{color:#d9eee9}audio{display:block;width:100%}#details{min-height:8.5rem}
#answer button{flex:1}#msg{min-height:1.5em;margin-top:1em}#detail{margin-top:.35em;color:#d3d7e2}
</style></head><body><main>
<small>SON VAPUR &nbsp; / &nbsp; 48 kHz · STEREO</small>
<h1>Çan nereden geliyor?</h1>
<p>Önce iki notalı düdüğü, ardından kısa çanı dinle. Çanın geldiği yönü seçince iki kanalın ölçümü ve hedefler açılır. Kulaklık kullanabilirsin.</p>
<div class="bar"><select id="set" aria-label="Örnek grubu"><option>Rota merkezi</option><option>İskele feneri</option><option>İki seferden kesitler</option><option>Çakışma ve yeniden dolum</option></select><span id="index"></span></div>
<hr><audio id="audio" controls preload="metadata"></audio>
<div class="bar" id="answer"><button>Sol</button><button>Orta</button><button>Sağ</button><button>Duymadım</button></div>
<div class="bar"><button class="primary" id="hear">Dinle</button><button id="reveal">Ölçümü göster</button><button id="next">Sonraki</button></div>
<div id="details" aria-live="polite"><strong id="msg"></strong><div id="detail"></div></div><hr>
<p>Ses kaydı değişmeden çalar. Pozitif fark sağ kanalın daha güçlü olduğunu gösterir. Rota, oyunun o anki güvenli geçiş hedefidir. Fener, son iskeledeki tek ışıktır. Karşılaştırma kişisel dinleme içindir. Seçimler kaydedilmez.</p>
</main><script>
const groups=${JSON.stringify(groups)}
const el=id=>document.getElementById(id),audio=el('audio')
let entries=[],i=0
const angle=d=>Math.abs(d)<.5?'karşıda':Math.abs(d).toFixed(1)+'° '+(d<0?'solda':'sağda')
function show(input=''){
 const v=entries[i],id=v.path.split('/').pop()
 el('msg').textContent=(input?'Seçimin '+input.toLowerCase()+' · ':'')+id
 const info=typeof v.ild==='number'?'Rota '+angle(v.route)+', fener '+angle(v.beacon)+'.<br>Sağ eksi sol '+v.ild.toFixed(2)+' dB.':'Eşleşmiş düdük ve çan yok.'
 const ev=el('set').selectedIndex===3?'<br>'+v.events.map(e=>e.join(' ')).join(' · '):''
 el('detail').innerHTML=info+ev+'<br><a href="../'+v.path+'.wav">Tam miks</a> · <a href="../'+v.path+'-bell.wav">Yalnız çan farkı</a>'
}
function load(){
 audio.pause()
 audio.src='../'+entries[i].path+'.wav'
 el('index').textContent=(i+1)+' / '+entries.length
 el('msg').textContent=el('detail').textContent=''
}
function choose(){
 entries=groups[el('set').selectedIndex].slice()
 for(let k=entries.length-1;k>0;k--){
  const j=Math.floor(Math.random()*(k+1))
  const z=entries[j];entries[j]=entries[k];entries[k]=z
 }
 i=0;load()
}
el('set').onchange=choose
el('hear').onclick=async()=>{try{audio.currentTime=0;await audio.play()}catch{el('msg').textContent='WAV açılamadı. Dosya konumunu kontrol et.'}}
el('next').onclick=()=>{i=(i+1)%entries.length;load()}
el('answer').onclick=e=>{if(e.target.tagName==='BUTTON')show(e.target.textContent)}
el('reveal').onclick=()=>show()
choose()
</script></body></html>`)
