// Inspect the encoded file, including frame timing and dark / frozen frames.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const file=process.argv[2]||'review/master.mp4';
const timestamps=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','frame=best_effort_timestamp_time','-of','json',file])).frames;
assert.equal(timestamps.length,1200);
const err=Math.max(...timestamps.map((v,i)=>Math.abs(+v.best_effort_timestamp_time-i/60)));
assert.ok(err<.000001,'Nonuniform frame time');
const luma=execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-vf','scale=128:72:flags=area,format=gray','-f','rawvideo','pipe:1'],{maxBuffer:128*72*1201});
const pix=128*72;
assert.equal(luma.length,pix*1200);
const stats=[];
for(let i=0;i<1200;i++){
  let sum=0,delta=0;
  for(let j=i*pix;j<(i+1)*pix;j++){
    sum+=luma[j];
    if(i>0)delta+=Math.abs(luma[j]-luma[j-pix]);
  }
  stats.push({i,mean:sum/pix,difference:delta/pix});
}
const mean=stats.map(x=>x.mean);
const report={file,frames:stats.length,maxTimestampErrorSeconds:err,minLuma:Math.min(...mean),maxLuma:Math.max(...mean),
  identical:stats.filter(v=>v.i&&v.difference===0).map(v=>v.i),largestChanges:stats.slice().sort((a,b)=>b.difference-a.difference).slice(0,12)};
console.log(report);
writeFileSync('review/continuity.json',JSON.stringify({report,stats},null,2));
assert.ok(report.minLuma>5&&report.maxLuma<240);
assert.equal(report.identical.length,0);
const ids=[0,210,435,480,512,535,580,666,730,774,839,926,957,962,971,995,1080,1199];
const sel=ids.map(i=>'eq(n\\,'+i+')').join('+');
execFileSync('ffmpeg',['-v','error','-y','-i',file,'-vf','select='+sel+',scale=512:288:flags=lanczos,tile=3x6','-frames:v','1','review/sequence.png']);
execFileSync('ffmpeg',['-v','error','-y','-i',file,'-vf','select=eq(n\\,0)+eq(n\\,558)+eq(n\\,764)+eq(n\\,962)+eq(n\\,1199)','-fps_mode','vfr','review/check-%d.png']);
