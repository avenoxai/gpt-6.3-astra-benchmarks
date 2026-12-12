// Renkli oyuncular kâğıda aynı mürekkeple basılır. Kâğıdı okuyan göz plağın merkezine dönüşür.
(function(F){
 const {ink,milk,white,peach,red,gold,blue,green,rose,paints,shades,tau,clamp,p,mix,smooth,out,pop,bell,beat,env,
  box,at,alpha,rect,ellipse,dot,shape,path,line,clip,mask,txt,word,flash,tram,back,fan,rings,decor,scrollWave,logo,actor,wipe}=F;
 const {sin,cos,PI,abs,max,min,floor}=Math;
 function screw(x,y,r=0,d=1){at(x,y,()=>{dot(0,0,14,milk,ink,6);line([[-6,6],[6,-6]],ink,4)},r,d)}
 function roll(x,y,r,t,c=white){
    at(x,y,()=>{
      dot(0,0,100,ink,ink,10);dot(0,0,87,c);dot(0,0,27,ink);dot(0,0,11,milk);
      for(let j=0;j<6;j++){
        at(0,0,()=>{ellipse(0,-57,16,18,ink);line([[0,-86],[0,-76]],ink,4)},j*PI/3)
      }
    },t,r/100)
 }
 function paper(t){
   back('#8dcac1');
   for(let n=-6;n<12;n++){
     const a=n*218-((t*73)%218);
     line([[a,-90],[a-800,2140]],'#75b6ae',86)
   }
   rect(-100,-100,1380,2250,tram('#3d332522',12,2.5));
   // Feed rollers taper the cutouts into the slot, in their order around the microphone.
   for(let i=0;i<4;i++){
     let travel=smooth(t,14.29+.186*i,.49);
     let x=mix(210+i*195,367+i*86,travel);
     let y=mix(400-33*cos(i*1.3),678,travel);
     let size=.30+.04*sin(t*6+i)-.18*travel;
     if(travel<1)actor(i,x,y,size,t,{loud:.7,lean:.15*sin(t*8+i),voice:.62,look:1});
   }
   const feed=[14.8,15.14,15.52,15.93].map(a=>out(t,a,.32));
   const amount=feed.reduce((a,b)=>a+b,0);
   at(508,576+sin(t*54)*beat(t,14.42,.36)*4,()=>{
     const w=395,rollY=104;
     line([[-302,0],[-302,385],[-249,380]],ink,55);
     line([[319,0],[319,385],[249,380]],ink,55);
     rect(-354,-63,708,226,ink,48);
     rect(-388,-35,776,309,'#cd5c3f',48,ink,12);
     rect(-388,-57,776,269,'#ff864e',48,ink,12);
     rect(-367,-33,730,179,'#ffb168',34);
     for(let z of [-1,1]){
       screw(z*338,-9);screw(z*334,164);
       for(let j=0;j<3;j++)rect(z*316-22,41+j*27,46,12,ink,7)
     }
     rect(-243,-22,486,129,milk,23,ink,9);
     word('Whisper',0,71,83,{tracking:-3});
     rect(-308,121,616,73,ink,37);
     // Continuous pin-feed receipt. The first impression stays at its bottom edge.
     at(0,162,()=>{
       const h=37+121*amount;
       let rip=[];
       for(let j=0;j<31;j++)rip.push([278-j*(556/30),h+(j%2)*16]);
       path([[-278,0],[278,0],...rip],white,ink,8);
       clip(()=>{
         for(let z of [-1,1]){
           for(let i=0;i<12;i++)dot(252*z,h-30-i*49,8,ink);
           line([[z*224,0],[z*224,h+14]],'#dbbc96',3)
         }
         for(let i=0;i<4;i++){
           const top=h-(i+1)*121;
           line([[-215,top],[215,top]],'#dcbf9c',3);
           word('Bunu sen mi yaptın?',0,top+77,44,{width:417,wt:800,tracking:-1.65});
         }
         rect(-279,0,558,24,'#291c2240')
       })
     });
     for(let z of [-1,1]){
       roll(z*357,217,51,amount*z*1.37+sin(t*2)*.07,gold);
       if(amount>3.9)for(let j=0;j<3;j++)at(z*338,381,()=>line([[0,0],[z*51,0]],ink,9),(j-1)*z*.72)
     }
   },-.036);
   // Four narrow ribbons continue behind the apparatus.
   for(let j=0;j<4;j++)at(0,0,()=>{
     const a=1348+j*73;
     shape('M-180 '+a+' Q280 '+(a+284)+' 637 '+(a+127)+' T1310 '+(a+54),null,ink,78);
     shape('M-180 '+a+' Q280 '+(a+284)+' 637 '+(a+127)+' T1310 '+(a+54),null,paints[j],64)
   });
 }
 function eye(t){
   back('#f6d7a9');
   rings(504,817,t,'#edc190');
   rect(-80,-80,1260,2110,tram('#3030301e',12,2.4));
   for(let j=0;j<2;j++)at(504,1540+j*214,()=>{
      rect(-860,-91,1720,192,ink);
      for(let i=-3;i<5;i++)rect(i*350-((t*158)%350),-67,322,144,'#e8ac7e',14);
      for(let i=-9;i<12;i++){const x=i*86-(t*125)%86;rect(x,-83,41,11,milk,3);rect(x,83,41,11,milk,3)}
   },-.14);
   const reveal=smooth(t,17.06,.45), examine=smooth(t,18.36,.63), ask=smooth(t,19.10,.3);
   const small=smooth(t,20.74,.30),center=504;
   const yaw=-1+2*examine-2*smooth(t,19.16,.32)+2*smooth(t,19.94,.31)-smooth(t,20.82,.27);
   const blink=max(bell(t,18.16,.062),bell(t,19.18,.052),bell(t,20.84,.081));
   const y=817-78*ask+78*small;
   at(507,406,()=>{
      logo('claude',-211,-36,123);
      txt('Claude',66,0,113,{font:'Fraunces',wt:800,tracking:-4,width:388})
   },-.025,pop(t,16.86,.39));
   const lower=1128;
   const zoom=1-.20*ask+.2*small;
   // One graphic eye, separate iris and a scanning highlight on the sentence.
   at(center,y,()=>{
     const lid=(.8+.2*reveal)*(1-.96*blink);
     box(0,0,0,1,lid,()=>{
       const form='M-376 1 Q-44 -413 376 1 Q33 413 -376 1Z';
       at(0,17,()=>shape(form,ink,ink,17));
       const cut=shape(form,white,ink,17);
       mask(cut,()=>{
          shape('M-388 5 Q-61 -316 384 9 L369 -234 L-383 -269Z','#e6d4ba',null);
          at(yaw*124*reveal,32-32*small,()=>{
            dot(0,0,154,'#ef784a',ink,13);dot(0,0,138,tram('#26190b61',8,1.9));
            dot(0,0,108,ink);
            if(small<.99){dot(-39,-39,28,white);dot(38,17,12,white)}
            if(small>.04)txt('?',-3,66,153,{c:milk,width:110})
          })
       });shape(form,null,ink,16)
     });
     for(let i=-3;i<=3;i++){
       const a=PI/2+i*.29,u=cos(a),v=-sin(a);
       line([[u*351,v*243*lid],[u*413,v*(243*lid+53+22*small)]],ink,13)
     }
   },.016*sin(t*3),zoom);
   if(ask<1)at(506,lower+50+ask*395,()=>{
      rect(-400,-62,800,136,ink,9);rect(-405,-77,800,136,white,9,ink,8);
      const c=[-360,-166,-19,94,358]; const n=Math.min(3,Math.floor(examine*4));
      if(t>18.29)rect(c[n],-57,c[n+1]-c[n],90,gold,6);
      word('Bunu sen mi yaptın?',-7,14,77,{width:728,tracking:-3});
   },-.036,1-ask*.34);
   if(ask>.005){
      for(let j of [0,1]){
        let atime=j?20.03:19.28,n=pop(t,atime,.26);
        if(n<.005)continue;
        const i=j?3:0,x=j?710:304;
        at(x,1098+96*small,()=>{
          actor(i,0,-21,.423,t,{voice:.75,loud:.92,lean:.14*sin(t*8),look:j?-1:1});
          word(j?'Gülüyor muyum?':'Kızgın mıyım?',0,163,45,{width:377,tracking:-1.3});
        },0,n*(1-small*.29))
      }
   }
   if(small>0)for(let j of [-1,1]){
     at(504+j*335,555+14*sin(4*t+j),()=>txt('?',0,0,156,{c:gold,outline:12,shadow:9}),j*.25,small)
   }
 }
 function print(t){
   F.bind('baski');
   const enter=smooth(t,13.95,.33);
   at(0,(1-enter)*2070,()=>{
     if(t<16.75)paper(t);
     else if(t>=17.15)eye(t);
     else{
       paper(t);
       const r=8+smooth(t,16.75,.4)*1420;
       dot(508,738,r,milk,ink,24);clip(()=>eye(t))
     }
   })
 }
 function vinyl(t){
    const tt=t-22.55;
    back('#534ba6');
    fan(508,869,17,-.055*tt,'#675ccb',1820,.26);
    rect(-80,-60,1250,2100,tram('#201b3e43',13,2.23));
    for(let i=0;i<4;i++){
      const x=160+230*i, tones=[[.5,1.23],[2.68,1.41],[5.05,1.25],[7.21,2.2]][i];
      scrollWave(tones[0]+tones[1]*.5,x,1494+sin(t*4+i)*12,215,135,paints[i],27,0,tones[1]);
    }
    const arm=out(t,23.16,.77);
    const complete=smooth(t,24.60,.55);
    const glow=env(t);
    const h=pop(t,22.91,.4);
    at(504,451,()=>txt('Gemini Neon',0,0,137,{width:733,c:milk,shadow:10,outline:10}),-.048,h);
    const dx=505,dy=866;
    at(dx,dy,()=>{
      dot(12,24,374,ink,ink,12);
      dot(0,0,370,'#312e42',ink,12);dot(0,0,357,null,'#aca1da',3);
      for(let k=0;k<18;k++)dot(0,0,159+10.5*k,null,(k%4===0?'#68637c':'#454256'),k%4===0?3:2);
      for(let j=0;j<2;j++)at(0,0,()=>{
        for(let i=0;i<3;i++){
          const r=-.56+i*.17;
          path([[cos(r)*150,sin(r)*150],[cos(r)*350,sin(r)*350],[cos(r+.12)*350,sin(r+.12)*350],[cos(r+.12)*150,sin(r+.12)*150]],'#ffffff17');
        }
      },j*PI+.41*tt);
      // Dört özgün dalga, plakta dört farklı renk.
      at(0,0,()=>{
       for(let i=0;i<4;i++){
         const range=[[.53,1.70],[2.73,4.07],[5.1,6.35],[7.24,9.38]][i];
         for(let j=0;j<42;j++){
           const a=-PI/2+(i+.025+j/44)*PI/2;
           const k=env(mix(...range,j/42)),r=218+53*k;
           line([[cos(a)*r,sin(a)*r],[cos(a)*(r+15+k*47),sin(a)*(r+15+k*47)]],paints[i],6)
         }
       }
      },tt*1.76);
      dot(0,0,152,milk,ink,9);
      if(complete<1)at(0,0,()=>logo('gemini',0,0,205),0,1-complete);
      if(complete>.005)at(0,0,()=>txt('4/4',0,57,139,{width:232}),-.05,complete);
      for(let i=0;i<4;i++){
        const a=-PI*.75+i*PI/2, q=pop(t,24.48+i*.126,.31);
        if(q>0)actor(i,370*cos(a),370*sin(a),.288*q,t,{voice:.74,loud:.8,lean:-.16*sin(a)})
      }
    },0,.96+.06*smooth(t,22.86,2.5));
    at(947,497,()=>{
      shape('M0 0 L-40 277 L-82 334',null,ink,46);
      shape('M0 0 L-40 277 L-82 334',null,milk,24);
      at(-87,338,()=>{rect(-30,-48,60,111,red,10,ink,9);rect(-23,24,46,20,milk,3)},.67);
      dot(0,0,49,gold,ink,9);screw(0,0);
    },-.73+arm*1.02);
    for(let j of [-1,1])flash(514+j*412,1141,1+.22*sin(t*4+j),milk,.44*j)
 }
 function record(t){
    F.bind('ses');
    const id=F.takes.findLastIndex(a=>a<=t+1e-5);
    if(id<0){vinyl(t);return}
    const v=t-F.takes[id],q=out(v,0,.18);
    decor(id,t+1.32);
    const amp=env(t);
    at(511,486,()=>txt(F.headNames[id],0,0,185,{width:752,c:milk,shadow:14,outline:19}),-.052,1.04-.04*q);
    actor(id,507,938,.94+.12*(1-q)+.055*amp,t,{voice:.1+.96*amp,loud:.88,hands:true,lean:(id%2?1:-1)*(.05+.12*(1-q))});
    at(510,1540,()=>{
      rect(-770,-97,1540,710,ink);
      scrollWave(t,0,45,1240,98,paints[id],95);
    },-.08)
 }
 Object.assign(F,{screw,roll,print,record});
})(window.Film);
