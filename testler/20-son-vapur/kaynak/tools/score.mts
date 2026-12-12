import {mix} from './mix.mts'
import {plan} from './edit.mts'
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'

type Note=[number,string,number,number,number]
// Notes below are in ticks and semitones from D. This lets a cut, a key
// press, an audio event and a note share one time base at every resolution.
async function score(id:string,dest:string){
 const revision=!['A','B'].includes(id)
 const A=id!=='B',notes:Note[]=[]
 const {mix:frames,cuts,records}=plan(id)
 const at=(s:string)=>cuts.find(c=>c.name===s)!.f
 const cue=(i:number,key:string)=>frames[i].cue=key
 const note=(i:number,key:string,p:number,v:number,pan=0)=>notes.push([i/60,key,p,v,pan])
 const wire=(i:number,p:number,v=.162,pan=-.3)=>note(i,'wire',p,v,pan)
 const drum=(i:number,p:number,v=.18,pan=.05)=>note(i,'skin',p,v,pan)
 const bow=(i:number,p:number,v=.17,pan=.1)=>note(i,'bow',p,v,pan)
 // Overlap just the engines. Retain the opening's separate isolated mix.
 for(let i=0;i<720;i++)cue(i,'')
 const horn=frames.findIndex((f,i)=>i>=720&&f.cue==='horn')
 const bridge=at('iki yol')
 const mother=at('iki ışık')
 const touch=frames.findIndex(f=>f.cue==='soft')
 const calf=frames.findIndex(f=>f.cue==='child')
 // A J-cut. Source for the horn is the very same take 14 ticks before the fork shot.
 cue(bridge-14,'horn')
 if(A)for(let i=at('buhar');i<bridge-14;i++)if(frames[i].cue==='horn')cue(i,'')
 cue(mother,'mother')
 if(A){
  bow(717,-5,.173,-.04)
  for(const [i,p,v] of [[731,13,.15],[752,12,.158],[795,7,.136],[817,5,.123],[840,4,.163],[862,5,.15],[885,7,.173],[929,0,.137],[951,7,.106]]){
   wire(i,p,v,i%2?.32:-.38)
  }
  for(let i=0;i<4;i++){drum(728+66*i,-2,.197);drum(770+66*i,5,.102,-.32)}
  bow(846,0,.133,.32)
  note(horn+31,'valve',-3,.104,.39)
  wire(horn+150,0,.144)
  wire(horn+190,7,.138,.45)
  wire(horn+212,12,.129)
  wire(horn+234,13,.119,.34)
  bow(horn+139,-5,.121,-.22)
  for(let i=0;i<7;i++)drum(horn+150+i*21,i%3?5:0,i%3?.071:.14)
 }else{
  bow(721,0,.178,-.28);bow(728,7,.107,.24)
  wire(774,12,.158);wire(819,13,.163,.47);wire(865,12,.187)
  wire(907,7,.11,.32)
  for(const t of [782,865,933,horn+160,horn+240])drum(t,-3,.172)
  bow(horn+84,-5,.185,-.04)
  wire(horn+156,7,.181);wire(horn+203,5,.132,.37)
  wire(horn+234,4,.154);wire(horn+258,1,.137,.32);wire(horn+277,0,.148)
 }
 // Rhythm moves into the mechanics. Clappers, flywheel, hull, pressure release.
 for(const [name,p,side] of [['tulum',12,-.46],['hız',7,.33],['baş',5,-.29],['buhar',4,.46],['iki yol',0,.05]] as const){
  const i=at(name)
  drum(i,name==='iki yol'?-5:-1,.24,.14)
  wire(i,p,name==='iki yol'?.155:.204,side);wire(i+2,p+7,.092,-side)
  if(name!=='iki yol'){drum(i+16,6,.101,-side);drum(i+32,2,.11,side)}
 }
 note(at('tulum'),'valve',7,.105,-.61)
 if(revision){
  note(at('tulum')+37,'valve',1,.081,.31)
  note(at('tulum')+68,'bolt',10,.045,-.32)
  note(at('hız')-2,'wire',19,.061,-.32)
  note(at('hız')+30,'bolt',-7,.073,.28)
  note(at('hız')+58,'bolt',-6,.067,.33)
  note(at('buhar')+46,'valve',-6,.19,-.61)
 }
 note(at('hız')+1,'bolt',-3,.185,.47)
 note(at('baş')+3,'creak',-5,.154,.24)
 note(at('buhar')-1,'valve',-9,.228,-.36)
 note(at('buhar')+18,'breach',1,.113,.6)
 bow(bridge,-5,.163,.26);bow(bridge+4,0,.101,-.21)
 if(A){wire(bridge+130,12,.069,.43);wire(bridge+156,7,.096,-.43)}
 drum(touch,-6,.118)
 note(touch+14,'line',3,.137,-.37)
 // The empty landing is left completely unscored. First the response,
 // then its accompaniment, then the long open chord under the second shape.
 if(A){
  bow(calf+77,7,.137,.18)
  wire(calf+105,12,.137,-.35)
  wire(calf+151,19,.118,.43)
  wire(calf+192,24,.124,-.41)
  bow(mother-40,-5,.19,-.26)
  bow(mother,0,.183,.33)
  drum(mother,-5,.218);drum(mother+72,-5,.16)
  bow(mother+90,7,.124,-.29)
  note(mother+187,'child',-5,.155,-.34)
  note(mother+236,'child',2,.171,-.21)
  wire(mother+239,12,.129,.27)
  wire(mother+267,7,.129,-.34)
  wire(mother+287,4,.102,.41)
  wire(mother+310,0,.12,-.26)
 }else{
  bow(calf+40,12,.129,-.37)
  wire(calf+99,19,.141,.31)
  bow(mother-39,0,.203,.12)
  drum(mother+48,-3,.156)
  wire(mother+139,7,.146,-.33)
  wire(mother+181,12,.151,.28)
  wire(mother+228,19,.123,-.35)
  wire(mother+275,24,.112,.46)
 }
 const reed=id==='D'||['E','F'].includes(id) ? [
   [754,.137,.215,[[754,0,.09],[769,0,.64],[794,0,.86],[801,1,.89],[813,1,.64],[821,0,.68],[856,0,.81],[868,4,.63],[886,4,.91],[900,5,.54],[911,4,.83],[944,4,.67],[952,1,.44],[973,0,0]]],
   [1163,.113,-.36,[[1163,7,.15],[1184,7,.74],[1202,7,.94],[1206,8,.65],[1213,7,.77],[1237,5,.83],[1246,4,.64],[1274,4,.77],[1290,1,.33],[1318,0,0]]],
   [1320,.143,.33,[[1320,0,.15],[1333,0,.84],[1354,0,.84],[1361,4,.7],[1388,4,.67],[1394,5,.84],[1400,7,.91],[1427,7,.71],[1445,7,.48],[1458,8,.67],[1465,7,.84],[1504,5,.74],[1516,4,.83],[1540,5,.44],[1548,7,.89],[1595,7,0]]],
   [2484,.108,.37,[[2484,0,.05],[2514,0,.61],[2548,0,.82],[2560,7,.63],[2580,7,.61],[2595,8,.58],[2611,7,.68],[2625,5,.57],[2638,4,.36],[2658,0,.76],[2701,0,0]]]
 ]:undefined
 if(reed&&['E','F'].includes(id)){
  // Leave the mother alone in her lower octave and make room for both bells.
  reed.pop()
  reed[0][1]=.099
  reed[1][1]=.095
  reed[2][1]=.131
  const first=at('buhar')+38
  note(first,'valve',-1,.159,.3)
  note(first+5,'valve',1,.081,.29)
  // The bell is close and sharp in the cab. In the distant fork shot it
  // must live across the channel. Shift it between the wet and dry sends.
  cue(bridge+99,'')
  note(bridge+99,'bell',0,.138,.19)
  note(bridge+114,'bell',0,.034,-.51)
  note(bridge+126,'bell',.073,.021,.62)
 }
 const list=notes.sort((a,b)=>a[0]-b[0])
 mkdirSync(dest,{recursive:true})
 await mix(dest+'/orchestra',frames,2880,1,{notes:list,reed,coda:revision?Number(process.env.CODA||1):0})
 const intro='qa/perde/'+(A?'b/':'')+'perde-handle.wav'
 // Blend at full sample precision so the original attacks do not move.
 const filter={sampleRate:48000,overlap:[576000,589440],out:[2282880,2304000],envelopes:['equal power','cos squared']}
 function decode(path:string){
  const data=execFileSync('ffmpeg',['-v','error','-i',path,'-ar','48000','-ac','2','-f','f32le','-'],{maxBuffer:32*1024*1024})
  return new Float32Array(data.buffer,data.byteOffset,data.length/4)
 }
 const head=decode(intro),sound=decode(dest+'/orchestra.wav')
 if(head.length!==1200000||sound.length!==4608000)throw Error('Unexpected audio duration')
 for(let i=0;i<589440;i++){
  const phase=Math.PI*.5*Math.max(0,i-576000)/13440
  const a=Math.cos(phase),b=Math.sin(phase)
  for(let j=2*i;j<2*i+2;j++)sound[j]=head[j]*a+sound[j]*b
 }
 for(let i=2282880;i<2304000;i++){
  const gain=Math.cos(Math.PI*.5*(i-2282880)/21119)**2
  sound[2*i]*=gain;sound[2*i+1]*=gain
 }
 if(Math.abs(sound.at(-1)!)>1e-10)throw Error('Unfinished tail')
 execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-','-c:a','pcm_f32le',dest+'/mix.wav'],{input:Buffer.from(sound.buffer,sound.byteOffset,sound.byteLength)})
 writeFileSync(dest+'/score.json',JSON.stringify({intro,filter,records,list,events:frames.flatMap((f,i)=>f.cue?[[i,f.cue]]:[])},null,2))
}
const [id='A',dest='qa/r6/'+id]=process.argv.slice(2)
await score(id,dest)
