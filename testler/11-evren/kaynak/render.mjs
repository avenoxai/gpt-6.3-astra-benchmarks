import {browserRun,load,health,file,nap} from './browser.mjs';
import http from 'node:http';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
const portHost='127.0.0.1',w=1920,h=1080,fps=60,count=2400,step=120;
let pipe=null,error=null,received=0,prev=null;
const server=http.createServer(async(req,res)=>{
 try{
 if(req.url==='/movie'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});fs.createReadStream(file).pipe(res);return}
 if(!pipe||req.method!=='POST'||req.url!='/frame/'+received||+req.headers['content-length']!==w*h*4){res.writeHead(404);res.end();return}
 let digest=createHash('sha256');let bytes=0;
 for await (let data of req){if(error)throw error;bytes+=data.length;digest.update(data);if(!pipe.write(data))await once(pipe,'drain')}
 let k=digest.digest('hex');if(bytes!==w*h*4||k===prev)throw Error('bad frame '+received);prev=k;
 fs.appendFileSync('frames.sha',received+' '+k+'\n');received++;res.writeHead(204);res.end();
 }catch(e){error=e;console.error(e);res.writeHead(500);res.end()}
});
await new Promise(r=>server.listen(0,portHost,r));
let host='http://'+portHost+':'+server.address().port;
const hash=createHash('sha256').update(fs.readFileSync(file)).digest('hex');if(!fs.existsSync('chunks'))fs.mkdirSync('chunks');
if(fs.existsSync('chunks/hash')&&fs.readFileSync('chunks/hash','utf8')!==hash)throw Error('source changed');fs.writeFileSync('chunks/hash',hash);
let list=[];
try{
 await browserRun(async pg=>{
  await load(pg,host+'/movie#film');
  let glError;pg.on('console',m=>{if(m.type()==='error')glError=m.text().slice(0,800)});
  await pg.evaluate(()=>{let c=document.querySelector('canvas'),gl=c.getContext('webgl2');let bytes=new Uint8Array(1920*1080*4);window.capture=async i=>{window.shot(i/60);gl.readPixels(0,0,1920,1080,gl.RGBA,gl.UNSIGNED_BYTE,bytes);if(gl.isContextLost()||gl.getError())throw Error('WebGL read error');let res=await fetch('/frame/'+i,{method:'POST',body:bytes});if(!res.ok)throw Error('pipe failed')}})
  for(let n=0;n<count;n+=step){
   let out='chunks/'+String(n).padStart(4,'0')+'.mp4';
   list.push("file '"+out+"'");
   if(fs.existsSync(out)){console.log('resume',out);continue}
   await health();
   const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','1','-filter_threads','1','-f','rawvideo','-pixel_format','rgba','-video_size','1920x1080','-framerate','60','-i','pipe:0','-an','-vf','vflip,scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-x264-params','threads=3:lookahead-threads=1:keyint=120:min-keyint=120:scenecut=0','-video_track_timescale','60000',out+'.partial.mp4'],{stdio:['pipe','ignore','inherit']});
   let exit=once(child,'close');pipe=child.stdin;pipe.on('error',e=>{error=e});received=n;let start=Date.now();
   try{
    for(let i=n;i<n+step;i++){
     await health();if(error||glError)throw error||Error(glError);
     await pg.evaluate(i=>window.capture(i),i);
     if(error||glError)throw error||Error(glError);
     if((i+1)%30===0)console.log(new Date().toISOString().slice(11,19),i+1,'/',count,Math.round(1000*(i+1-n)/(Date.now()-start))+' fps');
    }
   }finally{pipe.end();pipe=null;let [code]=await exit;if(code!==0)throw Error('ffmpeg exit '+code)}
   if(received!==n+step)throw Error('frame count');fs.renameSync(out+'.partial.mp4',out);
  }
 },w,h);
 fs.writeFileSync('chunks.txt',list.join('\n')+'\n')
}finally{server.close()}
