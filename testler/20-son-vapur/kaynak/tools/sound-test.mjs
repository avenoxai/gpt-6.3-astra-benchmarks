// Run with npm's Node version, locally installed Chrome. Output raw signed 16-bit stereo PCM.
import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'

const browser = await chromium.launch({ channel:'chrome',headless:true })
try {
  const page=await browser.newPage()
  const module = stripTypeScriptTypes(readFileSync(new URL('../src/sound.ts',import.meta.url),'utf-8'))
  const {data,stats} = await page.evaluate(async source=>{
    const {Sound}=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(source))
    const sr=48000
    const ctx=new OfflineAudioContext(2,20*sr,sr)
    const audio=new Sound(ctx)
    const events={20:'spoon',42:'spoon',96:'horn',220:'bell',332:'bell',390:'seagull',460:'chime',525:'hit',600:'rope',640:'soft',720:'child',870:'mother',1080:'end'}
    for(let i=0;i<20*60;i++){
      const t=i/60
      audio.tick(t,{t,intro:t<3?t:-1,speed:t<3||t>11?0:11,rudder:t>7&&t<9?.6:0,wind:4,
        boost:0,arch:t>5&&t<8?1:0,fog:t>3&&t<6?1:0,pan:t<5?-.95:.95,
        cue:events[i]||'',dock:t<10?-1:t-10,finale:t<14?-1:t-14,music:t<3||t>14?0:.7})
    }
    const buf=await ctx.startRendering()
    const pcm=new Int16Array(buf.length*2)
    const stats=[]
    for(let c=0;c<2;c++){
      const s=buf.getChannelData(c)
      const peak=s.reduce((v,x)=>Math.max(v,Math.abs(x)),0)
      const rms=(a,b)=>Math.sqrt(s.subarray(a*sr,b*sr).reduce((v,x)=>v+x*x,0)/((b-a)*sr))
      stats.push({peak,rms:rms(0,20),firstBell:rms(3.67,3.83),secondBell:rms(5.54,5.7)})
      for(let j=0;j<s.length;j++) pcm[2*j+c]=s[j]*32767
    }
    const bytes = new Uint8Array(pcm.buffer)
    let bin=''
    for(let k=0;k<bytes.length;k+=8192)bin+=String.fromCharCode(...bytes.subarray(k,k+8192))
    return {data:btoa(bin),stats}
  },module)
  console.log(stats)
  if(stats.some(c=>!(c.peak<1&&c.rms>.003))||!(stats[0].firstBell>stats[1].firstBell&&stats[0].secondBell<stats[1].secondBell))
    throw Error('Check peak, RMS and bell orientation')
  writeFileSync(process.argv[2]||'/tmp/son-vapur-sound.pcm',Buffer.from(data,'base64'))
} finally {
  await browser.close()
}
