// Keep the delivery private until the entire video decodes and passes timing checks.
import fs from 'node:fs';
import {spawnSync,execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {root} from './server.mjs';
process.chdir(root);
const destination='~/Desktop/ThreeJS-Renders';
fs.mkdirSync(destination,{recursive:true});
const manifest=JSON.parse(fs.readFileSync('frames/manifest.json','utf8'));
const table=fs.readFileSync('frames/timeline.csv','utf8').trim().split('\n').slice(1);
if(manifest.frames!==1200||table.length!==1200||manifest.step!=='1/60')throw Error('Incomplete timeline');
let bytes=0;
for(let i=0;i<1200;i++){
  const [index,t,n,a]=table[i].split(',').map(Number);
  const size=fs.statSync('frames/'+String(i).padStart(4,'0')+'.png').size;
  if(index!==i||Math.abs(t-i/60)>1e-8||size!==n||(i>=270&&Math.abs(a-(i-270)/60)>1e-8))throw Error('Frame mismatch '+i);
  bytes+=size
}
if(bytes!==manifest.bytes)throw Error('Wrong total size');
console.log('Verified 1200 input frames,',bytes,'bytes');
let temp='checks/master-'+Date.now()+'.mp4';
const result=spawnSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','info','-n','-framerate','60','-start_number','0','-i','frames/%04d.png','-i','foley.wav','-map','0:v:0','-map','1:a:0','-t','20','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p','-color_range','tv','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-fps_mode','cfr','-r','60','-c:v','libx264','-preset','slow','-crf','14','-profile:v','high','-level:v','4.2','-g','120','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart',temp],{stdio:'inherit'});
if(result.status!==0)throw Error('FFmpeg did not complete');
function probe(file){
  const data=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_name,codec_type,width,height,profile,pix_fmt,r_frame_rate,avg_frame_rate,duration,nb_frames,nb_read_frames,color_space,sample_rate,channels:format=duration,size,bit_rate','-of','json',file],{encoding:'utf8'}));
  const [v,a]=data.streams;
  if(v.codec_name!=='h264'||v.width!==1920||v.height!==1080||v.avg_frame_rate!=='60/1'||v.r_frame_rate!=='60/1'||v.pix_fmt!=='yuv420p'||Number(v.nb_read_frames)!==1200||+v.duration!==20||+a.duration!==20||+data.format.duration!==20)throw Error(JSON.stringify(data));
  const buf=fs.readFileSync(file),moov=buf.indexOf('moov'),mdat=buf.indexOf('mdat');
  if(moov<0||mdat<moov)throw Error('fast start verification failed');
  return {...data,moov,mdat}
}
const verified=probe(temp);
for(let n=1;;n++){
  const filename='03-the-mechanical-dragon'+(n===1?'':'-v'+String(n).padStart(2,'0'))+'.mp4';
  const file=join(destination,filename);
  try{fs.copyFileSync(temp,file,fs.constants.COPYFILE_EXCL)}catch(e){if(e.code==='EEXIST')continue;throw e}
  if(!fs.readFileSync(file).equals(fs.readFileSync(temp)))throw Error('Delivery mismatch');
  const report={file,...verified};
  console.log(report);fs.writeFileSync('checks/delivery.json',JSON.stringify(report,null,2)+'\n');break
}
