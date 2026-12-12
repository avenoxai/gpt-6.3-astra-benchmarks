// A recording stores the keyboard for every physics tick and the sparse mouse track.
// Audio, cloth and particles can be rebuilt by seeking to the corresponding tick.
export type Recording={version:3,keys:number[],view:[number,number,number][]}
export const newTrip=():Recording=>({version:3,keys:[],view:[]})
export function keepTrip(record:Recording){
 try{localStorage.setItem('son-vapur-replay-v3',JSON.stringify(record))}
 catch{/* Private browsing may block persistent storage. In-memory replay is still available. */}
}
export function lastTrip():Recording|null{
 try{
  const copy=JSON.parse(localStorage.getItem('son-vapur-replay-v3')||'null')
  return copy?.version===3&&Array.isArray(copy.keys)&&copy.keys.length>0&&Array.isArray(copy.view)?copy:null
 }catch{return null}
}
export const mapping:Record<string,number>={
 ArrowUp:1,KeyW:1,ArrowDown:2,KeyS:2,KeyA:4,ArrowLeft:4,KeyD:8,ArrowRight:8,Space:16,KeyR:32,KeyC:64
}
export class Keyboard{
 private held=new Set<string>()
 private latch=0
 private pulses=[0,0,0]
 down(code:string){
  const bit=mapping[code]
  if(!bit)return false
  if(bit>=16){
   // A tap is an event. Two keydown/up pairs can fall in adjacent physics
   // ticks. Preserve both and write a release between them on the tape.
   const i=bit===16?0:bit===32?1:2
   this.pulses[i]=Math.min(4,this.pulses[i]+1)
   return true
  }
  this.held.add(code)
  this.latch|=mapping[code]
  return true
 }
 up(code:string){this.held.delete(code)}
 clear(all=true){
  this.held.clear();this.latch=0
  if(all)this.pulses.fill(0)
 }
 take(previous=0){
  let mask=this.latch;this.latch=0
  for(const name of this.held)mask|=mapping[name]
  for(let i=0;i<3;i++){
   const bit=16<<i
   if(this.pulses[i]&&!(previous&bit)){
    this.pulses[i]--;mask|=bit
   }
  }
  return mask
 }
}
