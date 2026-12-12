const fs=require('fs'), {createCanvas,GlobalFonts}=require('../../src/node_modules/@napi-rs/canvas')
const path=require('path');process.chdir(path.resolve(__dirname,'../..'))
GlobalFonts.registerFromPath(path.resolve('02-grafik/Anton-Regular.ttf'),'Impacta')
GlobalFonts.registerFromPath(process.env.HOME+'/Library/Fonts/AvxFraunces-SemiBoldItalic.ttf','EditItalic')
GlobalFonts.registerFromPath(process.env.HOME+'/Library/Fonts/AvxFraunces-Black.ttf','EditBlack')
GlobalFonts.registerFromPath(process.env.HOME+'/Library/Fonts/AvxMono-ExtraBold.ttf','EditMono')
const W=1080,H=1920, bone='#fff1d3',gold='#ffcd32',ink='#19150f',red='#f13a1c'
let c=createCanvas(W,H), g=c.getContext('2d')
function clear(){g.clearRect(0,0,W,H)}
function save(id){fs.writeFileSync('v4/plates/'+id+'.png',c.encodeSync('png')); clear()}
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
const oldgold='#ffd28a', white='#fff8e9'
function fine(t,y,pt=48,tr=10,col=oldgold){tx(t,'Helvetica Neue',pt,540+tr/2,y,col,910,tr,10)}
function small(t,y,pt=47,col=white){tx(t,'EditMono',pt,540,y,col,880,5,15)}
function wash(y,k=.88,d=323){
 let a=g.createLinearGradient(0,y-d,0,y+d)
 a.addColorStop(0,'rgba(6,4,4,0)');a.addColorStop(.44,'rgba(6,4,4,'+k+')');a.addColorStop(.58,'rgba(6,4,4,'+k+')');a.addColorStop(1,'rgba(6,4,4,0)');g.fillStyle=a;g.fillRect(0,y-d,1080,d*2)
}
function tv(line,y=1416,time=false){
 wash(y,.59,300);ita(line,540,y,132,white)
 if(time){small('2014',y+130,52,oldgold)}
}
tv('Hayalim',1364,true); save('hayal')
paint(540,1213,480,123,ink,-.026)
ita('hipotezi',539,1213,110,white,595,0);save('hip')
tv('çözmek.',1456);save('coz')
tv('Ama',1405);save('ama')
wash(1414,.56,281);ita('görürüz',540,1405,162,oldgold);save('gor')
tv('yani.',1405);save('yani')
tv('Ama görürüz.',1430); save('tekrar')
wash(442,.60,309)
fine('12 YIL SONRA',443,80,16,white);save('oniki')
function name(last){
 wash(1450,.72,406)
 fine('L E V E N T',1221,74,12,white)
 if(last)tall('ALPÖGE',533,1453,315,white,846)
}
name(false);save('levent')
name(true);save('isim')
wash(946,.65,496);tx('1859','Times New Roman',318,535,942,white,826,-18,22);save('eski')
wash(1336,.84,484);small('MİLENYUM PROBLEMİ',1104,45,oldgold)
tall('RİEMANN',529,1300,261,white,885)
ita('Hipotezi',545,1536,139,oldgold,827,26);save('rh')
wash(1370,.78,493)
tx('167','Times New Roman',383,529,1314,white,864,-25,16);fine('Y I L',1534,74,13,oldgold);save('yil')
wash(969,.91,470)
fine('İLE BİRLİKTE',1103,59,12,white);save('ile')
wash(1390,.86,543)
small('20 KASIM 2026',1148,53,oldgold)
tall('İSPATI',532,1327,218,white,828,12);ita('yayımladı.',540,1534,157,oldgold,889,20);save('yayin')
wash(1436,.7,378)
ita('Gördük.',532,1430,246,white,842,13)
save('fin')
wash(1400,.82,465);fine('L E V E N T',1152,56,12,white);tall('ALPÖGE',530,1363,317,white,839);ita('Gördük.',536,1590,107,oldgold,825);save('afis')

g.save();g.translate(540,960)
for(let i=0;i<180;i++){
 g.save();g.rotate(Math.PI*i/90);g.strokeStyle=oldgold;g.lineWidth=i%15===0?3:1.2
 g.beginPath();g.moveTo(0,-480);g.lineTo(0,-480+(i%15===0?40:i%5===0?26:13));g.stroke()
 if(i%15===0)tx(String(i/15||12),'Times New Roman',45,0,-400,white,90,1,0)
 g.restore()
}
for(let r of [340,362,434,486,496]){g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.strokeStyle=oldgold;g.lineWidth=1.4;g.stroke()}
g.restore()
save('dial')
wash(936,.74,733);tx('ζ','Times New Roman',884,520,944,white,715,-9,14)
save('zeta')
underline(540,1597,652,oldgold);save('line')
