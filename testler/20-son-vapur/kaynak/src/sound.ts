// Son Vapur • "İki Işık". All layers synthesized locally, with no samples.
export interface AudioFrame {
  t:number; intro:number; speed:number; rudder:number; wind:number; boost:number
  since?:number; movie?:number; behind?:boolean; beacon?:number; range?:number; voice?:number; channel?:number
  calf?:number; answer?:number; impact?:number; moored?:boolean; thrust?:number
  arch:number; fog:number; pan:number; cue:string; dock:number; finale:number; music:number
}
const clamp = (v:number, lo=0, hi=1) => Math.max(lo, Math.min(hi,v))
const sin = (cycles:number) => Math.sin(cycles*2*Math.PI)

type Mix={guide?:number;beacon?:number;coda?:number}
const locate=(x:number,spread:number)=>.88*Math.tanh(spread*x)
export class Sound {
  private guide:StereoPannerNode
  private beacon:StereoPannerNode
  private echoUntil=-1
  private settings:Mix

  private ctx:BaseAudioContext
  private output:GainNode
  private hall:GainNode
  private room:GainNode
  private reflections:GainNode
  private score:GainNode
  private engine:AudioBufferSourceNode
  private drive:GainNode
  private air:GainNode
  private samples = new Map<string,AudioBuffer>()
  private beat = -1
  private last = -1
  private gameTime = -1
  private gear=0
  private closed=false
  private shift=-1
  private prop:AudioBufferSourceNode
  private shaft:GainNode
  private static bank=new Map<string,AudioBuffer>()
  private rudder = 0
  private creak = -1

  constructor(ctx:BaseAudioContext, settings:Mix={}) {
    this.settings=settings
    this.ctx = ctx
    this.output = ctx.createGain()
    this.output.connect(ctx.destination)
    this.room = ctx.createGain()
    this.room.connect(this.output)
    this.guide=ctx.createStereoPanner()
    this.beacon=ctx.createStereoPanner()
    // Direction is carried by the attack. Keep most of it out of the
    // asymmetric echoes, even with the ship directly between the arches.
    for(const [node,wet] of [[this.guide,.1],[this.beacon,.16]] as const){
      const direct=ctx.createGain(),tail=ctx.createGain()
      direct.gain.value=1-wet
      tail.gain.value=wet
      node.connect(direct).connect(this.output)
      node.connect(tail).connect(this.room)
    }
    this.score = ctx.createGain()
    this.score.gain.value = 0
    this.score.connect(this.output)
    this.hall = ctx.createGain()
    this.reflections=ctx.createGain()
    this.room.connect(this.reflections).connect(this.hall)
    this.hall.gain.value = .12
    // Short reflections from timber and masonry remain when the arch is far.
    // Alternating reflections between the quays swell directly below each span.
    for(const [sec,pan,amp] of [[.083,.71,.41],[.214,-.73,.34],[.321,.43,.19],[.454,-.41,.13]]) {
      const delay=ctx.createDelay(),g=ctx.createGain(),stereo=ctx.createStereoPanner(),decay=ctx.createGain()
      const lp=ctx.createBiquadFilter()
      lp.type='lowpass';lp.frequency.value=sec<.15?5100:2510;lp.Q.value=.3
      delay.delayTime.value=sec
      stereo.pan.value=pan
      decay.gain.value=.33
      g.gain.value=amp
      this.hall.connect(delay).connect(lp).connect(g).connect(stereo).connect(this.output)
      lp.connect(decay).connect(delay)
    }
    // A small diffuse return built from deterministic decaying stereo noise.
    const wash=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*1.37),ctx.sampleRate)
    let seed=22267
    for(let side=0;side<2;side++){
      let trace=0
      const y=ir.getChannelData(side)
      for(let j=0;j<y.length;j++){
        const t=j/ctx.sampleRate
        seed=Math.imul(1664525,seed)+1013904223|0
        trace=.757*trace+.243*(seed/2147483648)
        y[j]=trace*clamp((t-.032)/.065)*Math.exp(-4.8*t)
      }
    }
    const reverb=ctx.createGain()
    wash.buffer=ir
    reverb.gain.value=.54
    this.reflections.connect(wash).connect(reverb).connect(this.output)
    this.score.connect(wash)
    const sample = (name:string,duration:number,fn:(t:number,noise:number)=>number)=>{
      const id=name+'/'+ctx.sampleRate
      const cached=Sound.bank.get(id)
      if(cached){this.samples.set(name,cached);return cached}
      const data = ctx.createBuffer(1,Math.round(duration*ctx.sampleRate),ctx.sampleRate)
      const channel = data.getChannelData(0)
      let state = 24681357
      for(let i=0;i<channel.length;i++){
        state = Math.imul(1664525,state) + 1013904223 | 0
        channel[i]=fn(i/ctx.sampleRate, state/2147483648)
      }
      Sound.bank.set(id,data)
      this.samples.set(name,data)
      return data
    }
    const loop = (buffer:AudioBuffer, node:GainNode) => {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      node.gain.value = 0
      source.connect(node).connect(this.room)
      source.start()
      return source
    }
    // Bands of air, felt through moving wood, a steam valve, and a two-cylinder screw.
    // Buffer loops have integer partials. The stochastic layer is crossfaded at its seam.
    this.drive = ctx.createGain()
    let oil=0,pressure=0
    this.engine=loop(sample('motor',3,(t,n)=>{
      const spin=t*2
      const kick=(.5+.5*sin(2*spin))**7
      const valve=(.5+.5*sin(spin-.041))**27
      const reed=(.5+.5*sin(2*spin+.19))**18
      const seam=clamp(14*Math.min(t,3-t))
      const body=.26*sin(36*t+.044*sin(2*spin))+.19*sin(72*t+.022*sin(spin))+.08*sin(108*t)
      const piston=.21*sin(48*t+.036*sin(2*spin))+.08*sin(132*t)+.046*sin(214*t)
      oil=.94*oil+.06*n
      pressure=.69*pressure+.31*n
      return body*(.62+.33*kick)+(.32+.37*sin(spin-.15))*piston*kick+
       seam*(oil*(.055+valve*.17)+.016*pressure*reed+.002*n*valve)
    }),this.drive)
    this.shaft=ctx.createGain()
    let low=0,wet=0
    this.prop=loop(sample('paddle',4,(t,n)=>{
      const seam=clamp(8*Math.min(t,4-t))
      const screw=(.5+.5*sin(6*t+.056*sin(.5*t)))**4
      const pulse=(.5+.5*sin(3*t+.04*sin(t)))**4
      low=.987*low+.013*n
      wet=.938*wet+.062*n
      return seam*((.143+.91*screw)*low+(.033+.079*pulse)*wet)+
        .12*sin(93*t+.023*sin(3*t))*(.45+.4*pulse)+.086*sin(117*t)*screw*screw
    }),this.shaft)
    this.air = ctx.createGain()
    this.air.gain.value=0
    this.air.connect(this.room)
    for(const side of [-1,1]){
      const player=ctx.createBufferSource(),p=ctx.createStereoPanner()
      let surf=0,brown=0,edge=0
      const d=side===1?5:6
      player.buffer=sample('air'+side,d,(t,n)=>{
        surf=.988*surf+.012*n
        brown=.91*brown+.09*n
        edge=.7*edge+.3*n
        const sway=.65+.19*sin(3*t/d)+.16*sin(7*t/d+side*.32)
        return clamp(8*Math.min(t,d-t))*sway*(2.8*surf+.27*brown+.086*edge)
      })
      player.loop=true;p.pan.value=side*.81
      player.connect(p).connect(this.air);player.start(0,side>0?1.57:.27)
    }
    const ring = (key:string,hz:number,d:number,ratio:number) => {
      sample(key,d,(t,n)=>clamp(t/.001)*clamp((d-t)/.03)*(
        .42*sin(t*hz)*Math.exp(-5*t/d)+.31*sin(t*hz*ratio)*Math.exp(-9*t/d)+
        .17*sin(t*hz*3.04)*Math.exp(-15*t/d)+.23*n*Math.exp(-310*t)))
    }
    ring('spoon',1928,.66,1.497)
    ring('bell',440,3.5,2.397)
    // A small cup of bronze over the fairway. Its quickly beating high pair
    // and the slow, low cast bell on the pier can cross in the stereo image.
    sample('brass',1.64,(t,n)=>{
      const w=587.33*t
      const rim=.26*sin(w*2.402)*Math.exp(-6.7*t)+.18*sin(w*3.04)*Math.exp(-9.54*t)
      const bowl=.43*sin(w)*Math.exp(-3.95*t)+.17*sin(w*1.004)*Math.exp(-4.55*t)
      return (rim+bowl+.17*n*Math.exp(-270*t))*clamp(t/.002)*clamp((1.64-t)/.114)
    })
    sample('pier',2.97,(t,n)=>{
      const w=t*146.83
      const hum=.29*sin(w)*Math.exp(-1.84*t)+.17*sin(w*1.011)*Math.exp(-2.36*t)
      const lip=.35*sin(2*w)*Math.exp(-2.12*t)+.17*sin(2.397*w)*Math.exp(-2.96*t)
      const strike=.082*sin(4.01*w)*Math.exp(-5.2*t)+.034*n*Math.exp(-32*t)
      return (hum+lip+strike)*clamp(t/.024)*clamp((2.97-t)/.29)
    })
    ring('chime',1174.66,2.4,1.271)
    ring('soft',587.33,1.9,1.501)
    let breath=0,hiss=0
    sample('valve',1.26,(t,n)=>{
      breath=.947*breath+.053*n
      hiss=.48*hiss+.52*n
      return clamp(t/.016)*Math.exp(-4.4*t)*(.42*(hiss-breath)+.82*breath+.057*sin(t*1364-23*t*t))
    })
    let blast=0
    sample('horn',1.54,(t,n)=>{
      // A pressure transient, two imperfectly tuned pipes and a breath before the note.
      const u=clamp((t-.047)/1.488)
      const drop=Math.exp(-34*t)
      const ph=146.83*t+.93*drop+.021*sin(t*5.71)+.012*sin(t*17.17)-2.53*u**6
      const lift=clamp((t-.046)/.091)
      blast=.884*blast+.116*n
      const core=.325*sin(ph)+.165*sin(2*ph+.02)+.088*sin(3.008*ph)+.067*sin(4.006*ph)+.027*sin(6.035*ph)
      const second=.127*sin(.5017*ph)+.076*sin(1.0062*ph)+.051*sin(2.994*ph)
      const env=lift*(1-.14*lift)*clamp((.84-u)/.456)**2
      const valve=clamp(t/.021)*clamp((1.54-t)/.24)*(.25*Math.exp(-8*t)+.044*env+.056*Math.exp(-75*(t-.72)**2))
      return env*(core+second)*(.943+.048*sin(t*7.18))+(blast+.22*n)*valve
    })
    for(const [name,hz,d] of [['child',293.66,2.77],['mother',73.415,4.34],['end',146.83,1.87]] as const){
      let skin=0,phase=0,resonance=0
      sample(name,d,(t,n)=>{
        const u=t/d,m=name==='mother',y=name==='child'
        const shimmer=.0058*sin((m?3.69:5.06)*t+.7*u*u)
        const attack=(m?.16:.09)*Math.exp(-(m?4.7:5.1)*t)
        const inflection=(m?.028:.036)*sin(.89*u+.077)+.008*sin(3.13*u+.09)
        const bend=shimmer+inflection-attack-.33*clamp((u-.314)/.686)**2
        phase+=hz/ctx.sampleRate*(1+bend)
        const opening=clamp(t/(m?.46:y?.27:.18))
        const close=clamp((.975-u)/.79)
        const tone=clamp(opening*.74+.31*sin(.64*u))
        skin=.976*skin+.024*n
        resonance=.854*resonance+.146*n
        const p=phase+.024*sin(phase*.476)
        const throat=(.39*sin(p)+.118*sin(2.001*p))+(y?.144:.061)*sin(.499*p)
        const lips=tone*(m?1:.41)*(.134*sin(p*3.006+.013*sin(4.7*t))+.049*sin(p*4.008)+.015*sin(6.03*p))
        const trill=y?.031*sin(phase*2.475+.055*sin(21*t)):m?.043*sin(phase*7.014):0
        return (throat+lips+trill+skin*.23+resonance*.06)*opening*close**2
      })
    }
    let water=0,surf=0
    sample('breach',4.18,(t,n)=>{
      water=.989*water+.011*n
      surf=.916*surf+.084*n
      const u=t/4.18
      const rising=clamp(t/.56)**1.63*clamp((1-u)/.78)**2
      const fizz=clamp((t-.47)/.31)*clamp((1-u)/.77)**2
      return rising*(.25*sin(t*38+5*sin(.31*t))+.13*sin(61*t-6*t*t)+water*2.3)+
        fizz*(.16*surf+.027*n+.14*water)*(.78+.18*sin(t*2.7))
    })
    let rasp=0
    sample('hit',1.13,(t,n)=>{
      rasp=.934*rasp+.066*n
      return clamp(t/.004)*(.58*sin(t*54-3*Math.exp(-27*t))+.25*sin(113*t)+.6*rasp+.14*n*Math.exp(-44*t))*Math.exp(-9*t)
    })
    let rope=0
    sample('rope',1.03,(t,n)=>{
      rope=.91*rope+.09*n
      const fiber=(.6+.4*sin(31*t-17*t*t))**4
      const twang=sin(t*133+82*t*t+.057*sin(23*t))
      return clamp(t/.014)*Math.exp(-6.4*t)*(.167*twang+.131*sin(244*t+22*t*t)+
        .22*sin(86*t-2*Math.exp(-24*t))+rope*(.25+fiber)+.094*n*fiber)
    })
    let cork=0
    sample('creak',.69,(t,n)=>{
      cork=.84*cork+.16*n
      const drag=t*223+4.8*sin(.86*t)+.017*sin(37*t)
      const pins=(.5+.5*sin(t*28+8*t*t))**3
      return clamp(t/.045)*clamp((.69-t)/.57)**2*(.68+.31*sin(t*8))*
        (.21*sin(drag)+.13*sin(1.995*drag)+.063*sin(drag*3.021)+.13*cork+.23*cork*pins)
    })
    sample('line',1.41,(t,n)=>{
      const rub=(.5+.5*sin(t*22-4.53*t*t))**4
      const twist=sin(t*117-24*t*t+.024*sin(t*39.6))
      return clamp(t/.067)*Math.exp(-3.24*t)*(.295*twist+.124*sin(t*94-9.3*t*t)+
        .162*sin(202*t+42*t*t)+(.087*n+.074*sin(536*t))*rub)
    })
    sample('bolt',.53,(t,n)=>clamp(t/.002)*Math.exp(-14.4*t)*(
      .37*sin(176*t)+.24*sin(433*t)+.12*sin(682*t)+.31*n*Math.exp(-82*t)))
    sample('gull',1.48,(t,n)=>{
      const u=t/1.48
      const phase=t*835-159*t*t+.049*sin(11.37*t)
      const trill=(.48+.52*sin(t*4+.12))**2
      const envelope=clamp(t/.075)*clamp((1-u)/.837)**2
      return envelope*(.66+.34*trill)*(.265*sin(phase)+.16*sin(2*phase+.09*sin(22*t))+.046*n)
    })
    // Paired wire courses, a bowed low string and a wooden drum.
    // Fundamental D under a small D, Eb, F#, G, A, Bb, C phrase.
    let body=0
    sample('wire',4.43,(t,n)=>{
      const v=146.83*t-.013*Math.exp(-24*t)
      body=.849*body+.151*n
      const first=.27*sin(v)+.20*sin(2.002*v)+.114*sin(3.008*v)+.077*sin(4.031*v)
      const second=.24*sin(v*1.0028-.19)+.163*sin(v*1.9992+.03)+.11*sin(v*3.020)
      const transient=(.059*sin(v*6.12)+.031*sin(v*9.33)+.16*body)*Math.exp(-17*t)
      return clamp(t/.003)*clamp((4.43-t)/.21)*(first*Math.exp(-2.23*t)+second*Math.exp(-1.51*t)+transient)
    })
    let bow=0
    sample('bow',4.46,(t,n)=>{
      const u=t/4.46
      const ph=146.83*t+.054*sin(4.74*t)+.088*sin(t*1.07)
      bow=.84*bow+.16*n
      const core=.26*sin(ph)+.099*sin(ph*2)+.06*sin(ph*3)+.029*sin(ph*4)
      const couple=.21*sin(ph*1.0035)+.063*sin(ph*2.005)+.089*sin(ph*.4987)
      return (core+couple+bow*.044)*clamp(t/.67)*clamp((1-u)/.53)**2*(.85-.12*sin(1.62*t))
    })
    sample('skin',.94,(t,n)=>{
      const w=78*t-1.9*Math.exp(-72*t)
      return clamp(t/.002)*Math.exp(-6.6*t)*(.51*sin(w)+.17*sin(1.641*w)+.087*sin(2.21*w)+.157*n*Math.exp(-114*t))
    })
  }

  volume(v:number){
    if(this.last<0) this.output.gain.value=clamp(v)
    else this.output.gain.setTargetAtTime(clamp(v),this.ctx.currentTime,.012)
  }

  private ring(name:string,at:number,amp:number,rate:number,bus:StereoPannerNode){
    const src=this.ctx.createBufferSource(),v=this.ctx.createGain()
    src.buffer=this.samples.get(name)!
    src.playbackRate.value=rate
    v.gain.value=amp
    src.connect(v).connect(bus)
    src.start(at)
  }
  private call(at:number,f:AudioFrame){
    const z=f.channel??f.fog, k=this.settings.guide??1
    if(z<.085){
      this.ring('bell',at,.284*k,1,this.guide)
    }else{
      this.ring('brass',at,.33*k,1,this.guide)
      if(f.behind)this.ring('brass',at+.197,.25*k,.748,this.guide)
      this.ring('brass',at+1.72,.229*k*z,1.5,this.guide)
      this.ring('brass',at+2.73,.19*k*z,1.002,this.guide)
      const distance=1-clamp(((f.range??500)-30)/520)
      this.ring('pier',at+.92,(.16+.093*distance)*z*(this.settings.beacon??1),1,this.beacon)
    }
    this.echoUntil=at+4.42
  }
  private play(name:string,at:number,pan:number,amp:number,rate=1,bus=this.room) {
    const clip = this.samples.get(name)
    if(!clip)return
    const src=this.ctx.createBufferSource(), stereo=this.ctx.createStereoPanner(), gain=this.ctx.createGain()
    src.buffer=clip
    src.playbackRate.value=rate
    gain.gain.value=amp
    stereo.pan.value=clamp(pan,-1,1)
    src.connect(gain).connect(stereo).connect(bus)
    src.start(at)
  }

  // Master a cut from the same local instrument bank. In play, the helm,
  // current and the family cues conduct the score directly.
  arrange(notes:[number,string,number,number,number][]){
    const music=this.ctx.createGain()
    music.connect(this.output)
    if(this.settings.coda){
      music.gain.setValueAtTime(1,45.3)
      music.gain.exponentialRampToValueAtTime(.173,45.85)
    }
    const wet=this.ctx.createGain()
    wet.gain.value=.28
    music.connect(wet).connect(this.room)
    for(const [at,key,pitch,level,pan] of notes){
      if(!this.samples.has(key))throw Error('Unknown voice '+key)
      this.play(key,at,pan,level,2**(pitch/12),music)
    }
  }
  private phrase(at:number,f:AudioFrame){
    // Twenty-four eighths per phrase. A rest after the question leaves the horn clear.
    const beat=Math.floor(f.t*3+.00001)
    if(beat===this.beat)return
    this.beat=beat
    if(f.intro>=0||f.finale>=0||f.moored||f.fog>.65)return
    const pos=beat%24,cycle=Math.floor(beat/24)%6
    const semis=(x:number)=>2**(x/12)
    const bass=[0,-2,-5,-7,-5,0][cycle]
    const pick=(pitch:number,amp:number,side:number,delay=0)=>this.play('wire',at+delay,side,amp,semis(pitch),this.score)
    if(pos===0||pos===12){
      if(cycle!==1&&cycle!==4)this.play('bow',at,.09,.148,semis(bass-12+(pos?7:0)),this.score)
      pick(bass-5,.13,-.42)
    }
    if(f.boost>.38&&pos%3===0)this.play('skin',at,pos%2?.19:-.12,pos%6?.07:.146,pos%6?1.41:1,this.score)
    if(cycle===2||cycle===5)return
    const line=cycle===3||cycle===4?
     [12,-1,13,12,-1,-1,7,-1,8,7,5,-1,4,-1,1,0]:
     [0,-1,7,12,-1,-1,13,12,-1,7,-1,5,4,-1,5,7,-1,0]
    const note=line[pos]
    if(note>=0){
      const high=(cycle===3||cycle===0)
      pick(note+(high?7:0),pos%3?.103:.151,-.35+.68*(pos%2),pos%2?.018:0)
      if(pos%6===0)pick(note+12,.057,.51,.026)
    }
  }
  tick(at:number,f:AudioFrame) {
    const {cue,t,pan} = f
    if(cue==='bell'||at<=this.echoUntil){
      const spread=2.68+2.57*(f.channel??f.fog)
      const direct=locate(pan,spread),far=locate(f.beacon??0,3.95)
      if(cue==='bell'){
        this.guide.pan.setValueAtTime(direct,at)
        this.beacon.pan.setValueAtTime(far,at)
      }else{
        this.guide.pan.setTargetAtTime(direct,at,.018)
        this.beacon.pan.setTargetAtTime(far,at,.04)
      }
    }
    if(t<this.gameTime || at<this.last){ this.last=-1; this.beat=-1; this.creak=-1 }
    this.gameTime=t
    const speed=clamp(Math.abs(f.speed)/14.5),held=f.moored
    const finale=f.finale>=0,reply=(f.calf??-1)>=0
    const still=finale&&f.finale>3.16&&speed<.21
    const intro=f.intro
    const deep=intro>=0&&intro<3.54
    const veil=intro>=0&&intro>=7.64&&intro<9.65
    const end=cue==='end',film=f.movie??-1
    const muted=film>=8.1&&film<9.65
    if(!this.closed&&(at-this.last>=.044||this.last<0||end)){
      const quiet=end?0:still?.008:held?.21:finale?.39:1
      const age=f.since??1000,water=f.channel??0
      const window=(n:number,w:number)=>clamp((age-n+.116)/.102)*clamp((n+w-age)/.19)
      const listen=1-.345*Math.max(window(113/60,.43),water*window(2.8,.53),water*window(3.60,.59),water*window(4.61,.59))
      this.room.gain.setTargetAtTime(listen,at,.046)
      const reach=deep?.39:1
      const thrust=held?0:f.thrust??0
      const rpm=.93+speed*.82+f.boost*.212
      this.drive.gain.setTargetAtTime((.091+.14*speed+.018*Math.abs(thrust))*quiet*reach,at,.116)
      this.engine.playbackRate.setTargetAtTime(rpm+.019*thrust,at,.149)
      this.shaft.gain.setTargetAtTime((.011+.146*speed+.048*f.boost)*quiet,at,.193)
      this.prop.playbackRate.setTargetAtTime(.825+speed*.96+.016*f.rudder,at,.12)
      this.air.gain.setTargetAtTime((.022+.076*speed+.03*clamp(f.wind/9))*quiet*(deep?.25:veil||muted?.009:1),at,muted?.03:.173)
      this.hall.gain.setTargetAtTime(.135+.721*f.arch+.037*f.fog,at,.08)
      this.score.gain.setTargetAtTime(listen*clamp(f.music)*(1-f.fog*.96)*quiet*(held||finale||deep||veil||muted?0:1),at,.22)
      if(Math.abs(f.rudder-this.rudder)>.087&&t>this.creak&&!held&&!finale){
        this.play('creak',at,.19*f.rudder,.099,.91+.118*Math.abs(f.rudder)+.093*sin(t*.361))
        this.creak=t+.83
      }
      if(thrust!==this.gear&&!finale&&!held&&intro<0&&at>this.shift){
        if(thrust<0||this.gear<0)this.play('bolt',at,.235,.087,.76)
        if(thrust!==0)this.play('valve',at+.021,-.23,thrust<0?.119:.073,thrust<0?.76:1.08)
        this.shift=at+1.04
      }
      this.gear=thrust
      this.rudder=f.rudder
      this.last=at
      if(end)this.closed=true
    }
    if(film<0)this.phrase(at,f)
    if(intro>=0&&Math.round(intro*60)===225)this.play('valve',at,.57,.096,.71)
    if(intro>=0&&Math.round(intro*60)===595){
      this.play('breach',at,-.53,.18,1.61)
      this.play('breach',at+.18,.64,.129,1.58)
    }
    // Leave room on both sides of the first directional attack. Two
    // ornamental chimes ringing over it can suggest a turn the wrong way.
    const beforeBell=(f.since??1000)
    if((cue==='seagull'||cue==='chime')&&beforeBell>.92&&beforeBell<2.34)return
    if((cue==='seagull'||cue==='chime')&&(finale||held||f.fog>.13||reply&&(f.calf??0)<6.9||f.dock>=0&&f.dock<9.1))return
    switch(cue){
      case 'horn':{
        const level=deep?.376:.402
        this.play('horn',at,0,level)
        this.play('horn',at+.866,0,level*.947,1.5)
        this.play('valve',at+.804,.24,.039,1.07)
        this.play('horn',at+.512,-.58,level*.139,1.002)
        this.play('horn',at+1.354,.59,level*.092,1.498)
        break
      }
      case 'child':case 'reply':{
        const up=cue==='reply',x=clamp(f.voice??-.44,-.74,-.19)
        if(!up)this.play('breach',at+.372,-.6,.222,1.55)
        this.play('child',at,x,up?.252:.326,up?1.08:1)
        this.play('child',at+1.049,x*.72,up?.218:.292,up?1.62:1.5)
        this.play('child',at+.212,.275,.078,.509)
        break
      }
      case 'mother':{
        const x=clamp(f.voice??.39,-.69,.69)
        this.play('mother',at+.057,x,.486)
        this.play('mother',at+1.49,x*.68,.424,1.5)
        this.play('breach',at+1.05,.63,.397,.858)
        this.play('breach',at+1.46,-.52,.291,1.088)
        if(film<0){
          // The calf waits for the arch of spray to fall. A breath of silence,
          // the answer an octave above, and a pair of open string harmonics.
          this.play('child',at+7.64,-.469,.163,.749)
          this.play('child',at+8.52,-.282,.177,1.122)
          this.play('bow',at+8.17,.18,.136,.66667)
          this.play('wire',at+9.49,-.311,.127,1)
          this.play('wire',at+10.15,.338,.096,1.5)
          this.play('bow',at+10.52,-.16,.106,1.5)
        }
        break
      }
      case 'end': {
        if(this.settings.coda&&film>=0){
          // The caller recedes. Retain harbour returns while the direct sound
          // falls away independently on each note of the closing fifth.
          for(const [delay,pan,level,rate,drop] of [[0,.09,.221,1,5],[.71,-.09,.202,1.5,8]]){
            const point=this.ctx.createGain(),direct=this.ctx.createGain()
            direct.gain.value=10**(-drop*this.settings.coda/20)
            point.connect(direct).connect(this.output)
            point.connect(this.reflections)
            this.play('end',at+delay,pan,level,rate,point)
          }
          break
        }
        this.play('end',at,.09,.221)
        this.play('end',at+.71,-.09,.202,1.5)
        break
      }
      case 'spoon': this.play(cue,at,.094,.227,1+.011*sin(t*1.32));this.play('bolt',at,.07,.047,1.83);break
      case 'bell': this.call(at,f);break
      case 'chime': this.play(cue,at,-.64,.052);this.play(cue,at+.247,-.57,.041,1.5);break
      case 'seagull': this.play('gull',at,.82*sin(t*.371),.133,1+.078*sin(.5421*t));break
      case 'hit':{
        const strength=.235+.23*(f.impact??.7)
        this.play(cue,at,pan,strength);this.play('bolt',at+.08,.57,.19,.58)
        this.play('creak',at+.142,-.43,.19,.67)
        break
      }
      case 'rope':
        this.play('line',at,.62,.245)
        this.play('bolt',at+.033,.52,.147,.836)
        this.play('rope',at+.059,.38,.137,.83)
        if(f.dock<0)this.play('hit',at+.097,.35,.313,.702)
        break
      case 'soft':
        this.play('rope',at,.52,.2,.82);this.play('soft',at+.196,.42,.171)
        this.play('soft',at+.476,.35,.105,1.499)
        break
    }
  }
}
