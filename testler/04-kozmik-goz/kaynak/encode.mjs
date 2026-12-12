// Encode lossless, bottom-up WebGL RGBA captures. The movie stays in the project
// until it has been decoded, inspected and explicitly delivered.
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream/promises';
import { once } from 'node:events';
import { constants, copyFile, mkdir, open, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const out='review/master.mp4';
const N=1200, W=1920,H=1080;
const folder='~/Desktop/ThreeJS-Renders';
const base='04-the-universe-is-watching-you';
const option=process.argv[2]||'encode';
const frames=JSON.parse(await readFile('frames/timeline.json','utf8'));
assert.equal(frames.length,N);
async function* rgba(){
  for(let i=0;i<N;i++){
    assert.equal(frames[i].i,i);
    assert.equal(frames[i].t,i/60);
    const data=await readFile('frames/'+String(i).padStart(4,'0')+'.rgba');
    assert.equal(data.length,W*H*4);
    yield data;
  }
}
async function verify(file){
  const json=JSON.parse(execFileSync('ffprobe',['-v','error','-threads','8','-count_frames','-show_entries',
    'stream=codec_name,codec_type,profile,width,height,pix_fmt,color_range,color_space,color_transfer,color_primaries,r_frame_rate,avg_frame_rate,nb_frames,nb_read_frames,duration,bit_rate:format=duration,format_name,size',
    '-of','json',file],{encoding:'utf8'}));
  assert.equal(json.streams.length,1);
  const v=json.streams[0];
  assert.equal(v.codec_name,'h264');assert.equal(v.pix_fmt,'yuv420p');
  assert.equal(v.width,W);assert.equal(v.height,H);
  assert.equal(+v.nb_read_frames,N);assert.equal(+v.nb_frames,N);
  assert.equal(v.avg_frame_rate,'60/1');assert.equal(v.r_frame_rate,'60/1');
  assert.equal(+v.duration,20);assert.equal(+json.format.duration,20);
  // Read MP4 box headers instead of searching compressed payloads for strings.
  const handle=await open(file,'r'),buffer=Buffer.alloc(16);
  const boxes=[];
  try{
    for(let off=0;off<Number(json.format.size);){
      await handle.read(buffer,0,16,off);
      let len=buffer.readUInt32BE();
      if(len===1)len=Number(buffer.readBigUInt64BE(8));
      boxes.push({type:buffer.toString('ascii',4,8),offset:off});
      if(len<8)break;
      off+=len;
    }
  }finally{await handle.close()}
  const at=k=>boxes.find(b=>b.type===k)?.offset;
  assert.ok(at('moov')<at('mdat'));
  const result={file,...json,boxes};
  console.log(JSON.stringify(result,null,2));
  return result;
}
if(option==='encode'){
  const ff=spawn('ffmpeg',['-y','-hide_banner','-loglevel','warning','-stats','-stats_period','4',
    '-f','rawvideo','-pix_fmt','rgba','-s:v',W+'x'+H,'-framerate','60','-i','pipe:0',
    '-an','-vf','vflip,scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p,setsar=1',
    '-c:v','libx264','-profile:v','high','-preset','slow','-crf','14','-pix_fmt','yuv420p',
    '-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-fps_mode','cfr','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
  const result=once(ff,'exit');
  await pipeline(rgba(),ff.stdin);
  assert.equal((await result)[0],0);
  await writeFile('review/probe.json',JSON.stringify(await verify(out),null,2));
}else if(option==='deliver'){
  await verify(out);
  await mkdir(folder,{recursive:true});
  for(let v=1;;v++){
    const file=join(folder,base+(v===1?'':'-v'+String(v).padStart(2,'0'))+'.mp4');
    try{await copyFile(out,file,constants.COPYFILE_EXCL);}
    catch(e){if(e.code==='EEXIST')continue;throw e;}
    const delivered=await verify(file);
    await writeFile('review/delivered.json',JSON.stringify(delivered,null,2));
    break;
  }
}else if(option==='verify')await verify(process.argv[3]||out);
else throw Error('Choose encode, verify or deliver');
