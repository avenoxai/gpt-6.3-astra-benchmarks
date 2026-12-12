import {WebSocketServer} from 'ws'
import {createServer} from 'node:http'
import {readFile,writeFile} from 'node:fs/promises'
import puppeteer from 'puppeteer-core'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
const w=+(process.env.W||1280),h=Math.round(w*9/16),sc=+(process.env.SCALE||1)
let writer,expected=0
const server=createServer(async(req,res)=>{
 try{
 const pathname=req.url.split('?')[0]
 if(pathname==='/favicon.ico'){res.writeHead(204);return res.end()}
 const name=pathname.slice(1)||'frame.html'
 if(!['frame.html','live.js','flow.png','firmament.png','island.png','tide.m4a'].includes(name))throw Error('not allowed')
 const content=await readFile(name)
 res.setHeader('Content-Type',({'html':'text/html','js':'text/javascript','m4a':'audio/mp4','png':'image/png'})[name.split('.').pop()])
 res.end(content)
 }catch(e){res.writeHead(404);res.end()}
})
const ws=new WebSocketServer({server,perMessageDeflate:false,maxPayload:w*h*4})
ws.on('connection',(socket,req)=>{
 if(req.headers.origin!==base){socket.close();return}
 socket.on('message',async ch=>{
   if(!writer||ch.length!==w*h*4){socket.close();return}
   if(!writer.stdin.write(ch))await once(writer.stdin,'drain')
   socket.send(String(expected++))
 })
})
server.listen(0,'127.0.0.1');await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const linux=process.platform==='linux'
const exe=process.env.CHROME_BIN||(linux?'/usr/bin/google-chrome':'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
const gpu=linux?['--use-gl=angle','--use-angle='+(process.env.ANGLE_BACKEND||'vulkan'),'--disable-software-rasterizer','--disable-dev-shm-usage',...(process.env.ANGLE_BACKEND==='gl'?[]:['--enable-features=Vulkan','--disable-vulkan-surface'])]:['--use-angle=metal']
const browser=await puppeteer.launch({executablePath:exe,headless:true,userDataDir:process.cwd()+'/chrome',args:['--enable-gpu',...gpu,'--ignore-gpu-blocklist','--no-first-run','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-networking','--disable-sync','--disk-cache-size=10485760'],protocolTimeout:2400000})
try{
 const p=await browser.newPage();await p.setViewport({width:w,height:h})
 p.on('console',m=>console.log(m.text().slice(0,3200)));p.on('pageerror',e=>console.error(e))
 await p.goto(base+'/?film&w='+w+'&scale='+sc+(process.env.SHUTTER?'&shutter':''))
 await p.waitForFunction('window.sim',{timeout:90000})
 if(linux){
  const gpuName=await p.evaluate(()=>{const gl=sim.gl,ext=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)})
  if(/swiftshader|llvmpipe|softpipe|lavapipe/i.test(gpuName))throw Error('Hardware GPU unavailable: '+gpuName)
 }
 const start=Date.now()
 if(!process.env.MODE){
 for(let t of process.argv.slice(2)){
   const str=await p.evaluate(t=>{sim.draw(+t);return document.querySelector('canvas').toDataURL('image/png').split(',')[1]},t)
   await writeFile('t'+t+'.png',Buffer.from(str,'base64'))
 }
 }else{
   const fps=+(process.env.FPS||60),n=+(process.env.N||2400),file=process.env.OUT||'test.mp4',mode=process.env.MODE
   const audio=mode==='render'?['-i','tide.wav','-c:a','aac','-b:a','320k']:[]
   writer=spawn('ffmpeg',['-nostdin','-n','-loglevel','warning','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-framerate',''+fps,'-i','pipe:0',...audio,'-filter_threads','2','-vf','vflip,scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset',mode==='render'?'fast':'veryfast','-crf',mode==='render'?'14':'16','-threads','4','-x264-params','aq-mode=3:aq-strength=0.82:rc-lookahead=28','-movflags','+faststart',file],{stdio:['pipe','inherit','inherit']})
   const closed=once(writer,'close')
   await p.evaluate(async(n,fps,offset)=>{
    const sock=new WebSocket(location.origin.replace('http','ws'))
    await new Promise((r,j)=>{sock.onopen=r;sock.onerror=j})
    const gl=sim.gl
    const buf=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
    const start=performance.now()
    for(let i=0;i<n;i++){
      sim.draw(i/fps+offset);gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,buf)
      if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('lost frame '+i)
      await new Promise((ok,fail)=>{
        sock.onmessage=e=>+e.data===i?ok():fail(Error('frame mismatch'))
        sock.onclose=()=>fail(Error('pipe closed'))
        sock.send(buf)
      })
      if(i%60===59) console.info(i+1, 'fps', ((i+1)*1000/(performance.now()-start)).toFixed(2))
    }
   sock.close()
   },n,fps,+(process.env.START||0))
   writer.stdin.end()
   const [code]=await closed;if(code||expected!==n)throw Error('ffmpeg failed')
 }
 console.log('done',expected,(Date.now()-start)/1000)
}finally{if(writer&&!writer.stdin.closed)writer.stdin.end();await browser.close();server.close()}
