// Tek bir ağız açıklığından dört ayrı mimik. Çizgi ve hücreler ekrandaki ölçekte yeniden çizilir.
(function(F){
  const {ink,milk,white,peach,red,gold,blue,green,rose,paints,shades,tau,clamp,p,mix,smooth,out,pop,bell,beat,env,
    box,at,alpha,rect,ellipse,dot,shape,path,line,clip,mask,txt,word,flash,tram}=F;
  const {sin,cos,PI,abs,max,min}=Math;
  const forms=[
    'M-193 -161 L-250 -270 L-96 -211 L-67 -315 L27 -208 L132 -296 L138 -195 L272 -243 L215 -107 L311 -74 L241 4 L309 117 L193 112 L202 242 L78 193 L-4 279 L-80 205 L-212 242 L-205 131 L-307 111 L-233 18 L-306 -87 L-188 -89 Z',
    'M -79 -196 Q -16 -365 29 -306 Q 46 -286 103 -180 L 252 -156 Q 336 -141 277 -64 L 176 43 L 207 195 Q 228 298 137 251 L 0 182 L -135 256 Q -228 301 -208 190 L -186 45 L -293 -67 Q -358 -145 -258 -155 L -102 -177 Z',
    'M -24 -294 Q 8 -351 39 -289 C 103 -164 247 -80 244 65 C 241 205 139 274 -5 274 C -160 272 -257 180 -244 55 C -235 -52 -157 -117 -24 -294Z',
    ''
  ].map(d=>new Path2D(d));
  for(let j=0;j<10;j++){
    const a=(j-.5)*tau/10-PI/2,b=a+tau/10;
    const point=(r,z)=>[r*cos(z),r*sin(z)];
    if(!j)forms[3].moveTo(...point(215,a));
    forms[3].bezierCurveTo(...point(331,a-.07),...point(331,b+.07),...point(215,b));
  } forms[3].closePath();
  const headNames=['ÖFKELİ','ŞAŞKIN','ÜZGÜN','NEŞELİ'];
  function skin(i,t,mono){
    const c=mono?'#dad6ce':paints[i],s=mono?'#a8a9ac':shades[i],P=forms[i];
    at(11,17,()=>shape(P,ink,ink,21));
    shape(P,c,ink,14);
    mask(P,()=>{
      shape('M-330 -70 C-223 221 121 282 305 -5 L339 375 H-330Z',s,null);
      shape('M-369 57 C-240 104 31 292 320 -96 V398 H-393Z',tram('#21132644',9,2.2),null);
      if(i===2){
        shape('M-198 -15 C-161 -90 -98 -130 -59 -187',null,'#d9f8ff',16);
        ellipse(-202,15,10,16,'#d9f8ff',null,0,.26)
      } else if(i===3){
        dot(0,0,201,mono?'#dedede':'#affe80',ink,7);
        shape('M-187 -50 Q-137 -173 -39 -180',null,'#fffbbc',9)
      } else if(i===1)shape('M-59 -187 Q-7 -311 9 -276',null,'#fff6a5',13);
      else path([[-227,-220],[-98,-181],[-74,-237],[-16,-172],[-81,-194],[-90,-158]],'#ff9255');
    });shape(P,null,ink,13);
  }
  function eye(x,y,rx,ry,look,t,shut=0,mini=0,mode=0){
    const s=x<0?-1:1, height=ry*(1-shut);
    at(x,y,()=>{
      if(height<8){shape('M-47 11 Q0 -29 47 11',null,ink,14);return}
      ellipse(0,0,rx,height,white,ink,9);
      clip(()=>{
        at(look*rx*.40-s*rx*.18,mode===2?16:-3,()=>{
          const a=rx*(mini?.34:.52),b=ry*(mini?.31:.60);
          ellipse(0,0,a,b,ink);
          dot(-a*.31,-b*.48,a*.26,white);
          if(!mini)path([[a+2,-b*.24],[a*.38,b*.06],[a+3,b*.17]],white)
        });
        if(mode===2){
          shape('M-66 42 Q-23 30 7 44 T62 46 L72 100 L-73 100Z','#73daff',ink,4);
          line([[-36,52],[-20,50]],white,5);
        }
      });
    },mode===2?.14*s:0)
  }
  function blush(x,y,c){
    for(let k=0;k<3;k++)line([[x+12*k,y],[x+12*k+8,y-17]],c,5);
  }
  function mouth(i,v,t,mono){
    const tongue=mono?'#bfbdbb':'#ff7793';
    let m;
    if(i===0){
      const h=25+94*v, w=90+27*v;
      m=shape('M-'+w+' 25 Q-8 -42 '+w+' 14 Q'+(w+13)+' '+(h+21)+' 25 '+h+' Q-12 '+(h-4)+' -73 '+(h+14)+' Q-'+(w+14)+' '+(h+13)+' -'+w+' 25Z',ink,ink,10);
      mask(m,()=>{
        ellipse(20,h+12,76,42,tongue);
        shape('M-150 -41 L162 -39 L122 25 Q45 8 27 19 L13 9 L6 19 Q-34 14 -115 41Z',white,ink,6);
        if(v<.23)shape('M-121 51 Q-64 11 21 31 T130 37 V87 H-135Z',white,ink,6);
      });
    } else if(i===1){
      ellipse(0,30,28+29*v,34+40*v,ink);
      clip(()=>ellipse(2,65+42*v,43,26,tongue));
    } else if(i===2){
      if(v<.10)shape('M-57 44 Q-8 -2 51 35',null,ink,12);
      else{
        const h=27+54*v,w=49+27*v;
        m=shape('M-'+w+' 27 Q 4 -26 '+w+' 25 Q'+(w+21)+' '+(h+28)+' 11 '+h+' Q-'+(w+10)+' '+(h-6)+' -'+w+' 27Z',ink,ink,8);
        mask(m,()=>ellipse(-6,h+12,55,30,tongue))
      }
    } else {
      const h=60+76*v;
      m=shape('M-118 0 Q-12 25 118 -7 C108 '+(h+26)+' -78 '+(h+64)+' -118 0Z',ink,ink,11);
      mask(m,()=>{
        shape('M-130 -28 L140 -27 L112 23 Q-15 63 -124 29Z',white,ink,6);
        ellipse(10,h+14,84,40,tongue)
      });
      shape('M-133 13 Q-125 -7 -109 -10 M103 -16 Q122 -15 129 7',null,ink,8)
    }
  }
  function glove(x,y,rot,side,pose='fist',sc=1){
    box(x,y,rot,side*sc,sc,()=>{
      rect(-39,39,91,38,milk,18,ink,8);
      if(pose==='open'){
        shape('M-37 49 Q-65 26 -93 -24 C-112 -60 -80 -74 -60 -50 L-43 -29 L-67 -109 Q-64 -142 -36 -127 L-13 -62 L-11 -146 Q3 -171 24 -150 L25 -60 L48 -122 Q74 -137 82 -109 L62 -6 Q53 44 33 51Z',white,ink,9);
        shape('M-41 -25 Q-15 -30 -4 7 M-18 19 Q-15 -7 17 -6',null,ink,6)
      }else if(pose==='point'){
        shape('M-41 46 Q-72 18 -66 -11 Q-54 -38 -36 -26 L-32 -144 C-32 -174 13 -182 15 -142 L13 -53 Q39 -64 53 -35 Q90 -12 65 29 L39 51Z',white,ink,9);
        shape('M-49 -23 Q18 -59 7 -9 Q-29 1 -27 19 M37 -32 L36 -12',null,ink,7)
      }else{
        shape('M-54 39 C-89 22 -84 -34 -56 -52 Q-47 -85 -12 -67 Q16 -85 36 -57 Q73 -61 75 -18 Q86 11 52 33 Q32 57 -2 50Z',white,ink,9);
        shape('M-17 -62 L-22 -39 M31 -52 L26 -31 M58 -27 L53 -10 M-66 -22 Q-8 -45 -8 -11 Q-10 2 -29 3 Q1 8 -4 26',null,ink,7)
      }
    })
  }
  function tear(x,y,s){at(x,y,()=>{
    shape('M1 -46 Q12 -22 23 -4 C51 45 -44 49 -26 -1 Z','#8ae0ff',ink,6);
    ellipse(-11,8,5,9,white);
  },0,s)}
  function actor(i,x,y,scale,t,opt={}){
    if(scale<.002)return;
    const {voice=0,loud=0,lean=0,squash=0,blink=0,hands=false,mono=false,look=0,react=1}=opt;
    const k=clamp(voice*1.15),v=clamp(loud),b=clamp(blink);
    const tilt=lean+sin(t*3+i)*.023*react;
    box(x,y,tilt,scale*(1-squash*.62),scale*(1+squash),()=>{
      skin(i,t,mono);
      const move=sin(3*t+i)*4*react;
      at(look*9,move-5*k,()=>{
        if(mono){
          ellipse(-63,-36,17,28*(1-b)+1,ink);ellipse(63,-36,17,28*(1-b)+1,ink);
          line([[-48,62],[48,62]],ink,13)
        }else if(i===0){
          for(let sign of [-1,1])box(0,0,0,sign,1,()=>{
            // The lower contour of the brow is also the top lid.
            const d=shape('M6 -18 L146 -93 Q166 -21 120 11 Q47 57 6 -18Z',white,ink,9);
            mask(d,()=>{ellipse(55,-8+9*v,29,40,ink);dot(46,-14,6,white)});
            shape('M2 -35 Q72 -65 153 -124 L141 -74 L12 -2Z',ink,ink,6);
            shape('M146 8 Q135 20 114 24',null,ink,6);
          });
          at(149,-137,()=>shape('M-25 -12 Q-2 -3 -8 -30 M6 -29 Q3 -10 24 -17 M24 5 Q6 -9 12 16 M-9 18 Q-1 -4 -25 10',null,ink,6),v*.18,.94+.35*v);
          at(0,50,()=>mouth(i,k,t));
        }else if(i===1){
          for(let a of [-1,1]){
            eye(69*a,-39,67,82+14*v,look,t,b,1,i);
            at(76*a,-142-v*35,()=>shape('M-42 -1 Q-2 -28 40 2',null,ink,11),.23*a)
          }
          at(0,63,()=>mouth(i,k,t));
          blush(-150,68,'#ea6940');blush(116,68,'#ea6940')
        }else if(i===2){
          for(let a of [-1,1]){
            eye(78*a,10,57,69,look,t,b,0,i);
            box(a*75,-76,0,a,1,()=>shape('M-48 -30 Q-9 9 39 2',null,ink,13));
          }
          at(0,95,()=>mouth(i,k,t));
          const q=((t*.85+.22)%1+1)%1;
          tear(-104-21*sin(q*PI),79+207*q*q,(1-q**4)*.84);
          tear(111,74+42*abs(sin(3*t)),.48)
        }else{
          const happy=v>.38||b>.3;
          for(let a of [-1,1]){
            if(happy)at(79*a,-42,()=>{shape('M-50 11 Q-1 -69 44 11',null,ink,17)},.14*a);
            else eye(69*a,-54,48,64,look,t,b,0,i);
            ellipse(145*a,26,31,19,'#ff9177',null,0,-.24*a);
            blush(145*a-14,35,'#cc493f');
          }
          at(0,30,()=>mouth(i,k,t));
        }
      });
      if(hands)for(let s of [-1,1]){
        let u=sin(7*t+s)*8*react;
        const hx=[296-19*v,206-18*v,172,287][i]*s;
        const hy=[107-100*v,96-41*v,145,20-98*v][i]+u+((s>0)?12:0);
        const a=[-.29,.3,.3,.49][i]*s;
        shape('M'+s*170+' 105 Q'+s*264+' '+(hy+197)+' '+hx+' '+(hy+36),null,ink,24);
        glove(hx,hy,a,s,i===1||i===3?'open':'fist',i===2?.69:.84)
      }
    });
  }
  Object.assign(F,{headNames,actor,glove,tear});
})(window.Film);
