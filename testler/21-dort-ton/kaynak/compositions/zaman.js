// Tek HyperFrames zaman çizgisi. Tüm saniyeler ses dosyasının başlangıcından ölçülür.
(function(F){
 F.build=function(tl,D){
   const stage=DK.stage('#main',{ground:false,look:'kraft'}), W=DK.words(window.DK_KELIMELER);
   const on=(w,n=1)=>DK.t(W,w,n);
   F.on=on;
   F.takes=['Öfkeli','şaşkın','üzgün','neşeli'].map(s=>on(s));
   const by=id=>document.getElementById(id);
   SX.kur('kelime-vurusu',tl,'#vurgu',{
     kutu:{x:138,y:302,w:737,h:359},pxMin:64,pxMax:151,satirArasi:.18,harfAra:.017,sure:.22,
     vuruslar:[{satirlar:['Cümle aynı','Dört farklı ton'],zaman:[on('cümle'),on('aynı'),on('dört'),on('farklı'),on('ton')],
      vurgu:'Dört',at:{giris:11.29,vurgu:13.18,bitis:14.16}}],at:{giris:11.26,cikis:14.16}});
   const world=SX.kur('iris-gecis',tl,'#iris',{dunya:'gece',merkez:{x:504,y:817},r0:8,sure:.49,
     havuz:false,etiket:null,at:{ac:22.55,cikis:28.05}});
   world.ic.appendChild(by('ses'));
   const desk=SX.kur('kurgu-seridi',tl,'#kurgu',{x:124,y:575,w:758,baslik:'',satir:3,satirH:60,
     renderEtiket:'',sure:null,havuz:false,at:{giris:28.075,doldur:28.46,satirlar:[30.53,33.56],render:[30.82,35.96]}});
   desk.ekran.appendChild(by('monitor'));
   desk.satirlar.forEach((row,i)=>row.clips.forEach((el,j)=>{
     gsap.set(el,{backgroundColor:i===2?F.paints[j%4]:(j%2?'#b8b9bf':'#e2dac9')});
     if(i<2)tl.set(el,{backgroundColor:F.paints[(j+i)%4]},33.46+j*.075+i*.11)
   }));
   AVX.punch(tl,'#perde',.74,{scale:1.045,dur:.14,origin:[506,941],hold:.34});
   AVX.shake(tl,'#perde',.83,{amp:9,dur:.23});
   AVX.punch(tl,'#perde',3.13,{scale:1.047,dur:.39,origin:[504,906],hold:.08});
   AVX.shake(tl,'#kesim',28.36,{axis:'y',amp:9,dur:.21});
   AVX.punch(tl,'#kesim',30.7,{origin:[502,835],scale:1.042,dur:.32,hold:1.03});
   AVX.punch(tl,'#kesim',33.44,{origin:[503,835],scale:1.065,dur:.26,hold:1.3});
   AVX.shots(tl,[['#son',42.5,null]]);
   AVX.pop(tl,'#satir1',42.51,{s0:.7,dur:.35});
   AVX.pop(tl,'#satir2',42.63,{s0:.72,dur:.35});
   AVX.draw(tl,'#cizgi',42.99,.37,{ease:'avx.move'});
   const paint=t=>{
     if(t<14.39)F.intro(t);
     if(t>=13.93 && t<23.1)F.print?.(t);
     if(t>=22.53 && t<28.07)F.record?.(t);
     if(t>=28 && t<36.3)F.edit?.(t);
     if(t>=36.04)F.ending?.(t);
   };
   AVX.pin(tl,paint);
   window.addEventListener('hf-seek',e=>{if(Number.isFinite(e.detail?.time))paint(e.detail.time)});
 };
})(window.Film);
