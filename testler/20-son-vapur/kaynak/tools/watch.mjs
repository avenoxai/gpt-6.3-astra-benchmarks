import {chrome} from './browser.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const [dest='qa/r4/watch',options='voyage,slim',full='1']=process.argv.slice(2)
const source=process.env.SOURCE||'qa/r4/lab-g/tide-inner-8.json'
fs.mkdirSync(dest,{recursive:true})
const tape=JSON.parse(fs.readFileSync(source))
const {keys}=tape
const dock=tape.marks.find(m=>m[1]==='soft')[0],child=tape.marks.find(m=>m[1]==='child')[0]
const views=[49,490,13*60,34*60,57*60,126*60,dock-392,dock-86,dock+90,child+260,child+1400,keys.length-354]
const sizes=full==='1'?[[1600,900]]:[[1920,1080],[1200,800],[900,504],[640,400],[460,800]]
const b=await chrome(),report=[],errors=[]
try{
 for(const style of options.split(',')){
  const p=await b.newPage()
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto((process.env.URL||'http://127.0.0.1:4176/')+'?qa&dial='+style)
  await p.waitForFunction(()=>!!window.sv)
  for(const [w,h] of sizes){
   const paths=[]
   await p.setViewportSize({width:w,height:h})
   await p.evaluate(([w,h])=>{window.sv.reset();window.sv.resize(w,h)},[w,h])
   let last=0
   for(const [i,n] of views.entries()){
    if(full!=='1'&&![0,3,5,6].includes(i))continue
    const r=await p.evaluate(({data,i})=>{
     const a=window.sv;a.advance(data)
     a.get().cam=[2,4].includes(i);a.draw('play')
     const tip=a.instruments({arrows:i===2})
     const {n,x,s,v,a:heading,horn}=a.get()
     return {tip,n,x,s,v,heading,horn}
    },{data:keys.slice(last,n),i})
    last=n
    const path=dest+'/'+style+'-'+w+'-'+String(i).padStart(2,'0')+'.jpg'
    await p.screenshot({path,quality:94})
    report.push({path,...r});paths.push(path)
   }
   execFileSync('montage',[...paths,'-tile',full==='1'?'3x':'2x','-geometry',full==='1'?'396x+1+1':'394x+1+1','-background','#09162a','-quality','94',dest+'/'+style+'-'+w+'.jpg'])
  }
  await p.close()
 }
 fs.writeFileSync(dest+'/watch.json',JSON.stringify({report,errors},null,2))
 console.log(dest,report.length,'errors',errors.length)
}finally{await b.close()}
