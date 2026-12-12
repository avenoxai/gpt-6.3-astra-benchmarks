const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http'),cp=require('child_process')
const [mode,...times]=process.argv.slice(2), sleep=ms=>new Promise(r=>setTimeout(r,ms))
let ff,browser,errors=0,count=0,delay=0,prev=0
const srv=http.createServer((req,res)=>{
 if(req.url==='/frame'){
 let n=0
 req.on('data',b=>{n+=b.length;if(!ff.stdin.write(b)){req.pause();ff.stdin.once('drain',()=>req.resume())}})
 req.on('end',()=>{if(n!==1920*1080*4)res.statusCode=500;count++;res.end('ok')})
 }else if(req.url==='/'||req.url==='/tide.js'){
 res.setHeader('Content-Type',req.url==='/'?'text/html;charset=utf-8':'application/javascript')
 fs.createReadStream('../outputs/'+(req.url==='/'?'index.html':'tide.js')).pipe(res)
 }else{res.writeHead(204);res.end()}
})
async function pressure(){
 if(Date.now()-prev>4500){
 let [cpu,gpu,pressure,disk]=cp.execFileSync('python3',['measure.py'],{encoding:'utf8'}).trim().split(' ').map(Number)
 console.log(new Date().toLocaleTimeString(),'N',count,'CPU',cpu,'GPU',gpu,'pressure',pressure,'GB',disk)
 if(disk<2.3)throw Error('Disk pressure')
 if(cpu>82||pressure>1){await sleep(8000);return pressureRetry()}
 delay=cpu>65||gpu>94?56:gpu>77?19:3;prev=Date.now()
 }
 if(delay)await sleep(delay)
}
function pressureRetry(){prev=0;return pressure()}
async function render(){
 await pressure()
 await new Promise(r=>srv.listen(0,'127.0.0.1',r))
 browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--enable-webgl','--enable-gpu','--ignore-gpu-blocklist','--disable-background-networking','--no-first-run','--disable-sync','--mute-audio']})
 let page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('pageerror',e=>{console.error(e);errors++})
 page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,2400));if(m.type()==='error')errors++})
 if(mode==='ui'){
 let path=require('url').pathToFileURL(require('path').resolve('../outputs/The Ashen Tide.html')).href
 await page.goto(path);await page.waitForSelector('#load',{state:'hidden',timeout:25000})
 const stamp=()=>page.locator('#clock').innerText()
 await page.waitForTimeout(180)
 await page.screenshot({path:'viewer.jpg',type:'jpeg',quality:87})
 await page.click('#play');await page.waitForTimeout(1050);await page.click('#play');let at=await stamp()
 await page.waitForTimeout(240)
 if(at!==await stamp()||at==='00:00.00')throw Error('Pause/Play')
 console.log('Paused',at)
 await page.locator('#time').evaluate(el=>{el.value=780;el.dispatchEvent(new Event('input'))})
 await page.waitForTimeout(370)
 if(await stamp()!=='00:13.00')throw Error('Scrub')
 await page.click('#free');await page.click('#focus button:nth-of-type(2)')
 await page.mouse.move(640,310);await page.mouse.down();await page.mouse.move(702,341,{steps:5});await page.mouse.up();await page.mouse.wheel(0,-30)
 await page.waitForTimeout(400)
 await page.screenshot({path:'orbit.jpg',type:'jpeg',quality:86})
 await page.click('#film')
 console.log('audio',await page.evaluate(()=>{let a=document.querySelector('audio');return [a.duration,a.readyState,a.currentTime,a.error?.message]}))
 if(errors)throw Error('UI')
 console.log('UI complete')
 return
 }

 await page.goto('http://127.0.0.1:'+srv.address().port+'/#capture',{waitUntil:'load'})
 if(errors)throw Error('loading')
 console.log(await page.evaluate(()=>window.engine()))
 if(mode==='test'){
 let w=Number(process.env.WIDTH)||832
 for(let time of times){
 await pressure()
 let str=await page.evaluate(([i,w])=>window.make(i,'test',w,w*9/16),[Number(time)*60,w])
 if(errors)throw Error('shader')
 fs.writeFileSync('test'+time+'.jpg',Buffer.from(str,'base64'))
 console.log('time',time)}
 }else{
 fs.mkdirSync('parts',{recursive:true})
 let K=120
 for(let start=0;start<2400;start+=K){
 let file='parts/'+String(start).padStart(4,'0')+'.mp4'
 if(fs.existsSync(file))continue
 let n=count,begin=Date.now()
 ff=cp.spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-filter_threads','1','-f','rawvideo','-pix_fmt','rgba','-s','1920x1080','-framerate','60','-i','pipe:0','-vf','vflip,scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','faster','-crf','15','-threads','3','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-an','temp.mp4'],{stdio:['pipe','ignore','inherit']})
 let done=new Promise(r=>ff.on('close',r));ff.stdin.on('error',e=>{console.error(e);errors++})
 for(let i=start;i<start+K;i++){
 await pressure()
 await page.evaluate(i=>window.make(i,'encode'),i)
 if(errors)throw Error('Render')
 }
 ff.stdin.end()
 if(await done!==0||count-n!==K)throw Error('encode')
 let frames=cp.execFileSync('ffprobe',['-v','error','-select_streams','v','-show_entries','stream=nb_frames','-of','csv=p=0','temp.mp4'],{encoding:'utf8'})
 if(Number(frames)!==K)throw Error(frames)
 fs.renameSync('temp.mp4',file);console.log('DONE',file,'seconds',(Date.now()-begin)/1000)
 }
 }
}
render().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(ff&&!ff.stdin.writableEnded)ff.stdin.end();if(browser)await browser.close();srv.close()})

