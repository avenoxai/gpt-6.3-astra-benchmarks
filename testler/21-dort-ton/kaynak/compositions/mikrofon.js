// Soru dört kez aynı mikrofona düşer. İlk sözcükten önceki nefes ve gülüş korunur.
(function(F){
 const {ink,milk,white,peach,red,gold,blue,green,rose,paints,shades,tau,clamp,p,mix,smooth,out,pop,bell,beat,env,
  box,at,alpha,rect,ellipse,dot,shape,path,line,clip,mask,txt,word,flash,tram,back,fan,rings,decor,scrollWave,actor,wipe}=F;
 const {sin,cos,PI,abs,max,min}=Math;
 function mic(x,y,r,k,t){
   at(x,y,()=>{
     // Choke, chrome ribs, mounting yoke, grille and spring arm.
     line([[0,110],[0,820]],ink,42);line([[0,116],[0,820]],'#a4b4bc',21);line([[-6,116],[-6,820]],milk,6);
     rect(-26,119,52,75,ink,9);rect(-17,133,34,16,milk,5);
     shape('M-114 5 V53 Q-104 137 0 137 Q103 134 114 55 V4',null,ink,37);
     shape('M-114 5 V53 Q-104 137 0 137 Q103 134 114 55 V4',null,'#c8d4d5',14);
     for(let s of [-1,1]){dot(s*105,-4,25,milk,ink,8);dot(s*105,-4,8,ink)}
     at(0,-16,()=>{
       rect(-91,-157,182,255,'#a9bbc6',77,ink,11);
       rect(-79,-150,139,213,milk,61);
       rect(-73,-130,148,205,ink,50);
       rect(-63,-123,121,190,tram('#ffe9c67a',6,1.8),44);
       for(let j=-3;j<=2;j++){
         let w=87-(j===-3?8:0);
         rect(-w,-26+26*j,w*2,12,'#b4c5c4',6);
         rect(-w+4,-26+26*j,w+20,8,milk,4)
       }
       rect(-14,-143,28,224,milk,10,ink,5);
       dot(0,28,24,gold,ink,7);dot(0,28,10,red);
       shape('M-44 -137 Q-17 -154 21 -146',null,white,7)
     },-.03+.048*k)
   },r,.96)
 }
 function question(i,t,u,k){
   const hit=[.80,3.14,5.40,8.61][i], thump=beat(t,hit-.06,.23);
   const spin=[-.046,.048,-.032,-.056][i];
   const scale=1+thump*.035;
   const q=[['BUNU SEN Mİ','YAPTIN?'],['Bunu sen mi','yaptın?'],['Bunu sen mi','yaptın?'],['Bunu sen mi','yaptın?']][i];
   const cl=i===2?'#172f5a':ink;
   at(507,[462,447,468,447][i],()=>{
     if(i===0){
       txt(q[0],0,-55,137,{width:742,skew:-.08});
       txt(q[1],-4,154,226,{width:755,skew:-.08,c:milk,stroke:ink,outline:18,shadow:13});
     } else if(i===1){
       word(q[0],0,-57,118,{wt:900,width:739,tracking:-3});
       txt(q[1],0,122,204,{font:'Fraunces',wt:900,tracking:-8,width:737,c:milk,outline:16,shadow:14});
     } else if(i===2) {
       txt(q[0],0,-38,114,{font:'Fraunces',wt:700,c:cl,width:741,tracking:-3});
       txt(q[1],0,133,189,{c:cl,font:'Fraunces',wt:900,width:674,tracking:-7});
     } else {
       word(q[0],0,-51,120,{wt:900,width:729,tracking:-5});
       txt(q[1],0,121,200,{font:'Fraunces',wt:900,c:milk,tracking:-8,width:730,outline:17,shadow:12,skew:-.12});
     }
   },spin,scale);
 }
 function utter(i,t){
   const a=[0,2.35,4.63,7.05][i],u=t-a;
   const env0=env(t),v=env(t-.052), hit=[.86,3.38,5.57,8.93][i];
   const energy=bell(t,hit,.24), k=clamp(v+energy*.34);
   const talk=env0*.81+env(t+.04)*.25;
   const laugh=bell(t,7.38,.1)+bell(t,7.64,.083)+bell(t,7.91,.1);
   decor(i,t);
   const xx=504+[-12+12*sin(u*26)*k,26*sin(3*u),-22,39*sin(u*5)][i];
   const yy=[1039-16*v-12*energy,1068-37*energy-15*k,915+106*smooth(u,.42,1.14),1053-33*abs(sin(u*5))-55*laugh-10*v][i];
   const sc=[.956+.054*energy,.971+.02*energy,1-.084*smooth(u,.35,1.5),.96+.064*laugh][i];
   const lean=[-.06+.04*sin(16*u)*k,.08-.19*energy,.04+.1*smooth(u,.3,1.25),sin(u*6)*.095][i];
   const squash=[-.059+.1*k,.12*energy-.04*bell(t,3.04,.1),-.086*smooth(u,.4,1.5),.124*laugh+.035*sin(u*11)][i];
   const tide=env(t-.09);
   // Tape runs along the bottom as a decorative sound trace.
   at(510,1572,()=>{
     rect(-880,-28,1760,510,ink);
     for(let n=-10;n<=10;n++){let x=n*95-((t*75)%95);rect(x,-10,45,16,milk,4)}
     scrollWave(t,0,145,1500,109,paints[i],132,0,1.92);
     line([[-900,296],[900,296]],paints[i],4)
   },-.085);
   question(i,t,u,k);
   if(i===0) for(let s of [-1,1])box(xx+395*s,yy-119,0,s,1,()=>{
     path([[-35,-26],[30,-136],[16,-69],[75,-89],[-25,39],[0,-30]],gold,ink,8);
     line([[21,44],[61,25]],ink,9)
   });
   if(i===1)for(let s of [-1,1]) {
     for(let j=0;j<3;j++){let r=(-.75+j*.37)*s;
       at(xx+320*s,yy-175,()=>line([[s*4,0],[s*(48+30*energy),0]],ink,12),r+(j-1)*s*.03)}
     flash(xx+350*s,yy+120,1+.18*sin(t*5+s),milk,.12*s)
   }
   if(i===2)for(let j=0;j<3;j++)F.tear(260-j*50,yy+113+((t*271+130*j)%363),.64);
   if(i===3)for(let j=0;j<9;j++) {
     const X=xx+((j%2)*2-1)*(313+63*sin(2*u+j)),Y=yy-193+((j*244+t*94)%763);
     flash(X,Y,.64+.27*sin(4*t+j),j%2?gold:milk,t*.47+j)
   }
   actor(i,xx,yy,sc,t,{voice:talk,loud:i===3?max(k,laugh):k,lean,squash,hands:true,
     blink:max(bell(t,a+.34,.058),bell(t,a+1.91,.065)),look:.28+.35*sin(2*u)});
   mic(716+8*tide,1348,-.34+.055*tide,k,t);
 }
 function ensemble(t){
   const y=792;
   back(milk);
   at(512,y,()=>{fan(0,0,16,.12*t,'#ffd66b',1840,.32);rect(-1140,-1860,2330,3560,tram('#3624181f',10,2.3))},0);
   // The four panels lock together like the pieces of a single record sleeve.
   const k=smooth(t,11.05,.46);
   for(let i=0;i<4;i++){
     let s=i%2?1:-1, j=i>1?1:-1;
     const dx=510+s*193,dy=mix(872,1029,k)+j*169;
     const z=pop(t,10.08+i*.078,.43), w=1+.11*beat(t,12.84+i*.154,.37);
     const d=1-k;
     const tx=dx+s*(42*d+445*(1-z)),ty=dy+j*(58*d+460*(1-z));
     if(z>0)actor(i,tx,ty,z*(.534+.150*d)*w,t,{lean:s*j*.14+.07*sin(4*t+i),loud:.64,voice:.55+.21*sin(i+t*5),blink:bell(t,10.9+i*.28,.063),look:-s*.85});
   }
   const h=1-smooth(t,11.08,.25);
   if(h>0)at(502,370-(1-h)*225,()=>{txt('BUNU SEN Mİ YAPTIN?',0,0,98,{width:762})},-.03,h);
   if(t>11.27){
     for(let ix of [-1,1]){flash(513+ix*411,1012+sin(3*t)*38,.68,gold,.3);}
   }
 }
 function intro(t){
   F.bind('perde');
   const times=[0,2.35,4.63,7.05,10.10];
   let i=times.findLastIndex(v=>t>=v);
   const act=n=>n===4?ensemble(t):utter(n,t);
   if(i===0||t>times[i]+.34)act(i);
   else wipe(t,times[i],()=>act(i),()=>act(i-1),[red,gold,blue,green,milk][i]);
 }
 Object.assign(F,{mic,intro});
})(window.Film);
