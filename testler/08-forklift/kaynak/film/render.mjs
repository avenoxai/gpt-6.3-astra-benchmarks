import {createServer} from 'node:http'
import {createHash,randomUUID} from 'node:crypto'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createReadStream,existsSync,writeFileSync,appendFileSync,readFileSync,mkdirSync,renameSync,statfsSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import puppeteer from 'puppeteer-core'
import {WebSocketServer} from 'ws'
if(process.platform!=='linux')throw Error('Film export is configured for the remote Linux GPU.')
const app=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const work=resolve(process.argv[2]),preview=process.argv.includes('--preview')
const w=preview?640:1920,h=preview?360:1080,step=preview?5:1,rate=60/step,N=rate*40
const filename=resolve(work,preview?'movement.mp4':'master.mp4')
if(existsSync(filename))throw Error('Output occupied '+filename)
if(!existsSync(resolve(work,'job.f32')))throw Error('Prepare job.f32 first')
const chunks=filename+'.parts'
mkdirSync(chunks,{recursive:true})
const hash=new Set(),started=Date.now(),period=rate*2
let next=0,ff,browser,busy=false,error
const item=i=>resolve(chunks,'shot'+String(i).padStart(3,'0')+'.mp4')
const idfile=resolve(chunks,'frames.txt')
const ids=existsSync(idfile)?readFileSync(idfile,'utf8').trim().split('\n'):[]
if(process.argv.includes('--resume')){
 while(next<N&&existsSync(item(next/period+1))&&ids.length>=next+period){
   for(let i=0;i<period;i++)hash.add(ids[next++])
 }
 if(existsSync(item(next/period)))renameSync(item(next/period),item(next/period)+'.interrupted-'+Date.now())
}else if(existsSync(item(0)))throw Error('Use a clean folder, or --resume for this render')
writeFileSync(idfile,next?Array.from(hash).join('\n')+'\n':'')
const token=randomUUID()
const server=createServer((req,res)=>{
 const uri=req.url.split('?')[0]
 if(uri==='/favicon.ico'){res.writeHead(204);return res.end()}
 if(['/', '/lib/assets.js','/lib/depo.js'].includes(uri)){
  res.setHeader('Content-Type',uri==='/'?'text/html; charset=utf-8':'application/javascript')
  return createReadStream(app+(uri==='/'?'/index.html':uri)).pipe(res)
 }
 res.writeHead(404);res.end()
})
const sockets=new WebSocketServer({server,path:'/'+token,maxPayload:w*h*4,perMessageDeflate:false})
sockets.on('connection',socket=>socket.on('message',async pixels=>{
 try{
  if(pixels.length!==w*h*4||busy||!ff||error)throw error||Error('Unexpected packet')
  busy=true
  const checksum=createHash('sha1').update(pixels).digest('hex')
  if(hash.has(checksum))throw Error('Duplicate frame '+next)
  hash.add(checksum)
  if(!ff.stdin.write(pixels))await once(ff.stdin,'drain')
  appendFileSync(idfile,checksum+'\n')
  next++
  if(next%60===0||next===1){
   console.log(next+'/'+N,((Date.now()-started)/1e3).toFixed(1)+' s')
   let fs=statfsSync(work)
   while(fs.bavail*fs.bsize<125829120){await new Promise(r=>setTimeout(r,3000));fs=statfsSync(work)}
  }
  busy=false;socket.send(String(next))
 }catch(e){error=e;socket.close(1011,'pipeline error')}
}))
server.listen(0,'127.0.0.1');await once(server,'listening')
try{
 browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',userDataDir:resolve(work,'chrome'),headless:true,protocolTimeout:3600000,args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle='+(process.env.ANGLE_BACKEND||'vulkan'),'--disable-software-rasterizer',...(process.env.ANGLE_BACKEND==='gl'?[]:['--enable-features=Vulkan','--disable-vulkan-surface']),...(process.getuid()===0?['--no-sandbox']:[]),'--disable-background-timer-throttling','--disable-renderer-backgrounding','--no-first-run','--renderer-process-limit=2']})
 const page=await browser.newPage()
 page.on('pageerror',e=>{error=e;console.error(e)})
 page.on('console',msg=>{if(msg.type()==='error')error=Error(msg.text());console.log(msg.type(),msg.text().slice(0,700))})
 await page.goto('http://127.0.0.1:'+server.address().port+'/?film&w='+w+'&h='+h,{timeout:120000})
 await page.waitForFunction(()=>window.ready||window.failure,{timeout:120000})
 const fail=await page.evaluate(()=>window.failure)
 if(fail||error)throw error||Error(fail)
 const gpu=await page.evaluate(()=>{
  const gl=document.getElementById('canvas').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
 })
 console.log('WebGL renderer',gpu)
 if(/swiftshader|llvmpipe|software rasterizer|lavapipe/i.test(gpu))throw Error('Hardware WebGL2 unavailable')
 ff=spawn('ffmpeg',['-nostdin','-loglevel','error','-n','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-framerate',String(rate),'-i','pipe:0','-vf','vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-filter_threads','2','-an','-c:v','libx264','-threads','4','-crf',preview?'19':'15','-preset',preview?'veryfast':'medium','-g',String(period),'-sc_threshold','0','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-f','segment','-segment_time','2','-reset_timestamps','1','-segment_start_number',String(next/period),resolve(chunks,'shot%03d.mp4')],{stdio:['pipe','ignore','inherit']})
 const finish=once(ff,'close')
 ff.stdin.on('error',e=>{error=e})
 await page.evaluate(async({w,h,N,step,next,token})=>{
   const gl=document.getElementById('canvas').getContext('webgl2'),frame=new Uint8Array(w*h*4)
   const socket=new WebSocket('ws://'+location.host+'/'+token)
   await new Promise((ok,no)=>{socket.onopen=ok;socket.onerror=no})
   for(let i=next;i<N;i++){
    draw(i*step)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,frame)
    const err=gl.getError()
    if(err||gl.isContextLost())throw Error('WebGL '+err+' at frame '+i)
    await new Promise((ok,no)=>{
      socket.onclose=()=>no(Error('Disconnected at '+i))
      socket.onmessage=e=>Number(e.data)===i+1?ok():no(Error('Lost frame '+i))
      socket.send(frame)
    })
   }
   socket.close()
 },{w,h,N,step,next,token})
 ff.stdin.end()
 const [code]=await finish
 if(code||error||hash.size!==N)throw error||Error('Incomplete output '+code+' '+next)
 writeFileSync(filename+'.txt',Array.from(hash).join('\n')+'\n')
 console.log('Complete — distinct frames',hash.size)
}finally{
 if(ff&&!ff.stdin.writableEnded)ff.stdin.end()
 if(browser)await browser.close()
 sockets.close();server.closeAllConnections();server.close()
}
const list=resolve(chunks,'join.txt')
writeFileSync(list,Array.from({length:20},(_,i)=>'file shot'+String(i).padStart(3,'0')+'.mp4\nduration 2.000\n').join(''))
const mux=spawn('ffmpeg',['-nostdin','-loglevel','error','-n','-f','concat','-safe','1','-i',list,'-f','f32le','-ar','48000','-ac','2','-i',resolve(work,'job.f32'),'-c:v','copy','-c:a','aac','-ar','48000','-b:a','256k','-movflags','+faststart',filename],{stdio:'inherit'})
if((await once(mux,'close'))[0])throw Error('Mux failed')
