// Browser-only, deterministic, vector title. Call draw(0)..draw(119) in any order.
// No font rasterization, web requests, wall clock, image loading or random state.
export function makeCard(canvas,svg,variant='yaldiz'){
 if(!['yaldiz','yakamoz'].includes(variant))throw Error('Unknown plate '+variant)
 const A=variant==='yaldiz'
 const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
 const W=canvas.width,H=canvas.height
 if(W*9!==H*16)throw Error('16:9 canvas required')
 const {sin,cos,PI,exp,pow,abs,max,min}=Math
 const clamp=x=>min(1,max(0,x))
 const fade=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
 const pulse=(t,a,attack,decay)=>t<a?exp(-((t-a)**2)/attack**2):exp(-(t-a)/decay)
 function gradient(g,stops){
  for(const [at,color] of stops)g.addColorStop(at,color)
  return g
 }
 function layer(w,h){
  const a=document.createElement('canvas');a.width=w;a.height=h;return a
 }
 function bloom(g,x,y,rx,ry,rgb,alpha){
  g.save()
  g.translate(x,y);g.scale(rx,ry)
  const radial=g.createRadialGradient(0,0,0,0,0,1)
  for(const [u,v] of [[0,1],[.14,.83],[.34,.56],[.69,.13],[1,0]])radial.addColorStop(u,'rgba('+rgb+','+clamp(v*alpha)+')')
  g.fillStyle=radial;g.fillRect(-1,-1,2,2)
  g.restore()
 }
 // Reuse every glyph contour and its spacing straight from src/mark.ts.
 const doc=new DOMParser().parseFromString(svg,'image/svg+xml')
 const [right,left,star,...glyphs]=doc.documentElement.children
 if(glyphs.length!==8)throw Error('Unexpected game insignia')
 const path=element=>new Path2D(element.getAttribute('d'))
 const lettering=new Path2D()
 for(const glyph of glyphs){
  const [x,y]=glyph.getAttribute('transform').match(/-?[0-9.]+/g).map(Number)
  lettering.addPath(path(glyph),new DOMMatrix().translate(x,y))
 }
 const sparkle=path(star)
 const fish=[right,left].map(group=>({fish:path(group.children[0]),line:path(group.children[1])}))
 const alpha=variant==='yaldiz'?.586:.53
 const scale=W*alpha/848
 const offset=H*(A?.5:.486)-scale*(A?82:119)
 // Dither the dark falloff at native resolution. A bound, deterministic
 // 2-level irregularity is enough to break bands without boiling on a hold.
 let seed=23569
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const backing=layer(W,H),bg=backing.getContext('2d',{alpha:false})
 bg.fillStyle=A?'#040912':'#030817'
 bg.fillRect(0,0,W,H)
 bloom(bg,W*.5,H*.45,W*.711,H*.91,A?'20,37,57':'15,44,65',A?.71:.75)
 bloom(bg,W*(A?.33:.5),H*(A?.338:.66),W*.512,H*.513,A?'27,48,68':'13,62,82',.22)
 const paper=bg.getImageData(0,0,W,H)
 for(let i=0;i<paper.data.length;i+=4){
  const d=Math.round((random()+random()-1)*2.22)
  for(let k=0;k<3;k++)paper.data[i+k]+=d
 }
 bg.putImageData(paper,0,0)
 // Matte grain on the lettering only. Keep the title's position and the
 // outlines perfectly fixed. The two notes change the incident light.
 const plate=layer(1056,192),pc=plate.getContext('2d')
 const grain=pc.createImageData(plate.width,plate.height)
 for(let y=0;y<plate.height;y++){
  const band=random()-.5
  for(let x=0;x<plate.width;x++){
   const r=random()+random()+random()-1.5+band*.31
   const p=(x+y*plate.width)*4
   grain.data[p]=grain.data[p+1]=grain.data[p+2]=r<0?0:255
   grain.data[p+3]=abs(r)*(A?28:16)
  }
 }
 pc.putImageData(grain,0,0)
 const grainFill=c.createPattern(plate,'repeat')
 grainFill.setTransform(new DOMMatrix().scale(.57))
 const top=A?'#ffedc1':'#fffbef'
 const low=A?'#e5ab68':'#bfd4d5'
 const base=A?'#7e4b26':'#42636b'
 function name(t,p,q){
  c.save()
  c.globalAlpha=.15+.85*fade(-.024,A?.238:.3,t)
  c.translate(0,.89);c.fillStyle=base;c.fill(lettering,'evenodd')
  c.translate(0,-1.44);c.fillStyle=top;c.fill(lettering,'evenodd')
  c.translate(0,.55)
  c.clip(lettering,'evenodd')
  const shade=gradient(c.createLinearGradient(0,48,0,164),[
   [0,top],[.105,A?'#ffedc8':'#fff9eb'],[.442,A?'#ffdd9d':'#f6ecdc'],
   [.692,A?'#f4c77e':'#dce6e4'],[1,low]
  ])
  c.fillStyle=shade;c.fillRect(-2,48,852,117)
  c.fillStyle=grainFill;c.fillRect(-2,48,852,117)
  const x=A?36+391*t:464+85*sin(t*2.7)
  bloom(c,x,94,A?208:346,124,'255,246,215',A?.31:.11+.26*q)
  bloom(c,424,85,356,105,'255,228,168',.17*p+.11*q)
  c.restore()
 }
 function point(t,p,q){
  c.save()
  const x=424,y=20
  const dx=A?1:.78
  c.translate(x,y);c.scale(dx,1);c.translate(-x,-y)
  bloom(c,x,y,36,25,'255,190,100',.074+.27*p+.22*q)
  bloom(c,x,y,8,13,'255,207,101',.12+.4*p+.37*q)
  c.fillStyle=A?'#f8c471':'#ffcc7e'
  c.fill(sparkle)
  if(p+q>.04)bloom(c,x,y,4.3,9,'255,255,245',max(p,q))
  c.restore()
 }
 function embellish(t,p,q){
  c.save()
  if(!A){
   c.translate(424,177)
   c.scale(.738,.738)
   c.translate(-424,0)
  }
  c.globalAlpha=.37+.63*fade(-.026,.146,t)
  for(let i=0;i<2;i++){
   const sign=i===0?1:-1,g=fish[i]
   c.save();c.translate(424,20);c.scale(sign,1)
   const beat=i===0?q:p
   const body=gradient(c.createLinearGradient(0,-12,0,13),[
    [0,A?'#ffdb8b':'#e6f7e7'],[.34,A?'#ffd183':'#9dd8d3'],[.65,A?'#e9ad61':'#80c2c3'],[1,A?'#b57239':'#398895']
   ])
   c.save()
   c.fillStyle=body;c.fill(g.fish,'evenodd')
   c.clip(g.fish,'evenodd')
   bloom(c,43,0,58,24,'255,248,218',.09+.71*beat)
   c.fillStyle=grainFill;c.fillRect(17,-25,72,51)
   c.restore()
   c.fillStyle=gradient(c.createLinearGradient(87,0,398,0),[
    [0,A?'#eab668':'#a2d8d6'],[.29,A?'#dc974e':'#7babab'],[.89,A?'#b67335':'#49717e'],[1,A?'#965a31':'#375865']
   ])
   if(A){
    const front=90+308*(1-(1-fade(.042,.796,t))**1.25)
    c.save();c.beginPath();c.rect(90,-5,front-89,10);c.clip()
    c.fill(g.line)
    c.clip(g.line)
    bloom(c,front-9,0,56,6,'255,240,175',.91)
    // Keep the last warm glint within the stroke until the cut. An early
    // stop makes the reflected light vanish when encoding the last frames.
    const back=391-291*clamp((t-.728)/1.34)
    bloom(c,back,0,56,9,'255,226,155',.77*fade(.62,.84,t))
    bloom(c,back,0,14,5,'255,248,208',.47*fade(.74,.96,t))
    c.restore()
   }else{
    // The same engraved taper as the game's rule, flexed at two wave
    // fronts. The root at the fish and the fine tip remain pinned.
    const wave=x=>{
     const u=(x-110)/283
     const a=u-((t-.06)*1.67),b=u-((t-.77)*1.34)
     return sin(PI*u)*(
      5.1*exp(-a*a*14)*sin(13.8*a)+4.3*exp(-b*b*12)*sin(14.3*b)
      +.42*sin(9*u-t*4.1+i*.6))
    }
    c.beginPath();c.moveTo(98,1)
    for(let j=0;j<=72;j++){
     const k=j/72,x=110+283*k;c.lineTo(x,-2+2.5*k+wave(x))
    }
    for(let j=72;j>=0;j--){
     const k=j/72,x=110+283*k;c.lineTo(x,3-2.5*k+wave(x))
    }
    c.closePath();c.fill()
    c.save();c.beginPath();c.rect(90,-4,8,8);c.clip();c.fill(g.line);c.restore()
   }
   c.restore()
  }
  point(t,p,q)
  c.restore()
 }
 return function draw(frame){
  if(!Number.isInteger(frame)||frame<0||frame>119)throw RangeError('Title frame must be 0..119')
  const t=frame/60
  const p=pulse(t,.06,.043,.255),q=pulse(t,.77,.071,.353)
  c.resetTransform();c.globalAlpha=1;c.globalCompositeOperation='source-over'
  c.drawImage(backing,0,0)
  c.save()
  c.translate(W*.5-424*scale,offset);c.scale(scale,scale)
  c.globalCompositeOperation='lighter'
  bloom(c,424+39*sin(t*1.78),A?22:173,472,121,A?'53,35,26':'7,49,54',.073+.075*p+.105*q)
  bloom(c,A?405:438,101,370,87,'72,62,34',.039+.06*p+.04*q)
  c.globalCompositeOperation='source-over'
  name(t,p,q)
  embellish(t,p,q)
  c.restore()
 }
}
