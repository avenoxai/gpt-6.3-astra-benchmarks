// A solo end-blown pipe. Curves specify a changing air column and breath
// pressure in the same 60 Hz units as the cantilevered bridge and engines.
// The score has its own note lengths. No live playing or recording is imported.
export function sing(sound,sheet){
 const c=sound.ctx,rate=c.sampleRate
 const tau=2*Math.PI
 const sine=t=>Math.sin(tau*t)
 let seed=27015
 const white=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1)
 const ramp=x=>Math.min(1,Math.max(0,x))
 const glide=x=>{const u=ramp(x);return u*u*(3-2*u)}
 for(const [first,vol,pan,points] of sheet){
  const duration=points.at(-1)[0]-first
  const n=duration*800
  const buffer=c.createBuffer(1,n,rate),out=buffer.getChannelData(0)
  let phase=0,air=0,breath=0,drift=0,tone=0,current=0,reed=0,lip=0
  for(let i=0;i<n;i++){
   const t=i/rate,f=first+t*60
   while(current+2<points.length&&f>points[current+1][0])current++
   const [a,p,e]=points[current],[b,q,l]=points[current+1]
   const cross=glide((f-a)/(b-a))
   const w=e+(l-e)*cross
   const left=(n-i)/rate,arrive=glide(t/.11)
   const pressure=w*glide(left/.17)*arrive
   const air0=white()
   air=.62*air+.38*air0
   breath=.937*breath+.063*air0
   drift=.9981*drift+.0019*air0
   const trem=glide(t/.41)*(.94+.06*sine(5.38*t))
   const pitch=p+(q-p)*cross-.67*Math.exp(-19*t)+.07*trem*sine(4.8*t+.1*sine(t*.96))+.33*drift
   const hz=293.66*2**(pitch/12)
   phase+=hz/rate*(1+.008*breath)
   const jet=.11*(air-breath)+.046*breath
   const pipe=.46*sine(phase+.011*pressure*sine(phase))+.148*sine(2*phase+.19)+.087*sine(3*phase+.16)*pressure+
     .041*sine(5*phase+.05)*pressure*pressure
   lip=.93*lip+.07*(jet+pipe)
   tone=.58*tone+.42*pipe
   reed=.8*reed+.2*(air-breath)
   const whisper=jet*(.79+.18*sine(phase)+1.36*Math.exp(-17*t))
   out[i]=pressure*(tone*(.91+.073*trem)+.179*lip+whisper+.17*reed)
  }
  const source=c.createBufferSource(),fader=c.createGain(),side=c.createStereoPanner()
  fader.gain.value=vol
  source.buffer=buffer
  side.pan.value=pan
  source.connect(fader).connect(side).connect(sound.room)
  const far=side.context.createGain()
  far.gain.value=.44
  side.connect(far).connect(sound.reflections)
  source.start(first/60)
 }
}
