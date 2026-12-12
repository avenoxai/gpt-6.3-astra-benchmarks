// Frames are drawn at their own simulation times. Capture uses the very same canvas.
// Raw AVC Annex B is streamed to disk in bounded chunks, then muxed with no re-encode.
import {chrome,gpu} from './browser.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
export async function capture({dest,source='qa/inner.json',start=0,duration=3,width=1920,fps=60,mode='play',bitrate,query='',url=process.env.URL||'http://127.0.0.1:5176/',poses=null,offset=0,film='',collect=false,locks=null,retro=false,live=false,program=null}){
 const b=await chrome(),startTime=performance.now(),errors=[]
 const height=width*9/16, frames=Math.round(duration*fps)
 const output=dest+'.h264'
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 const fd=fs.openSync(output,'w')
 try{
  const page=await b.newPage({viewport:{width,height}})
  page.on('pageerror',e=>{console.error(e);errors.push(String(e))})
  page.on('console',m=>{if(['error','warning'].includes(m.type())){console.log(m.text().slice(0,480));if(m.type()==='error')errors.push(m.text())}})
  let packets=0
  await page.exposeFunction('saveChunk',(s,count)=>{fs.writeSync(fd,Buffer.from(s,'base64'));packets+=count})
  if(live)await page.exposeFunction('ticketFrame',async()=> (await page.screenshot({type:'jpeg',quality:98})).toString('base64'))
  await page.goto(url+(live?'?qa&':'?qa&capture&')+query)
  await page.waitForFunction(()=>window.sv!==undefined,null,{timeout:30000})
  const env=await gpu(page)
  if(program){
   if(program.timeline.length!==frames||fps!==60||live||locks)throw Error('invalid program')
   if(program.title)await page.addScriptTag({content:fs.readFileSync('tools/title/card.mjs','utf8').replace('export function makeCard','window.makeCard=function makeCard')})
  }
  const {keys,view=[]}=JSON.parse(fs.readFileSync(source))
  const stamp=performance.now()
  const result=await page.evaluate(async({width,height,fps,keys,start,frames,mode,bitrate,poses,film,offset,collect,locks,retro,live,view,program})=>{
   const api=window.sv
   const canvas=document.querySelector('#world')
   api.resize(width,height)
   const image=live?document.createElement('canvas'):canvas
   let ink,lastImage,animated,index=0,yaw=0,pitch=0,receipt
   if(live){
    image.width=width;image.height=height
    ink=image.getContext('2d',{alpha:false})
    await document.fonts.ready
   }
   const hud=document.querySelector('#instruments')
   async function bill(age){
    if(!animated){
     api.ticket()
     const g=api.get()
     receipt={route:g.route,n:g.n,hits:g.hits,quality:g.quality,rescues:g.rescues,done:g.done}
     animated=document.getAnimations()
     for(const a of animated){a.pause();a.currentTime=0}
     if(!animated.length)throw Error('no ticket animation')
    }
    // Copy the actual browser compositor during the ticket animation. The
    // end screen stays at rest in the game once the ticket has landed.
    if(!lastImage||age<=.61){
     for(const a of animated)a.currentTime=age*1000
     await new Promise(requestAnimationFrame)
     const im=new Image()
     im.src='data:image/jpeg;base64,'+await window.ticketFrame()
     await im.decode()
     lastImage=im
    }
    ink.drawImage(lastImage,0,0)
   }
   if(!window.VideoEncoder)throw Error('WebCodecs unavailable')
   const config={alpha:'discard',codec:width>1920?'avc1.640034':'avc1.64002a',width,height,bitrate,framerate:fps,hardwareAcceleration:'prefer-hardware',latencyMode:'realtime',bitrateMode:'variable',avc:{format:'annexb'}}
   let support=await VideoEncoder.isConfigSupported(config)
   if(!support.supported){config.hardwareAcceleration='no-preference';support=await VideoEncoder.isConfigSupported(config)}
   if(!support.supported)throw Error('Unsupported encoder '+JSON.stringify(config))
   let failure,received=0,chain=Promise.resolve(),bytes=0,pending=[],times=[],nextKey=0
   function send(){
    const n=pending.length
    if(!n)return
    const arr=new Uint8Array(bytes)
    let p=0
    for(const buf of pending){arr.set(buf,p);p+=buf.length}
    let s=''
    for(p=0;p<arr.length;p+=16384)s+=String.fromCharCode(...arr.subarray(p,p+16384))
    chain=chain.then(()=>window.saveChunk(btoa(s),n));bytes=0;pending=[]
   }
   const encoder=new VideoEncoder({error:e=>failure=e,output:c=>{
    const buf=new Uint8Array(c.byteLength);c.copyTo(buf)
    bytes+=buf.length;pending.push(buf);times.push(c.timestamp);received++
    if(bytes>800000||pending.length>=24)send()
   }})
   encoder.configure(config)
   const shots=[],stats=[]
   let track=-1,credit,makeTitle,extraDraws=0
   if(program?.title){
    credit=document.createElement('canvas')
    credit.width=width;credit.height=height
    makeTitle=window.makeCard(credit,program.title.svg,program.title.variant)
   }
   function editorial(v){
    if(v.title!=null){makeTitle(v.title);return {p:null,stats:{card:v.title}}}
    if(v.opening){
     track=-1
     if(!v.samples)return api.film(v.opening,v.n/60)
     const g=v.clock,c=v.samples
     if(!(c%2)||v.opening!=='glass')throw Error('wrong shutter mode')
     let center
     for(let k=0;k<c;k++){
      const dt=v.span*((k+.5)/c-.5)
      api.set({...g,n:g.n+dt})
      api.world.expose(k,c)
      const lens=api.draw('glass')
      if(k===(c-1)/2)center=lens
     }
     extraDraws+=c-1
     return center
    }
    if(v.state){track=-1;api.set(v.state)}
    else{
     const id=v.track??0
     if(track!==id||nextKey>v.n){api.reset();nextKey=0;track=id}
     const tape=id?program.game:keys
     if(v.n>tape.length||v.n<0)throw Error('invalid tape range '+v.n)
     api.advance(tape.slice(nextKey,v.n));nextKey=v.n
    }
    const shot=api.draw(v.mode||'play',v.pose,v.yaw,v.pitch)
    if(shot.n!==v.n)throw Error('divergent editorial clock at '+v.n)
    if(v.match){
     const g=api.get()
     for(const k of ['x','s','a','v','spin','cam','r','boost','horn','child','mother','cue']){
      if(g[k]!==v.match[k]&&!(typeof g[k]==='number'&&Math.abs(g[k]-v.match[k])<1e-8))throw Error('divergent '+k+' at '+v.n+' '+g[k]+' '+v.match[k])
     }
    }
    return shot
   }
   api.reset()
   for(let f=0;f<frames;f++){
    if(failure)throw failure
    const t=start+f/fps
    let frame
    const item=program?.timeline[f]
    if(item)frame=editorial(item)
    else if(live&&Math.round(t*60)<0)frame=api.intro(t+12.5)
    else if(film)frame=api.film(film,t,keys)
    else{
     if(live&&api.get().n<0)api.reset()
     const stop=live?Math.min(keys.length,Math.round(t*60)):Math.round(t*60)
     if(stop>keys.length)throw Error('recording ended before requested frame '+stop)
     if(locks&&!retro){
      const d=locks[f]
      const wake=f===0?d.wake:api.get().wake
      if(f&&d.n%5===0){wake.unshift([d.x,d.s,d.a,d.v]);if(wake.length>108)wake.pop()}
      api.set({...d,wake})
     }else api.advance(keys.slice(nextKey,stop))
     nextKey=stop
     if(live){
      while(index<view.length&&view[index][0]<stop){
       yaw=view[index][1];pitch=view[index++][2]
      }
     }
     frame=api.draw(mode,poses?.[f+offset],yaw,pitch)
     if(live&&api.get().n!==stop)throw Error('replay clock divergence at '+stop)
     if(locks){
      const state=api.get(),ref=locks[f]
      for(const name of ['n','x','s','a','r','v','spin','boost','arrival','horn','child','mother']){
       if(!Number.isFinite(state[name])||Math.abs(state[name]-ref[name])>1e-8) throw Error('mismatching '+name+' '+f+' '+state[name]+' '+ref[name])
      }
      if(state.wake.length!==ref.history)throw Error('wake '+f)
      for(let j=0;j<8;j++){
       if(Math.abs(frame.p[j]-poses[f][j])>1e-10)throw Error('lens or pose mismatch '+f)
      }
     }
    }
    if(collect)shots.push(frame.p)
    if(f%fps===0)stats.push(frame.stats)
    if(live){
     if(api.get().done)await bill(t-keys.length/60)
     else{
      if(t>=keys.length/60)throw Error('tape ended before docking and reunion')
      ink.drawImage(canvas,0,0)
      if(t>=0){api.instruments({});ink.drawImage(hud,0,0)}
     }
    }
    const v=new VideoFrame(item?.title!=null?credit:image,{timestamp:Math.round(f*1e6/fps),duration:Math.round((f+1)*1e6/fps)-Math.round(f*1e6/fps)})
    encoder.encode(v,{keyFrame:f%(fps*2)===0||!!item?.cut});v.close()
    if(encoder.encodeQueueSize>5)await new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}))
    if(f%30===29)await chain
    if(live&&f%300===299&&received&&times.length>600){await encoder.flush();send();await chain}
   }
   await encoder.flush();send();await chain;encoder.close()
   if(failure)throw failure
   return {config,receipt,received,stats,shots,extraDraws,uniqueTimes:new Set(times).size,first:times[0],last:times.at(-1),inOrder:times.every((v,i)=>v===Math.round(i*1e6/fps))}
  },{width,height,fps,keys,start,frames,mode,bitrate:bitrate||Math.round(width*height*fps*.25),poses,film,offset,collect,locks,retro,live,view,program})
  const seconds=(performance.now()-stamp)/1000
  if(packets!==frames||result.uniqueTimes!==frames||!result.inOrder||errors.length)throw Error('frame/order mismatch '+JSON.stringify({packets,frames,errors,unique:result.uniqueTimes,inOrder:result.inOrder}))
  execFileSync('ffmpeg',['-loglevel','error','-y','-fflags','+genpts','-framerate',String(fps),'-f','h264','-i',output,'-c:v','copy','-bsf:v','setts=pts=round(N/('+fps+'*TB)):dts=round(N/('+fps+'*TB)):duration=round(1/('+fps+'*TB))','-video_track_timescale','1200000','-movflags','+faststart',dest+'.mp4'])
  const stream=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,nb_frames,duration,avg_frame_rate,r_frame_rate','-of','json',dest+'.mp4'])).streams[0]
  if(stream.width!==width||stream.height!==height||+stream.nb_frames!==frames||Math.abs(+stream.duration-frames/fps)>.00002||stream.avg_frame_rate!==fps+'/1')throw Error('Bad mux '+JSON.stringify(stream))
  const report={stream,env,source,mode,film,live,assembly:program?.id,query,start,frames,seconds,locked:locks?frames:0,renderFPS:frames/seconds,elapsed:(performance.now()-startTime)/1000,bytes:fs.statSync(dest+'.mp4').size,...result}
  fs.writeFileSync(dest+'.json',JSON.stringify(report));fs.unlinkSync(output)
  console.log(dest,frames,'frames,',width,'x',height,'@',fps,'in',seconds.toFixed(2),'s,',report.renderFPS.toFixed(2),'fps,',(report.bytes/1e6).toFixed(2),'MB')
  return report
 }finally{fs.closeSync(fd);await b.close()}
}
if(import.meta.url===new URL('file://'+process.argv[1]).href){
 const [dest,start,duration,width,fps,mode,query,source,film]=process.argv.slice(2)
 await capture({dest,start:+start||0,duration:+duration||3,width:+width||1920,fps:+fps||60,mode,query,source,film,live:!!process.env.LIVE,collect:!!process.env.POSES,poses:process.env.LOCK?JSON.parse(fs.readFileSync(process.env.LOCK)).shots:null})
}
