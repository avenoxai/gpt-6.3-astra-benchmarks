import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {Quaternion,Vector3} from 'three'
export function checkVideo(name,ranges,shots){
 const media=name+'.mp4'
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v','-show_entries','stream=duration,width,height,nb_frames,avg_frame_rate','-of','json',media])).streams[0]
 const rate=probe.avg_frame_rate.split('/').reduce((a,v)=>a/Number(v))
 const data=execFileSync('ffmpeg',['-v','error','-i',media,'-vf','scale=384:-2:flags=area,format=gray','-f','rawvideo','-'],{maxBuffer:512*1024*1024})
 const frames=+probe.nb_frames, size=data.length/frames
 if(!Number.isInteger(size))throw Error('Mismatched frame count')
 const samples=[]
 for(let i=0;i<frames;i++){
  const lo=i*size
  let delta=0,min=255,max=0,luma=0,high=0,blacks=0
  for(let j=lo;j<lo+size;j++){
   let v=data[j]
   if(v<min)min=v
   if(v>max)max=v
   if(v>249)high++
   if(v<4)blacks++
   luma+=v
   if(i)delta+=Math.abs(v-data[j-size])
  }
  let turn=0,speed=0,lens=0
  if(i&&shots?.[i]){
   const before=shots[i-1],after=shots[i]
   const q=new Quaternion().fromArray(before,3)
   turn=q.angleTo(new Quaternion().fromArray(after,3))*57.29578*rate
   speed=new Vector3().fromArray(before).distanceTo(new Vector3().fromArray(after))*rate
   lens=Math.abs(before[7]-after[7])*rate
  }
  const rnd=x=>Math.round(x*1e4)/1e4
  samples.push({i,t:rnd(i/rate),delta:rnd(delta/size),min,max,avg:rnd(luma/size),white:rnd(high/size),black:rnd(blacks/size),turn:rnd(turn),speed:rnd(speed),lens:rnd(lens)})
 }
 fs.writeFileSync(name+'-scan.json',JSON.stringify(samples,null,1))
 const zeros=samples.filter(o=>o.avg<5),stalls=samples.filter(o=>o.i&&o.delta<.1)
 console.log(media,probe.width,probe.height,frames,'images, dark',zeros.length,'stills',stalls.length)
 const rows=(ranges??[0,frames/rate]).slice(1).map((v,k)=>{
   const r=samples.filter(s=>s.t>=(ranges?.[k]||0)&&s.t<v)
   const peak=key=>{const a=r.reduce((a,b)=>b[key]>a[key]?b:a);return a[key].toFixed(2)+' @ '+a.t}
   return {sec:[ranges?.[k]??0,v].join('..'),mean:(r.reduce((sum,a)=>sum+a.delta,0)/r.length).toFixed(2),peak:peak('delta'),clip:peak('white'),yaw:peak('turn'),dolly:peak('speed')}
 })
 console.table(rows)
 return {probe,rows,samples}
}
if(process.argv[1].endsWith('/film-eval.mjs')){
 const [, ,name,bounds]=process.argv
 const shots=fs.existsSync(name+'.json')?JSON.parse(fs.readFileSync(name+'.json')).shots:null
 checkVideo(name,bounds?.split(',').map(Number),shots)
}
