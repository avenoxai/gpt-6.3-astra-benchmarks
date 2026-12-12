// Dikey kitin gerçek kurgu şeridi içinde, film penceresini ve bant renklerini sese bağla.
(function(F){
 const {ink,milk,white,peach,red,gold,blue,green,rose,paints,shades,grounds,tau,clamp,p,mix,smooth,out,pop,bell,beat,env,
  box,at,alpha,rect,ellipse,dot,shape,path,line,clip,mask,txt,word,flash,tram,back,fan,rings,decor,scrollWave,logo,actor,wipe,roll}=F;
 const {sin,cos,PI,abs,max,min,floor}=Math;
 function holes(x,w,y,c,dx=86){for(let j=-1;j<w/dx+1;j++)rect(x+dx*j,y,dx*.62,dx*.25,c,5)}
 function border(t,y,a,forward){
    at(520,y,()=>{
      rect(-1140,-177,2280,354,ink);
      const d=forward*t*260;
      for(let z of [-1,1])holes(-1040+(d%86),2280,z*141-9,milk);
      for(let j=-4;j<5;j++){
        const m=((j+5)%4);
        const X=325*j+d%325;
        rect(X-152,-110,304,220,t<33.46?'#86858b':paints[m],6);
        if(t<33.46)for(let i=-1;i<=1;i++)rect(X-100,-6+i*40,200-44*(i===1),12,'#4e4e55',6);
        else scrollWave(t,X,0,257,86,ink,25,.57*j,.53)
      }
    },a)
 }
 function monitor(t){
    F.bind('monitor');
    
    const full=smooth(t,33.46,.77);
    const reel=t<30.12?0:t<30.83?1:t<31.5?2:3;
    rect(0,0,1250,704,'#cccad0');
    rect(0,0,1250,704,tram('#130e1c36',11,2));
    for(let u=0;u<2;u++) {
      if(u) {
        if(full===0)break;
        F.g.save();F.g.beginPath();F.g.arc(625,345,full*798,0,tau);F.g.clip();
        rect(0,0,1250,704,gold);
        fan(626,338,16,t*.09,'#ffed95',987,.34);
      }
      if(!u||full>.03){
        for(let i=0;i<4;i++){
          const h=pop(t,28.23+.24*i,.37);
          const k=sin(t*5+i*1.3);
          const jump=u?(40*k-105*beat(t,33.58+.1*i,.44)):0;
          const z=u?.47:.435,dx=169+i*301;
          actor(u?i:3,dx,271+jump,z*h,t,{mono:!u,react:u,loud:.95,voice:.2+.7*env(t-.1*i),lean:u?k*.18:0,blink:bell(t,30.93+i*.098,.07),look:sin(t+i)});
          if(!u&&reel===i){
            const x=dx-126,y=43;
            for(let j of [1,-1])for(let a of [1,-1]){
              const X=dx+144*j,Y=263+154*a;
              line([[X-j*38,Y],[X,Y],[X,Y-a*35]],ink,8)
            }
          }
        }
        if(u){
          scrollWave(t,625,563,1171,94,ink,83,.04,1.3);
          line([[625,455],[625,669]],red,9)
        }else{
          rect(-10,482,1270,150,white);
          word('Bunu sen mi yaptın?',625,592,114,{width:1088,tracking:-4,wt:880})
        }
      }
      if(u)F.g.restore()
    }
 }
 function edit(t){
    F.bind('zemin'); const q=smooth(t,33.45,.65);
    back('#b9b7ba');rect(0,0,1080,1920,tram('#05050530',12,2.8));
    if(q>0){
      dot(527,819,q*1430,green);clip(()=>{
        fan(524,851,16,.15*t,'#b5ec80',1710,.38);
        rect(0,0,1080,1920,tram('#3028271f',12,2.2))
      })
    }
    border(t,1726,-.13,-1);border(t,-56,.18,1);
    const intro=1-smooth(t,29.59,.22), c=pop(t,29.74,.35)*(1-smooth(t,33.27,.17)),d=pop(t,33.43,.34)*(1-smooth(t,34.86,.18));
    if(intro>0)at(504,473,()=>{
      txt('KURGU MASASI',0,0,149,{c:milk,width:756,outline:14,shadow:11})
    },-.043,intro);
    if(c>0)at(501,481,()=>{
      rect(-389,-140,778,176,ink,33);rect(-397,-151,778,176,milk,32,ink,9);
      logo('claude',-294,-65,112);
      txt('Sadece metin',52,-14,105,{width:531})
    },-.031,c);
    if(d>0)at(505,473,()=>{
      txt('SES + DUYGU',0,0,145,{width:746,c:milk,shadow:12,outline:15})
    },-.046,d);
    if(q>0)for(let i=0;i<9;i++){
      const a=i*2.399, u=t-33.38;
      const x=501+cos(a)*(430+97*q)+sin(u*4)*32, y=913+sin(a)*576;
      if((y>560 && y<1300)||x<80||x>926)flash(x,y,q*.82,milk,u+i);
    }
    if(t>=34.74){
      let k=pop(t,35.04,.25);
      at(493,460,()=>{word('Başka?',0,2,154,{font:'Caveat',wt:700});shape('M-120 22 Q-20 10 120 18',null,ink,7)},-.07,k)
    }
    monitor(t)
 }
 Object.assign(F,{edit,border,holes})
})(window.Film);
