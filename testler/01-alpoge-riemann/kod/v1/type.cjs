const fs=require('fs'), {createCanvas,GlobalFonts}=require('@napi-rs/canvas')
const path=require('path');process.chdir(path.resolve(__dirname,'..'))
GlobalFonts.registerFromPath(path.resolve('02-grafik/Anton-Regular.ttf'),'Impacta')
GlobalFonts.registerFromPath(process.env.HOME+'/Library/Fonts/AvxFraunces-SemiBoldItalic.ttf','EditItalic')
GlobalFonts.registerFromPath(process.env.HOME+'/Library/Fonts/AvxFraunces-Black.ttf','EditBlack')
GlobalFonts.registerFromPath(process.env.HOME+'/Library/Fonts/AvxMono-ExtraBold.ttf','EditMono')
const W=1080,H=1920, bone='#fff1d3',gold='#ffcd32',ink='#19150f',red='#f13a1c'
let c=createCanvas(W,H), g=c.getContext('2d')
function clear(){g.clearRect(0,0,W,H)}
function save(id){fs.writeFileSync('01-kurgu/tip/'+id+'.png',c.encodeSync('png')); clear()}
function set(text,font,pt,track=0){g.font=pt+'px "'+font+'"';g.letterSpacing=track+'px';g.textAlign='left';g.textBaseline='alphabetic';return g.measureText(text)}
function tx(text,font,pt,x,y,col,maxWidth,track=0,shadow=0){
 g.save();let m=set(text,font,pt,track);let k=Math.min(1,maxWidth/m.width)
 g.translate(x,y);g.scale(k,k);g.fillStyle=col
 if(shadow){g.shadowBlur=shadow;g.shadowColor='rgba(10,5,1,.84)';g.shadowOffsetY=shadow*.18}
 g.fillText(text,-m.width/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);g.restore()
}
const mon=(text,x,y,size,col=bone,track=3)=>tx(text,'EditMono',size,x,y,col,966,track,3)
const ita=(text,x,y,size,col=bone,width=925,sh=15)=>tx(text,'EditItalic',size,x,y,col,width,-size*.04,sh)
const tall=(text,x,y,size,col=bone,width=955,sh=10)=>tx(text,'Impacta',size,x,y,col,width,-.017*size,sh)
function paint(x,y,w,h,color,a=0,seed=2){
 g.save();g.translate(x,y);g.rotate(a);g.fillStyle=color;g.beginPath()
 const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
 for(let i=0;i<=60;i++){let s=i/60; g.lineTo((s-.5)*w,-h*.5+2.6*rnd()+Math.cos(s*9)*2.3)}
 for(let i=0;i<=19;i++)g.lineTo(w*.5-14*rnd(),h*(i/19-.5))
 for(let i=60;i>=0;i--){let s=i/60;g.lineTo((s-.5)*w,h*.5-2*rnd()+Math.sin(8*s)*1.4)}
 for(let i=19;i>=0;i--)g.lineTo(-w*.5+14*rnd(),h*(i/19-.5))
 g.closePath();g.fill();g.restore()
}
function underline(x,y,w,col){
 g.save();g.translate(x,y);g.scale(w/630,1);g.fillStyle=col
 for(let i=0;i<7;i++){
 g.beginPath();g.moveTo(-320+6*i,i);g.bezierCurveTo(-185,-19-i,94,-42+i,304-i,-21);g.bezierCurveTo(329,-20+i,299,-14,282,-14+i);g.bezierCurveTo(92,-25+i,-85,-14,-302,8+1.35*i);g.fill()
 }
 g.restore()
}
function plate(txt,x,y,w,co=gold,angle=-0.035){
 paint(x,y,w,90,co,angle);g.save();g.translate(x,y);g.rotate(angle);tx(txt,'EditMono',47,0,0,ink,w-65,3);g.restore()
}
function news(t){
 mon('CNN TÜRK   /   2014',540,341,39,bone,4)
 ita(t,540,1390,143, bone,900,11)
}
news('Hayalim'); underline(546,1487,436,gold);save('hayal')
news('çözmek.');save('coz')
news('Ama');save('ama')
news('Ama görürüz');underline(665,1467,431,gold);save('gor')
news('Ama görürüz');underline(665,1444,431,gold);ita('yani.',540,1533,106,gold);save('yani')
paint(540,1172,566,143,ink,-.027);ita('hipotezi',540,1162,107,bone,500,0);save('hip')
tall('12 YIL',540,1196,233,bone,795,26);ita('sonra',540,1361,203,gold,756,15);save('oniki')
function name(x,y){
 tall('ALPÖGE',x,y,356,bone,910,27)
 g.save();g.translate(x-132,y-260);g.rotate(-.09);ita('Levent',0,0,157,gold,711,14);g.restore()
}
name(534,1327);save('isim')
mon('K A S I M',540,748,50,bone,6);tall('1859',535,967,406,bone,884,24);save('eski')
function ri(){
 plate('MİLENYUM PROBLEMİ',528,657,736,gold,-.046)
 tall('RİEMANN',532,920,322,bone,910,14)
 ita('Hipotezi',536,1194,218,gold,907,14)
}
ri();save('rh')
tall('167',532,925,586,bone,900,20);ita('yıl',690,1285,269,gold,610,12);save('yil')
mon('20 KASIM',540,758,69,bone,14);tall('2026',534,1000,399,bone,882,31);underline(584,1234,620,gold);save('yeni')
ita('ile birlikte',537,1108,116,bone,703,14);save('ile')
function pub(){plate('20 KASIM 2026',535,1061,550,gold,-.04);tall('İSPATI',537,1238,249,bone,843,14);ita('yayımladı.',529,1472,170,gold,902,21)}
pub();save('yayin')
function signature(){
 g.save();g.translate(540,1335);g.rotate(-.076);ita('Gördük.',0,0,222,ink,866,0);underline(39,135,634,red);g.restore()
}
signature();save('fin')
g.save();g.translate(540,1338);g.rotate(-.045)
tall('LEVENT ALPÖGE',0,0,176,ink,900,0);g.restore();save('afis')
news('Ama görürüz.'); underline(665,1464,457,gold);save('tekrar')
mon('RİEMANN HİPOTEZİ',540,665,45,bone,5);tall('167 YIL',535,932,394,bone,920,18);ita('sonra',575,1144,185,gold,700);save('ara')
tx('Re(s) = ½','Times New Roman',178,540,1020,bone,844,-3,8);save('half')
c=createCanvas(3520,2050);g=c.getContext('2d')
g.fillStyle='#0e100e';g.fillRect(0,0,c.width,c.height)
let y=75
for(let file of ['Main.lean','Statements.lean']){
 for(let row of fs.readFileSync('materyal/arsiv/'+file,'utf8').split('\n')){
  let x=65
  for(let word of row.split(/(\s+)/)){
    let col=/^(theorem|import|def|∀|→|:=|≠|∃)$/.test(word)?'#fc7045':/Riemann|riemann|^1$|^2$|^0$/.test(word)?'#ffce60':'#ece6d4';
    g.fillStyle=col;let m=set(word,'Menlo',58);g.fillText(word,x,y);x+=m.width
  }
  y+=78
 }
}
save('lean')
// Verbatim text from the Clay Mathematics Institute, 4 December 2026. Editorial resetting only.
c=createCanvas(3200,2000);g=c.getContext('2d')
g.fillStyle='white';g.fillRect(0,0,3200,2000)
const times="Times New Roman"
const size=125,who='Levent Alpöge'
const mw=set(who,times,size).width
const baseline=1024
g.fillStyle='#11100b'
const before='The announcement by '
const lead=set(before,times,size).width
g.fillText(before+who+' on 20 November 2026',1600-mw/2-lead,baseline)
g.fillText('that a proof of the Riemann Hypothesis had been found',150,baseline+159)
g.fillText('and formally verified …',870,baseline+318)
tx('Clay Mathematics Institute',times,78,1600,700,'#211912',2600,-1)
g.fillStyle='#221911';g.fillRect(1150,785,900,3)
console.log({mw});save('clay')
