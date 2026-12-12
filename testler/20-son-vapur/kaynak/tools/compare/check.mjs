import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'

const output='qa/caption'
const manifest=JSON.parse(fs.readFileSync(output+'/mattes.json','utf8'))
const graph=fs.readFileSync('tools/compare/stack.ffgraph','utf8')
const sha256=data=>createHash('sha256').update(data).digest('hex')
function ffmpeg(args,input){
 return execFileSync('ffmpeg',['-loglevel','error','-filter_threads','1','-filter_complex_threads','1',...args],
  {input,maxBuffer:16*1024*1024})
}

// Extract exact pixels from the composed luma and both chroma planes.
// No color transform, scaling, container or video encoder enters this check.
function original(frame,right) {
 const result=Buffer.alloc(1920*1080*3/2)
 let read=0,write=0
 for(const scale of [1,2,2]){
  const w=1920/scale,h=1080/scale
  let offset=read+(180/scale)*w*2+(right?w:0)
  for(let y=0;y<h;y++,offset+=w*2,write+=w)frame.copy(result,write,offset,offset+w)
  read+=w*2*1440/scale
 }
 assert.equal(write,result.length)
 assert.equal(read,frame.length)
 return result
}

const log=[]
for(const [id,n] of Object.entries({iskele:120,kosk:60,kemer:150,kavusma:183})){
 const clips=['ilk','son'].map(name=>'qa/r3/lock-a/'+id+'-'+name+'.mp4')
 const input=file=>['-threads','1','-ss',String(n/60),'-i',file]
 const raw=['-frames:v','1','-pix_fmt','yuv420p','-f','rawvideo','pipe:1']
 // Only the old 768x432 lock-a proxies need proportional enlargement for QA.
 // stack.ffgraph itself accepts native 1920x1080 per side without image filters.
 const scale='scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p'
 const reference=clips.map(clip=>ffmpeg([...input(clip),'-vf',scale,...raw]))
 const hashes=reference.map(sha256)
 const records=[]
 for(const meta of manifest.filter(m=>m.id===id)){
  assert.equal(sha256(fs.readFileSync(meta.file)),meta.sha256)
  const checkGraph='[0:v]'+scale+'[left];[1:v]'+scale+'[right];'+graph.replace('[0:v][1:v]','[left][right]')
  const result=ffmpeg([...clips.flatMap(input),'-framerate','60','-i',meta.file,
   '-filter_complex',checkGraph,'-map','[comparison]',...raw])
  assert.equal(result.length,3840*1440*3/2)
  const observed=[0,1].map(i=>sha256(original(result,i)))
  assert.deepEqual(observed,hashes)
  const image=meta.file.replace(/\.png$/,'.jpg')
  ffmpeg(['-y','-f','rawvideo','-pix_fmt','yuv420p','-s','3840x1440','-i','pipe:0',
   '-vf','scale=1536:576:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601:out_range=pc,format=yuvj444p',
   '-frames:v','1','-q:v','2','-update','1',image],result)
  records.push({style:meta.style,image,observed})
  console.log(image,'YUV left and right identical')
 }
 assert.equal(records.length,2)
 log.push({id,clips,frame:n,seconds:n/60,hashes,records})
}
fs.writeFileSync(output+'/pixels.json',JSON.stringify(log,null,2)+'\n')
// Test a complete two-second cue to a metadata sink. The image input is a
// single still. Repeating the already-cropped strips avoids decoding each PNG
// sixty times a second. There is no video output in this test.
const chamber=log.find(record=>record.id==='kosk')
const clockGraph=graph.replace('[0:v][1:v]',
 '[0:v]scale=1920:1080,setsar=1[left];[1:v]scale=1920:1080,setsar=1[right];[left][right]')+
 ';[comparison]split=2[abc][def];[abc]crop=3840:180:0:0[above];[def]crop=3840:180:0:1260[below];[above][below]vstack=inputs=2[bands]'
const report=ffmpeg([...chamber.clips.flatMap(clip=>['-threads','1','-i',clip]),
 '-framerate','60','-i',output+'/balik/kosk.png','-filter_complex',clockGraph,
 '-map','[bands]','-frames:v','125','-f','framehash','-hash','sha256','pipe:1']).toString('utf8')
const lines=report.trim().split('\n').filter(row=>!row.startsWith('#')).map(row=>row.split(',').map(str=>str.trim()))
assert.equal(lines.length,120)
assert.equal(new Set(lines.map(fields=>fields.at(-1))).size,1)
assert(lines.every((fields,i)=>Number(fields[2])===i))
const clock={cue:'kosk',fps:60,frames:lines.length,first:0,last:119,stripHash:lines[0].at(-1)}
console.log(clock)
fs.writeFileSync(output+'/clock.json',JSON.stringify(clock,null,2)+'\n')
execFileSync('magick',['montage',...log.flatMap(r=>r.records.map(s=>s.image)),
 '-background','#08111a','-tile','2x4','-geometry','868x+7+7','-quality','94',output+'/overview.jpg'])
