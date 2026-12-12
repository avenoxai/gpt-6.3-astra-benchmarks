// Procedural stereo engine used for the interactive game and for offline PCM.
export class Acoustics {
 constructor(rate){
  this.rate=rate;this.rnd=14893;this.p=0;this.ms=0;this.mot=0;this.vent=0;this.amp=0;this.aux=0;this.bump=0
  this.voices=[];this.phase=0;this.hyd=0;this.speed=0;this.tyre=0;this.time=0;this.beep=1;this.rumble=0;this.air=0;this.air2=0;this.pump=0;this.pumpTone=0;this.squeal=0;this.w=0;this.hiss=0;this.view=1;this.pan=.15
  this.rooms=[.0391,.0517,.0719,.0971,.1177,.1491,.1731,.2117].map(t=>({d:new Float32Array(Math.floor(rate*t)),i:0,v:0,g:Math.exp(-4.8*t)}))
 }
 random(){this.rnd=(Math.imul(this.rnd,1664525)+1013904223)>>>0;return this.rnd/2147483648-1}
 strike(f,a,dec,len=0,noise=.35){
  this.voices.push({f,a,dec,b:-len,noise})
 }
 hit(mul,shelf){
  this.strike(73,mul*.43,.121,0,.15);this.strike(142,mul*.25,.075,.007)
  this.strike(339,mul*.152,.052,.013,.65)
  this.strike(shelf?586:418,mul*.12,.21,.021)
  for(let j=0;j<9;j++)this.strike(700+this.random()*550,mul*.06,.032,.046+j*.019,.62)
  this.strike(1238,mul*.049,.25,.035,.12)
  this.strike(110,mul*.139,.088,.13)
 }
 render(L,R,s){
  const tau=Math.PI*2,dt=1/this.rate,phase=dt*tau
  const v=Math.abs(s.v),h=Math.min(1,Math.abs(s.hyd)*2.05+Math.abs(s.tiltSpeed)*11)
  let power=h>.001?Math.sqrt(h):0
  const last=this.last
  if(last){
   if(last.held!==s.held)this.hit(s.held?.78:1,!s.held)
   if(s.impact>.255&&s.impact>last.impact+.14)this.hit(Math.min(s.impact*.54,.85),true)
   if(v>.24&&((s.z-.7)*(last.z-.7)<0||Math.floor((s.z-.7)/4.5)!==Math.floor((last.z-.7)/4.5)||Math.floor((s.z+.83)/4.5)!==Math.floor((last.z+.83)/4.5)))this.hit(Math.min(.24,v*.113))
   if(Math.floor(s.h*19)!==Math.floor(last.h*19)&&power>.05)this.strike(715+this.random()*350,.024,.058,.002)
   if(h>.05&&last.hyd===0)this.strike(206,.095,.065)
   if(h===0&&Math.abs(last.hyd)>.025)this.strike(162,.12,.12)
   if(v>.2&&this.random()>.95)this.strike(900+this.random()*642,.021,.028,.001,.67)
   if(s.v<-.033&&last.v>=-.033)this.beep=0
  }
  this.last={...s}
  const drive=Math.min(v*.61,1.42)
  for(let k=0;k<L.length;k++){
    const n=this.random(),n2=this.random(),t=this.time
    this.time+=dt
    this.speed+=(v-this.speed)*dt*28;this.hyd+=(power-this.hyd)*dt*25
    this.air+=.078*(n-this.air);this.air2+=.055*(n2-this.air2);this.tyre+=.018*(n-this.tyre)
    this.hiss+=.34*(n2-this.hiss);this.rumble+=.007*(n2-this.rumble)
    this.pump+=(Math.min(1,Math.abs(s.hyd)*2+Math.abs(s.tiltSpeed)*8)-this.pump)*dt*8
    this.amp+=(drive-this.amp)*dt*19
    this.squeal+=(Math.min(1,v*Math.abs(s.steer)*2)-this.squeal)*dt*12
    let wind=this.air*.041+this.rumble*.198,fan=Math.sin(tau*49.92*t)*.011+Math.sin(100*tau*t)*.007+Math.sin(148.75*tau*t)*.002
    this.mot+=phase*(46+this.speed*36.2+this.air*1.1+.61*Math.sin(t*4))
    this.pumpTone+=phase*(88+this.pump*61+this.air*3.4+1.72*Math.sin(t*7.7))
    this.ms+=phase*(147+this.speed*176+this.tyre*13)
    let motor=(Math.sin(this.mot)+Math.sin(2*this.mot)*.43+Math.sin(this.mot*3+.52)*.179+Math.sin(this.mot*5)*.12)*(.014+.102*this.amp)
    motor+=this.amp*(Math.sin(this.ms)*.023+Math.sin(2*this.ms)*.011+Math.sin(4*this.ms)*.004)
    motor+=(this.tyre*.38+this.rumble*.93+this.air*.093+this.hiss*.017)*this.amp*(1+.2*Math.sin(this.mot*.66))
    motor+=this.squeal*(.017*Math.sin(4390*t+5*Math.sin(46*t))+.028*this.hiss)
    let tone=this.pumpTone
    let hydraulic=this.hyd*(.119*Math.sin(tone)+.052*Math.sin(tone*2.002)+.042*Math.sin(tone*3.997)+.019*Math.sin(tone*6.99)+.085*this.air+.094*this.hiss+.031*n)
    if(s.hyd<0)hydraulic*=.51
    let effect=0
    for(let j=this.voices.length-1;j>=0;j--){
     let o=this.voices[j],b=o.b+=dt
     if(b<0)continue
     if(b>o.dec*6){this.voices.splice(j,1);continue}
     effect+=o.a*Math.exp(-b/o.dec)*Math.min(b*930,1)*(Math.sin(tau*o.f*b+.56*Math.sin(b*151))+o.noise*n)
    }
    if(s.v<-.02){
     this.beep=(this.beep+dt)%.89
     let u=this.beep
     effect+=Math.max(0,Math.min(1,u*100,(.316-u)*62))*(.071*Math.sin(2*Math.PI*1007*t)+.009*Math.sin(2*Math.PI*2014*t))
    }
    const body=motor+hydraulic+effect
    let echoL=0,echoR=0
    for(let j=0;j<8;j++){
      const room=this.rooms[j],d=room.d[room.i]
      room.v+=(d-room.v)*.48
      room.d[room.i]=body+room.v*room.g
      if(++room.i===room.d.length)room.i=0
      if(j&1)echoL+=room.v
      else echoR+=room.v
    }
    this.view+=((s.view||1)-this.view)*dt*14
    this.pan+=((s.pan||0)-this.pan)*dt*14
    L[k]=Math.tanh(fan+wind+body*this.view*(1-this.pan)+.116*echoL+.049*echoR)*.83
    R[k]=Math.tanh(fan+this.air2*.047+this.tyre*.16+body*this.view*(1+this.pan)+.116*echoR+.049*echoL)*.83
  }
 }
}
export function liveSound(){
 const ac=new AudioContext(),master=ac.createGain()
 master.gain.value=.76;master.connect(ac.destination)
 let node,muted=false
 const code='const Synth='+Acoustics.toString()+';class Driver extends AudioWorkletProcessor{constructor(){super();this.synth=new Synth(sampleRate);this.port.onmessage=e=>this.s=e.data}process(ins,outs){if(this.s)this.synth.render(outs[0][0],outs[0][1],this.s);return true}}registerProcessor("motor",Driver)'
 const url=URL.createObjectURL(new Blob([code],{type:'application/javascript'}))
 ac.audioWorklet.addModule(url).then(()=>{
  URL.revokeObjectURL(url)
  node=new AudioWorkletNode(ac,'motor',{outputChannelCount:[2]});node.connect(master)
 }).catch(console.error)
 return {resume(){ac.resume()},mute(b){muted=b;master.gain.setTargetAtTime(b?0:.76,ac.currentTime,.03)},sync(s){
   if(!node||muted)return
   let {v,steer,h,hyd,tiltSpeed,z,impact,held,view,pan}=s
   node.port.postMessage({v,steer,h,hyd,tiltSpeed,z,impact,held:!!held,view,pan})
 }}
}
