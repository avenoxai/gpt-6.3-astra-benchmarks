const {WebSocketServer}=require('ws'),{spawn}=require('child_process'),fs=require('fs'),crypto=require('crypto'),boot=require('./probe.cjs')
const preview=process.argv.includes('--preview'),W=preview?768:1920,H=preview?432:1080,stride=preview?3:1,rate=60/stride,total=2400/stride,audio=preview?[]:['-i','mix.wav']
const file=preview?'motion.mp4':'master-'+Date.now()+'.mp4';
let browser,ff,wss
async function start(){
 const app=await boot();browser=app.browser;let page=app.page,errors=[]
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 wss=new WebSocketServer({port:0,host:'127.0.0.1',maxPayload:W*H*4+32,perMessageDeflate:false});
 await new Promise(r=>wss.on("listening",r))
 const frames=new Set(),t0=Date.now()
 ff=spawn('ffmpeg',['-loglevel','warning','-nostdin',preview?'-y':'-n','-f','rawvideo','-video_size',W+'x'+H,'-pix_fmt','rgba','-framerate',String(rate),'-i','pipe:0',...audio,'-filter_threads','2','-vf','vflip,scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','4','-crf',preview?'17':'15','-maxrate','36M','-bufsize','44M','-preset',preview?'veryfast':'medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g',String(rate*2),...(!preview?['-c:a','aac','-ar','48000','-b:a','256k']:[]),'-movflags','+faststart',file],{stdio:['pipe','inherit','inherit']})
 let done=new Promise((resolve,reject)=>ff.on('close',c=>!c?resolve():reject(Error('encoder code '+c))))
 ff.stdin.on('error',e=>{console.error(e);process.exit(1)})
 wss.on('connection',ws=>{
 ws.on('message',data=>{
 if(data.length!==W*H*4)throw Error('frame bytes')
 let hash=crypto.createHash('sha256').update(data).digest('hex')
 if(frames.has(hash))throw Error('repeat '+frames.size)
 frames.add(hash)
 if(frames.size%120===0)console.log(frames.size,((Date.now()-t0)*.001).toFixed(1)+'s', (frames.size*1000/(Date.now()-t0)).toFixed(2)+' fps')
 const ack=()=>ws.send('next')
 if(!ff.stdin.write(data))ff.stdin.once('drain',ack);else ack()
 })
 })
 let finish=await page.evaluate(async({port,W,H,stride,preview})=>{
 let r=window.run,gl=r.gl.getContext();r.size(W,H,!preview)
 await document.fonts.ready;await r.gl.compileAsync(r.scene,r.cam)
 for(let f of [0,122,800,1132,1312,1760,1945,2360,0])r.seek(f)
 gl.finish();let code=gl.getError();if(code)throw Error('GL warmup '+code)
 const ws=new WebSocket("ws://127.0.0.1:"+port),image=new Uint8Array(W*H*4)
 return await new Promise((resolve,reject)=>{
 let f=0;
 function step(){
 if(f>=2400){ws.close();let p=r.state();resolve([p.n,p.win,p.fail,p.s]);return}
 r.seek(f)
 gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,image)
 if(gl.getError()!==gl.NO_ERROR||gl.isContextLost()){reject('problem frame '+f);return}
 ws.send(image);f+=stride
 }
 ws.onopen=step;ws.onmessage=step;ws.onerror=()=>reject('socket error')
 })
 },{port:wss.address().port,W,H,stride,preview})
 ff.stdin.end();wss.close();await browser.close();await done
 console.log('Captured',frames.size,'unique RGBA. End',finish,'file',file)
 if(!finish[1]||finish[2]||frames.size!==total||errors.length)throw Error('invalid result '+errors)
 if(!preview)fs.writeFileSync('rendition.json',JSON.stringify({file,frames:frames.size,finish,hashes:[...frames]}))
}
start().catch(async e=>{console.error(e);if(ff)ff.kill();if(browser)await browser.close();process.exit(1)})
