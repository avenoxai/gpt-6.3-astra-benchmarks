// Son ses vurguları. Klaket ve makas yalnızca resimdir. Ses bandına hiçbir şey eklenmez.
(function(F){
 const {ink,milk,white,peach,red,gold,blue,green,rose,paints,shades,grounds,tau,clamp,p,mix,smooth,out,pop,bell,beat,env,
  box,at,alpha,rect,ellipse,dot,shape,path,line,clip,mask,txt,word,flash,tram,back,fan,rings,decor,scrollWave,
  actor,wipe,roll,screw,glove,holes}=F;
 const {sin,cos,PI,abs,max,min,floor}=Math;
 function slate(t){
   const hit=38.18, r=beat(t,hit,.24), q=out(t,36.07,.36);
   back('#ffc441');
   fan(516,904,20,t*.049,'#ffde76',1800,.49);
   rect(0,0,1080,1920,tram('#241a2b22',11,2.4));
   for(let i=0;i<8;i++){
     const a=PI/4*i+t*.27;
     flash(505+493*cos(a),828+662*sin(a),.88+.38*sin(t*6+i),milk,a,.5)
   }
   // The star leans over the lip and follows the closing arm.
   const opening=out(t,36.31,.59)*(1-p(t,38.025,.155)**2)+.17*beat(t,38.18,.15);
   const reveal=pop(t,36.38,.48)*(1-smooth(t,37.87,.24));
   if(reveal>0) actor(1,303,773-reveal*254,.61*reveal,t,{lean:-.29,loud:.7,voice:.48+.52*env(t),look:1,hands:true});
   if(t>=38.08){
     const j=pop(t,38.13,.20);
     for(let m=0;m<22;m++){let a=m*tau/22-.4;
       const d=670+103*sin(m*413);
       at(508,805,()=>path([[310,0],[410,-29],[d*j,7],[390,34]],milk,ink,8),a,j)
     }
   }
   at(511,865+449*(1-q)+14*r,()=>{
     rect(-364,-56,740,472,ink,26);
     rect(-374,-65,740,457,'#31313a',21,ink,11);
     rect(-350,-39,692,296,ink,9);
     const bars=(s)=>{
       rect(0,-45,744,95,ink,9,ink,8);
       clip(()=>{
         for(let j=-1;j<7;j++){const X=138*j;path([[X-40*s,-50],[X+32-40*s,-50],[X+32+39*s,54],[X+39*s,54]],milk)}
       })
     };
     at(-375,-78,()=>bars(-1));
     at(-375,-177,()=>{bars(1);screw(45,0,-.17)},-.419*opening);
     at(-340,-128,()=>{
       path([[-30,-60],[27,-60],[55,4],[54,75],[-29,75]],'#a4b6c2',ink,9);
       screw(1,-24);screw(19,41)
     });
     if(t<37.92){
       const z=1-smooth(t,37.82,.1);
       at(0,99,()=>scrollWave(t,0,5,631,115,gold,56,0,1.70),0,z)
     } else {
       const z=pop(t,37.89,.25);
       at(-5,53,()=>txt('SES',0,29,105,{c:milk}),0,z);
       at(-17,185,()=>txt('EFEKTLERİ',0,38,129,{c:gold,width:569}),0,pop(t,38.126,.235))
     }
     line([[-335,277],[331,277]],milk,5);
     for(let j=0;j<4;j++)rect(-332+170*j,300,147,61,paints[j],9);
     if(t>=38.14)glove(373,126,.31,1,'fist',1.1);
   },-.075-.17*(1-q)+.043*r,.99+.057*r);
   at(520,1577,()=>{
     rect(-931,-66,1890,524,ink);
     for(let k=0;k<3;k++)scrollWave(t+.095*k,0,k*126+48,1490,51,paints[(k+1)%4],104);
   },.118)
 }
 function shears(x,y,open,r,sc=1){
   at(x,y,()=>{
     for(let j of [-1,1]){
       box(0,0,j*(.05+open*.43),1,j,()=>{
         shape('M-145 -13 L-86 -22 L44 -20 Q237 -22 286 7 Q239 25 -6 15Z',ink,ink,9);
         shape('M-109 -5 L-96 -10 H172 L237 5 L-110 10Z','#b7ccd3',null);
         shape('M-139 -7 L-212 -47 L-206 -74 L-69 -19 L-93 3Z',red,ink,8);
         ellipse(-205,-69,70,49,red,ink,11,.36);
         ellipse(-205,-69,42,21,milk,ink,8,.36);
       })
     }
     dot(0,0,29,gold,ink,9);screw(0,0,.5,.83)
   },r,sc)
 }
 function strip(t){
   const hit=41.075;
   const blade=out(t,39.19,.56), closed=p(t,40.89,.187)**2;
   const cut=smooth(t,hit,.68);
   const q=out(t,39.13,.5);
   back('#ed92ae');
   at(530,839,()=>{for(let j=-12;j<12;j++){
     let x=j*142-(t*92%142);rect(x,-1500,66,2950,'#ffacc0')}
   },-.5);
   rect(0,0,1080,1920,tram('#201c2729',14,3));
   for(let i of [-1,1]) {
     at(503,842,()=>{
       at(cut*346*i,i*cut*216,()=>{
         const X=i<0?-1990:0;
         rect(X,-237,1990,474,ink);
         clip(()=>{
           for(let s of [-1,1])holes(X-10-(t*204%88),2250,s*199-11,white,88);
           for(let j=0;j<4;j++){
             const n=i<0?(5-j)%4:(j+2)%4;
             let x=(205+406*j)*i;
             rect(x-194,-147,388,296,grounds[n],8);
             actor(n,x,-2,.417+.03*sin(4*t+n),t,{voice:.84,loud:.8,lean:i*.092,look:-i});
           }
           if(cut>0)for(let k=0;k<7;k++)line([[0,-240+k*79],[i*22,-240+k*79]],rose,4)
         })
       },cut*(i>0?.48:-.26))
     },-.11+.52*(1-q))
   }
   // A changing sound trace enters the cut point from the top.
   at(501,843,()=>{
     if(cut<.9){
       line([[0,-1136],[0,1265]],milk,13);
       scrollWave(t,0,-493,751,94,ink,70,0,.87);
       scrollWave(t,0,609,758,95,ink,70,0,.87);
       dot(0,0,32,milk,ink,8)
     }
   },-.11);
   at(504,840,()=>{
     const x=1-smooth(t,41.12,.35);
     if(x>0)shears(-675*(1-blade)-107*(1-closed),-4,1-closed,-.11-.27*(1-blade),x*1.14)
   });
   if(t>hit){
      const z=pop(t,hit,.36);
      at(509,839,()=>{
        path([[0,-392],[88,-237],[282,-294],[263,-92],[392,-13],[208,104],[242,313],[50,239],[-120,354],[-155,178],[-357,194],[-253,19],[-381,-172],[-149,-171],[-147,-365],[-54,-260]],gold,ink,11);
        txt('KES!',-4,80,228,{c:ink,width:482})
      },-.12,z);
   }
 }
 function phones(x,y,r,s){
   at(x,y,()=>{
     shape('M-257 12 C-325 -360 286 -403 258 6',null,ink,57);
     shape('M-257 12 C-325 -360 286 -403 258 6',null,milk,27);
     for(let i of [-1,1])at(i*271,-15,()=>{
       rect(-52,-83,104,196,ink,37,ink,8);rect(-40,-70,80,165,red,28,ink,7);
       rect(-19,-51,38,124,gold,19,ink,6);line([[-8,-27],[-8,24]],milk,6)
     },i*-.125)
   },r,s)
 }
 function company(t){
   const z=out(t,42.29,.52);
   back('#ffdc57');fan(513,948,19,.036*t,'#ffe790',1860,.41);
   rect(-120,-130,1390,2255,tram('#3b2a191f',11,2.6));
   for(let j=0;j<14;j++){
     let angle=tau*j/14;
     flash(503+504*cos(angle),1080+481*sin(angle),(.61+.27*sin(t*4+j))*(j%2?1:.74),milk,.085*t,.9)
   }
   const h=.84+.15*(1-z);
   const xx=504+16*sin(3*t),yy=mix(780,1009,z)+5*sin(4*t);
   const R=-.09+.08*sin(t*2);
   shape('M705 1000 C901 1130 533 1325 895 1557 Q1042 1763 969 2130',null,ink,19);
   at(xx,yy,()=>{
     actor(3,0,0,1,t,{look:-.3,loud:1,voice:mix(.91,.27,z)+.105*sin(4*t),blink:bell(t,44.37,.05),react:.23});
     phones(0,-33,0,1.06)
   },R,h);
   for(let j=0;j<3;j++){
     const s=pop(t,42.37+j*.106,.46);
     const x=246+260*j,y=1250+13*sin(3.5*t+2*j);
     if(s>0)actor(j,x,y+189*(1-s),.418*s,t,{loud:.8,lean:(1-j)*-.18,voice:.5+.21*sin(t*4+j),look:1-j,blink:bell(t,43.55+.19*j,.068)})
   }
   // The same four registration colours close the reel like the tail of a strip.
   at(504,1555,()=>{
     rect(-861,-132,1722,268,ink);
     for(let j of [-1,1])holes(-881+((t*119)%82),1800,j*106-10,milk,82);
     for(let i=-5;i<5;i++)rect(242*i+(120*t)%242,-73,222,146,paints[(12+i)%4],8);
     rect(-882,126,1800,592,ink);
     scrollWave(41.42,0,254,1410,80,milk,120)
   },-.068);
 }
 function ending(t){
   F.bind('final');
   if(t<39.13)slate(t);
   else if(t<39.48)wipe(t,39.13,()=>strip(t),()=>slate(t),gold);
   else if(t<41.91)strip(t);
   else if(t<42.40){
     strip(t);
     dot(504,845,12+smooth(t,41.91,.49)*1370,ink,ink,30);
     clip(()=>company(t));
   } else company(t)
 }
 Object.assign(F,{ending})
})(window.Film);
