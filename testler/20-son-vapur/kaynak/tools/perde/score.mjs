// Instrument names resolve only against Sound.samples from this project. The renderer
// serializes this function into an isolated copy used by tools/mix.mts.
export function score(timeline,part){
 const cold=timeline.variant==='b'
 const c=this.ctx, motor=c.createGain(), other=c.createGain(), main=c.createGain()
 this.output.disconnect()
 this.output.connect(other)
 motor.connect(main);other.connect(main);main.connect(c.destination)
 const ramp=(param,points)=>{
   for(const [i,[at,value]] of points.entries()){
     if(i===0)param.setValueAtTime(value,at)
     else param.linearRampToValueAtTime(value,at)
   }
 }
 // Non-motor voices, including every return, are fully parked in this window.
 ramp(other.gain,[[0,1],[8.99,1],[9.21,.83],[9.4,.39],[9.535,.068],[9.60,0],
                  [10.72,0],[10.83,.14],[11.01,.56],[11.27,.9],[11.51,1]])
 ramp(this.hall.gain,[[0,.17],[1.5,.17],[2.12,.39],[4.38,.45],[5.50,.21],[8.22,.18],[9.18,.36],[11.6,.15]])
 ramp(main.gain,[[0,0],[.038,.73],[.094,1],[12.40,1],[12.50,0]])
 const foam=c.createGain()
 foam.connect(other)
 if(cold){
   ramp(foam.gain,[[0,0],[.583,0],[.923,.53],[1.58,1]])
   ramp(motor.gain,[[0,0],[.584,0],[.82,.29],[1.69,1]])
 }
 const make=(group,name,when,volume,rate=1,pan=0,opts={})=>{
   if(part!=='all'&&part!==group)return
   const src=c.createBufferSource(),gain=c.createGain(),p=c.createStereoPanner()
   const sample=this.samples.get(name)
   if(!sample)throw Error('Unknown project sample '+name)
   src.buffer=sample
   src.loop=!!opts.loop
   if(typeof rate==='number')src.playbackRate.value=rate;else ramp(src.playbackRate,rate)
   if(typeof pan==='number')p.pan.value=pan;else ramp(p.pan,pan)
   if(typeof volume==='number')gain.gain.value=volume;else ramp(gain.gain,volume)
   let stage=src
   for(const [type,cut] of [['highpass',opts.hp],['lowpass',opts.lp]]){
     if(!cut)continue
     const biquad=c.createBiquadFilter()
     biquad.type=type;biquad.Q.value=.35
     if(typeof cut==='number')biquad.frequency.value=cut;else ramp(biquad.frequency,cut)
     stage=stage.connect(biquad)
   }
   stage.connect(gain).connect(p)
   p.connect(group==='motor'?motor:(cold&&group==='air'?foam:other))
   if(group==='motor'&&cold){
     // Nonlinear cabinet resonance derived exclusively from the very same motor.
     const cab=c.createWaveShaper(),hpf=c.createBiquadFilter(),lpf=c.createBiquadFilter()
     cab.curve=Float32Array.from({length:8193},(_,i)=>{
       const x=i/4096-1
       return Math.tanh(4.35*x+.22)-Math.tanh(.22)
     })
     hpf.type='highpass';hpf.frequency.value=131;hpf.Q.value=.22
     lpf.type='lowpass';lpf.frequency.value=664;lpf.Q.value=.22
     const tone=c.createGain(),pos=c.createStereoPanner()
     ramp(pos.pan,pan)
     ramp(tone.gain,[[0,.022],[3,.029],[6.75,.043],[9.19,.05],[9.68,.094],[10.68,.097],[11.48,.055]])
     stage.connect(cab).connect(hpf).connect(lpf).connect(tone).connect(pos).connect(motor)
   }
   if(opts.return){
      const send=c.createGain()
      send.gain.value=opts.return
      p.connect(send).connect(this.room)
   }
   src.start(when,opts.offset??0)
 }
 // One uninterrupted diesel take. The engine pitch is tied to the idle hull.
 const rpm=[[0,.987],[1.65,.988],[3.57,1.009],[6.8,1.039],[8.18,1.042],[10.45,1.007],[11.12,1.015],[12.5,1.167]]
 const body=[[0,.064],[.45,.087],[1.54,.068],[2.3,.117],[4.1,.189],[6.58,.234],[7.94,.214],[8.9,.19],
   [9.54,.172],[10.25,.144],[10.72,.147],[11.49,.206],[12.40,.25]]
 make('motor','motor',0,body,rpm,[[0,.02],[2.4,.015],[5.5,-.179],[7.7,-.23],[9.68,-.135],[11.8,-.022]],
   {loop:true,offset:.217,hp:24,lp:[[0,105],[1.6,117],[2.66,590],[5,2350],[9.35,1480],[11.14,1920],[12.33,2980]]})
 // Cup contact is mechanical, not a free musical downbeat. The second clink
 // lands at a different point of the rim. Both images place the handle on the right.
 for(const [i,tick] of timeline.spoons.entries()){
   const t=tick/60
   make('spoons','spoon',t,i?.249:.307,i?1.008:.994,i?.17:.24,{return:.078,lp:11500})
   make('spoons','bolt',t,i?.037:.055,i?1.92:1.8,.145,{lp:1890})
   make('spoons','spoon',t+.014,i?.023:.031,i?.551:.572,-.14,{lp:2160})
 }
 make('wood','line',cold?.761:.088,.024,.735,-.35,{lp:1450})
 // Steam at the match cut, then low D2 and A2, with a quieter upper pipe and
 // progressively darker, off-axis reflections. All of these are the game's horn.
 const start=timeline.match/60, answer=196/60
 make('horn','valve',start,.064,.84,.062,{lp:2070,return:.22})
 for(const [i,t] of [start,answer].entries()){
   const rate=i?.75:.5, side=i?-.18:.056,amp=cold?(i?.424:.39):(i?.381:.436)
   make('horn','horn',t,amp,rate,side,{hp:42,lp:i?2170:1560,return:.24})
   make('horn','horn',t+.031,amp*(cold?.252:.207),rate*2.004,side-.077,{lp:1800,return:.16})
   for(const [delay,fraction,bearing,pitch,cut] of [[.161,.139,-.58,.999,1090],[.341,.129,.63,1.003,817],
       [.593,.088,-.34,.996,745],[.915,.059,.41,.991,527],[1.342,.038,-.52,1.007,450]])
     make('horn','horn',t+delay,amp*fraction,rate*pitch,bearing,{lp:cut,hp:70})
 }
 // Air is close to the lens at the waterline, then cresting across the chimney.
 for(const side of [-1,1]){
   const level=[[0,.023],[1.42,.026],[2.1,.042],[3.2,.076],[5.54,.112],[6.78,.172],[7.39,.097],
      [8.55,.178],[9.2,.153],[10.4,.113],[11.34,.103],[12.3,.129]]
   make('air','air'+side,0,level,1+side*.083,.91*side,{loop:true,offset:side>0?1.28:.519,
      hp:110,lp:[[0,1750],[1.64,1830],[2.83,3400],[5.8,5240],[7.5,2810],[8.63,6880],[10,1240],[11.75,4120]]})
 }
 make('air','paddle',0,[[0,.014],[1.61,.017],[2.12,.028],[3.9,.122],[5.43,.146],[6.72,.262],[7.85,.13],[9.46,.031],[11.25,.105],[12.41,.174]],
   [[0,.88],[3,.95],[6.7,1.09],[8.86,1],[12.4,1.17]],-.27,{offset:1.42,loop:true,hp:64,lp:2770})
 make('air','valve',3.83,.057,.72,-.39,{lp:3720,return:.17})
 make('air','air1',5.48,[[5.48,0],[6.22,.088],[6.69,.17],[7.04,.083],[7.47,0]],
       1.469,[[5.47,.87],[6.78,.23],[7.49,-.45]],{offset:.77,hp:255,lp:4400})
 make('air','valve',8.331,.095,.683,-.23,{hp:130,lp:3260,return:.13})
 // The game theme's opening fifth returns on paired strings. The b2 leans
 // into D as the undercity appears, and A is carried over the next cut.
 const note=(at,name,pitch,volume,pan)=>make('score',name,at,volume,2**(pitch/12),pan,{return:.21})
 note(3.945,'bow',0,.139,.31)
 note(4.812,'wire',7,.118,-.38)
 note(5.462,'wire',12,.139,.26)
 note(6.132,'wire',13,.087,.045)
 note(6.765,'wire',12,.126,-.355)
 note(6.774,'skin',-2,.081,.045)
 note(6.878,'bow',7,.134,-.23)
 note(7.497,'wire',7,.095,.37)
 note(8.244,'wire',4,.086,-.38)
 note(8.763,'wire',12,.136,.31)
 note(8.801,'wire',19,.093,-.44)
 note(10.91,'bow',7,.152,.13)
 note(cold?11.083:11.193,'wire',0,.153,-.35)
 note(cold?11.458:11.568,'wire',7,.132,.32)
 note(cold?11.833:11.942,'wire',12,.126,.076)
 note(cold?11.836:11.945,'skin',2,.097,-.045)
}
