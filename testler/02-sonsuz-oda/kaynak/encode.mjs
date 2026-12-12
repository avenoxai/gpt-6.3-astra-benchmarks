import fs from 'node:fs';
import {execFileSync,spawn} from 'node:child_process';
import path from 'node:path';
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
import {home} from './serve.mjs';
const take=process.argv[2]||fs.readFileSync('tmp/latest','utf8').trim();
const src=take+'/frames.rgba',target=take+'/master.mp4';
const frameBytes=1920*1080*4;
const file=fs.openSync(src,'r');
if(fs.existsSync(target))throw Error('A master already exists for this take');
const encoder=spawn('ffmpeg',[
 '-hide_banner','-nostdin','-loglevel','warning','-stats','-n',
 '-f','rawvideo','-video_size','1920x1080','-pixel_format','rgba','-framerate','60','-i','pipe:0',
 '-frames:v','1200','-vf','vflip,scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p',
 '-c:v','libx264','-profile:v','high','-level:v','4.2','-crf','15','-preset','slow','-threads','12',
 '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv',
 '-movflags','+faststart','-an',target],{stdio:['pipe','inherit','inherit']});
const finished=once(encoder,'close');
// Read complete RGBA frames only. This may follow the writer while the last frames render.
const read=Buffer.alloc(frameBytes);
for(let i=0;i<1200;i++){
 const deadline=Date.now()+150000;
 while(fs.fstatSync(file).size<(i+1)*frameBytes){
   if(Date.now()>deadline)throw Error('No progress at '+i);await wait(125);
 }
 if(fs.readSync(file,read,0,frameBytes,i*frameBytes)!==frameBytes)throw Error('Short read');
 if(!encoder.stdin.write(read))await once(encoder.stdin,'drain');
}
fs.closeSync(file);encoder.stdin.end();
if((await finished)[0]!==0)throw Error('Encoder failed');
const capture=JSON.parse(fs.readFileSync(take+'/capture.json'));
if(capture.frameCount!==1200||fs.statSync(src).size!==1200*frameBytes)throw Error('Incomplete capture');
let probe=execFileSync('ffprobe',['-v','error','-select_streams','v:0','-count_frames','-show_entries','stream=codec_name,profile,width,height,pix_fmt,color_space,avg_frame_rate,r_frame_rate,duration,nb_frames,nb_read_frames:format=duration,size,bit_rate','-of','json',target],{encoding:'utf8'});
fs.writeFileSync(take+'/probe.json',probe);console.log(probe);
const m=JSON.parse(probe).streams[0],head=Buffer.alloc(4096),fd=fs.openSync(target,'r');fs.readSync(fd,head);fs.closeSync(fd);
if(m.codec_name!=='h264'||m.width!==1920||m.height!==1080||m.pix_fmt!=='yuv420p'||m.avg_frame_rate!=='60/1'||m.nb_read_frames!=='1200'||+m.duration!==20||head.indexOf('moov')<0)throw Error('MP4 verification failed');
console.log('Verified fast start and decoded footage',path.resolve(home,target));
