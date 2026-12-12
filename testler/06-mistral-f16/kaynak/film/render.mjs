import fs from 'node:fs'
import http from 'node:http'
import {resolve,extname} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from 'playwright-core'
import {createHash} from 'node:crypto'
const root=resolve('../outputs/Mistral')
let [mode,...times]=process.argv.slice(2)
let movie=mode==='film',preview=mode==='preview',interactive=mode==='play'
let W=movie||mode==='full'?1920:mode==='thumb'?640:960,H=W*9/16
let count=0,ff,hashes=new Set
let server=http.createServer(async(req,res)=>{
try{
 let path=req.url.split('?')[0]
 if(path==='/frame'){
 let pieces=[];for await(let part of req)pieces.push(part)
 let buf=Buffer.concat(pieces)
 if(buf.length!==W*H*4||Number(req.headers['x-index'])!==count)throw Error('frame size/order')
 let hash=createHash('md5').update(buf).digest('hex')
 if(hashes.has(hash))throw Error('duplicate '+count)
 hashes.add(hash)
 if(!ff.stdin.write(buf))await once(ff.stdin,'drain')
 count++
 if(count%120===0)console.log(count,hashes.size,((Date.now()-started)/1000).toFixed(1)+'s')
 res.end('ok');return
 }
 if(path==='/')path='/index.html'
 let file=resolve(root,'.'+path);if(!file.startsWith(root+'/')||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 let type={'.js':'text/javascript','.html':'text/html','.m4a':'audio/mp4','.wav':'audio/wav'}[extname(file)]||'application/octet-stream'
 res.writeHead(200,{'Content-type':type,'Content-length':fs.statSync(file).size})
 fs.createReadStream(file).pipe(res)
}catch(e){console.error(e);res.writeHead(500);res.end()}})
server.listen(0,'127.0.0.1')
await once(server,'listening')
let browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist','--no-first-run','--disable-background-timer-throttling','--disable-renderer-backgrounding','--autoplay-policy=no-user-gesture-required']})
let url='http://127.0.0.1:'+server.address().port+'/'
let page=await browser.newPage({viewport:{width:W,height:H}})
let errors=[]
page.on('pageerror',e=>{errors.push(String(e));console.log(e.stack)})
page.on('console',m=>{if(!m.text().includes('404'))console.log(m.text().slice(0,1600));if(m.text().includes('Shader Error'))errors.push(m.text())})
let started=Date.now()
try{
await page.goto(url+(interactive?'':'?film&w='+W+'&h='+H))
await page.waitForFunction(()=>window.stage?.frame!==undefined,null,{timeout:45000})
console.log('ready',Date.now()-started,await page.evaluate(()=>[stage.renderer.info.render,stage.renderer.getContext().getParameter(stage.renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]))
if(errors.length)throw Error('browser errors')
if(movie||preview){
 let fps=movie?60:12,frames=fps*40
 let dest=movie?'master.mp4':'preview.mp4'
 let cmd=['-loglevel','error','-nostdin','-n','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',String(fps),'-i','pipe:0',...(movie?['-i','mix.wav','-c:a','aac','-ar','48000','-b:a','256k']:[]),'-vf','vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset',movie?'fast':'veryfast','-threads','4','-filter_threads','2','-crf',movie?'15':'19','-movflags','+faststart',dest]
 ff=spawn('ffmpeg',cmd,{stdio:['pipe','ignore','inherit']})
 let finished=once(ff,'close')
 started=Date.now()
 await page.evaluate(async({fps,frames,W,H})=>{
 let gl=stage.renderer.getContext(),pixels=new Uint8Array(W*H*4)
 for(let i=0;i<frames;i++){
 stage.frame(i/fps)
 gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
 if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('GPU frame '+i)
 let reply=await fetch('/frame',{method:'POST',headers:{'X-index':String(i)},body:pixels})
 if(!reply.ok)throw Error('write '+i)
 }
 },{frames,fps,W,H})
 ff.stdin.end();let [code]=await finished;if(code!==0||errors.length||count!==frames)throw Error('encoding')
 console.log('Success',count,'unique',hashes.size)
}else if(interactive){await (await import('./check.mjs')).check(page);if(errors.length)throw Error('test')}
else{
 for(let x of times){
 let jpeg=await page.evaluate(t=>{stage.frame(Number(t));return document.querySelector('canvas').toDataURL('image/jpeg',.965).split(',')[1]},x)
 fs.writeFileSync('test/'+x+'.jpg',Buffer.from(jpeg,'base64'))
 }
 console.log('total duration',Date.now()-started)
}
}finally{ff?.stdin.end();await browser.close();server.close()}

