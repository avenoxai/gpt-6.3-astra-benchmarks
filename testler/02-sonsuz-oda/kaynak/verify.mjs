import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import './serve.mjs';
const src=process.argv[2]||fs.readFileSync('tmp/latest','utf8').trim()+'/master.mp4';
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-show_packets','-show_entries','stream=codec_type,codec_name,profile,width,height,avg_frame_rate,r_frame_rate,pix_fmt,duration,nb_frames,time_base,color_space:format=duration,size,bit_rate:packet=pts,duration','-of','json',src]));
let [m]=probe.streams;
if(probe.streams.length!==1||m.codec_type!=='video'||m.width!==1920||m.height!==1080||m.codec_name!=='h264'||m.pix_fmt!=='yuv420p'||m.avg_frame_rate!=='60/1'||m.r_frame_rate!=='60/1'||m.nb_frames!=='1200'||+m.duration!==20||+probe.format.duration!==20)throw Error('Invalid specification');
const [p,q]=m.time_base.split('/').map(Number);
const timeOK=probe.packets.length===1200&&probe.packets.sort((a,b)=>a.pts-b.pts).every((f,i)=>f.pts*p*60===i*q && f.duration*p*60===q);
if(!timeOK)throw Error('Missing or repeated timestamps');
const file=fs.readFileSync(src),atoms=[];
for(let i=0;i+8<=file.length;){
 let len=file.readUInt32BE(i),name=file.toString('ascii',i+4,i+8);
 if(len===1)len=Number(file.readBigUInt64BE(i+8));
 if(!len)break;
 atoms.push(name);i+=len;
}
if(!atoms.includes('moov')||atoms.indexOf('moov')>=atoms.indexOf('mdat'))throw Error('moov does not precede mdat');
const W=192,H=108;
const run=(opts,extra)=>execFileSync('ffmpeg',['-v','error','-xerror','-nostdin','-i',src,...opts],extra);
const raw=run(['-vf','scale='+W+':'+H+':flags=area,format=gray','-f','rawvideo','-'],{maxBuffer:36e6});
if(raw.length!==1200*W*H)throw Error('Incorrect decoded count');
let diffs=[],means=[];
for(let i=0;i<1200;i++){
 let diff=0,luma=0;
 for(let j=i*W*H;j<(i+1)*W*H;j++){
  luma+=raw[j];if(i)diff+=Math.abs(raw[j]-raw[j-W*H]);
 }
 means.push(luma/(W*H));if(i)diffs.push({to:i,mad:diff/(W*H)});
}
const sorted=diffs.toSorted((a,b)=>a.mad-b.mad);
const report={path:src,video:m,container:probe.format,atoms,contiguousFrameTimes:timeOK,decodedFrames:means.length,meanLumaRange:[Math.min(...means),Math.max(...means)],lowMotion:sorted.slice(0,3),highMotion:sorted.slice(-4),duplicates:sorted.filter(f=>!f.mad).length};
console.log(JSON.stringify(report,null,2));
fs.writeFileSync('review/report.json',JSON.stringify(report,null,2));
if(report.duplicates||Math.min(...means)<5)throw Error('Blank or duplicate frame');
const frames=[0,159,278,389,531,599,722,824,893,981,1084,1199];
const select=frames.map(i=>'eq(n\\,'+i+')').join('+');
run(['-vf','select='+select,'-fps_mode','passthrough','-start_number','0','-y','review/inspect-%02d.png']);
run(['-vf','select='+select+',scale=512:288:flags=lanczos,tile=3x4','-frames:v','1','-y','review/overview.png']);
fs.writeFileSync('review/selected.json',JSON.stringify(frames));
