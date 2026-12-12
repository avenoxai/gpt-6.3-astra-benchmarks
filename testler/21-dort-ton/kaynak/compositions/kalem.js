// Dört Ton · Baskı mürekkepleri ve ortak çizim araçları
window.Film = {};
(function(F) {
  const ink='#201c27', milk='#fff5d9', white='#fffaf0', peach='#ffdcb2',
    red='#ff482f', gold='#ffcf1b', blue='#57baff', green='#81df69', rose='#ff91af',
    paints=[red,gold,blue,green], shades=['#bc2634','#f38c08','#3673ca','#38a670'],
    grounds=['#ffb899','#ffea8e','#9adcf7','#ffb4c7'], accents=['#ff8c66','#ffd33f','#6dbfe8','#fa8cad'],
    tau=2*Math.PI, {sin,cos,pow,sqrt,abs,PI,min,max,floor}=Math;
  let g;
  function bind(id) {
    g=document.getElementById(id).getContext('2d');
    g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,g.canvas.width,g.canvas.height);
    g.globalAlpha=1; g.lineJoin='round';g.lineCap='round';g.textAlign='center';g.textBaseline='alphabetic';
    F.g = g;
  }
  const clamp=(x,a=0,b=1)=>min(b,max(a,x)), p=(t,a,d)=>clamp((t-a)/d), mix=(a,b,k)=>a+(b-a)*k;
  function smooth(t,a,d) {const k=p(t,a,d);return k*k*(3-2*k)}
  function out(t,a,d){return 1-(1-p(t,a,d))**4}
  function pop(t,a,d=.34){let x=p(t,a,d)-1;return 1+2.52*x*x*x+1.52*x*x}
  const bell=(t,a,d=.22)=>Math.exp(-((t-a)**2)/(d*d)),beat=(t,a,d=.2)=>t<a?0:sin(PI*p(t,a,d));
  function env(t){const i=Math.round(100*t),v=window.ENVELOPE;return ((v[i-2]||0)+(v[i-1]||0)*2+(v[i]||0)*3+2*(v[i+1]||0)+(v[i+2]||0))/2295}
  function box(x,y,r,sx,sy,fn){g.save();g.translate(x,y);if(r)g.rotate(r);g.scale(sx,sy);fn();g.restore()}
  const at=(x,y,fn,r=0,s=1)=>box(x,y,r,s,s,fn);
  function alpha(a,fn){if(a<=0)return; g.save();g.globalAlpha*=clamp(a);fn();g.restore()}
  function paint(f,s,w=7,path=null){
    if(f){g.fillStyle=f;if(path)g.fill(path);else g.fill()}
    if(s&&w>0){g.lineWidth=w;g.strokeStyle=s;if(path)g.stroke(path);else g.stroke()}
  }
  function rect(x,y,w,h,f,r=0,s=null,b=7){g.beginPath();if(r)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);paint(f,s,b)}
  function ellipse(x,y,u,v,f,s=null,b=7,r=0){g.beginPath();g.ellipse(x,y,max(.01,u),max(.01,v),r,0,tau);paint(f,s,b)}
  function dot(x,y,u,f,s,b){ellipse(x,y,u,u,f,s,b)}
  function shape(d,f,s=ink,b=8){let P=typeof d==='string'?new Path2D(d):d;paint(f,s,b,P);return P}
  function path(a,f,s,w=6,close=true){g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();paint(f,s,w)}
  function line(a,s=ink,w=6){path(a,null,s,w,false)}
  function clip(f){g.save();g.clip();f();g.restore()}
  function mask(P,fn){g.save();g.clip(P);fn();g.restore()}
  function txt(str,x,y,size,opt={}){
    const {a=0,c=ink,font='Avenox Kinetik',wt=font=='Avenox Kinetik'?400:850,width=790,tracking=0,outline=0,stroke=ink,
      align='center',shadow=0,shade=ink,skew=0}=opt;
    g.save();g.translate(x,y);g.rotate(a);g.transform(1,0,skew,1,0,0);
    g.font=wt+' '+size+'px "'+font+'"';g.textAlign=align;g.letterSpacing=tracking+'px';
    let m=g.measureText(str), f=min(1,width/max(1,m.width));
    g.scale(f,1);g.lineJoin='round';
    if(shadow) {g.fillStyle=shade;g.fillText(str,shadow*.64,shadow);if(outline){g.strokeStyle=shade;g.lineWidth=outline;g.strokeText(str,shadow*.64,shadow)}}
    if(outline){g.strokeStyle=stroke;g.lineWidth=outline;g.strokeText(str,0,0)}
    g.fillStyle=c;g.fillText(str,0,0);g.restore();
  }
  const word=(str,x,y,size,opt={})=>txt(str,x,y,size,{font:'Schibsted Grotesk',wt:850,...opt});
  function flash(x,y,s,f=milk,r=0,b=6){at(x,y,()=>shape('M0 -53 Q4 -6 40 0 Q4 5 0 53 Q-4 6 -40 0 Q-4 -3 0 -53Z',f,ink,b),r,s)}
  const patterns={};
  function tram(color,step=14,size=2.8){
    const code=[color,step,size].join('/');
    if(!patterns[code]){let can=document.createElement('canvas');can.width=can.height=step*2;let a=can.getContext('2d');a.fillStyle=color;
      for(let x of [.5,1.5]){a.beginPath();a.arc(x*step,x*step,size,0,tau);a.fill()}
      patterns[code]=g.createPattern(can,'repeat')}
    return patterns[code]
  }
  function back(col){rect(-220,-250,1520,2470,col)}
  function fan(x,y,n,rot,col,r=1900,width=.46){
    at(x,y,()=>{for(let i=0;i<n;i++){const a=rot+i*tau/n,h=a+tau/n*width;
      path([[0,0],[r*cos(a),r*sin(a)],[r*cos(h),r*sin(h)]],col)}});
  }
  function rings(x,y,t,col){for(let i=0;i<9;i++)dot(x,y,((t*42+1800)%165)+165*i,null,col,74)}
  function diamond(x,y,u,v,c){path([[x-u,y],[x,y-v],[x+u,y],[x,y+v]],c)}
  function decor(i,t){
    back(grounds[i]);
    if(i===0)fan(513,937,19,.04*t,accents[0],1800,.37);
    if(i===1)rings(500,880,t,accents[i]);
    if(i===2){
      for(let j=-5;j<19;j++){let x=85*j;
        for(let k=-1;k<8;k++){
          let y=340*k+(t*333+AVX.hash(j,34)*310)%340;
          line([[x-y*.14,y],[x-y*.14-25,y+160]],accents[i],11)
        }}
      for(let j=-1;j<=8;j++)ellipse(155*j,1490+25*sin(2*t+j),155,105,accents[i]);
      rect(-50,1490,1230,580,accents[i]);
    }
    if(i===3){
      at(504,927,()=>{for(let j=0;j<14;j++){let r=j*tau/14+.19*t;
        ellipse(cos(r)*664,sin(r)*664,680,141,accents[i],null,0,r)}})
    }
    rect(-100,-100,1420,2200,tram('#30223022',11,2.4));
  }
  function scrollWave(t,x,y,w,h,color,bars=100,offset=0,duration=1.3){
    const u=w/bars;
    for(let j=0;j<bars;j++){
      const e=env(t+offset+duration*(j/bars-.5));
      const a=3+h*(.03+.97*e)*(.65+.35*sin(j*.75)**2);
      rect(x-w/2+j*u,y-a,u*.63,2*a,color,u*.31);
    }
  }
  function logo(name,x,y,size){
    const im=document.getElementById(name),q=im.naturalHeight/im.naturalWidth;
    g.drawImage(im,x-size/2,y-size*q/2,size,size*q)
  }
  function wipe(t,start,next,draw,color=milk){
    if(t<start){draw();return}
    const q=smooth(t,start,.34);
    if(q>=1){next();return}
    draw();
    const X=-500+q*2320;
    for(let j=2;j>=0;j--){
      const x=X+j*58;
      path([[-100,-40],[x+270,-40],[x-270,1960],[-100,1960]],j===2?ink:j===1?color:ink);
    }
    clip(next)
  }
  Object.assign(F,{ink,milk,white,peach,red,gold,blue,green,rose,paints,shades,grounds,accents,tau,bind,clamp,p,mix,smooth,out,pop,bell,beat,env,box,at,alpha,paint,rect,ellipse,dot,shape,path,line,clip,mask,txt,word,flash,tram,back,fan,rings,diamond,decor,scrollWave,logo,wipe});
})(window.Film);
