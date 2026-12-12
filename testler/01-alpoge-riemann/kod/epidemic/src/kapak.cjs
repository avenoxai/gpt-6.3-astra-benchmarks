const fs=require('fs'), {createCanvas,GlobalFonts,loadImage}=require('../../src/node_modules/@napi-rs/canvas');
const dir=process.env.HOME+'/Projects/avenox-kisa-form',out=dir+'/isler/astra-levent-alpoge/kapak/';
GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/Impact.ttf','AVXImpact');
(async()=>{
const [bg,panel,limon]=await Promise.all([dir+'/desenler/desen-2.png',out+'panel.png',dir+'/limon/kesim/dusunen.png'].map(x=>loadImage(x)));
const c=createCanvas(1080,1920),g=c.getContext('2d');
g.drawImage(bg,0,0,1080,1920);
const h=g.createRadialGradient(844,1013,112,735,969,1040);
h.addColorStop(0,'#ee9e1745');h.addColorStop(.47,'#0508164d');h.addColorStop(1,'#02030bcf');g.fillStyle=h;g.fillRect(0,0,1080,1920);
function line(s,y,col,ht){
 g.save();g.translate(540,y);g.textAlign='center';g.font='200px "AVXImpact"';g.textBaseline='alphabetic';
 let m=g.measureText(s);g.scale(942/m.width,ht/m.actualBoundingBoxAscent);g.shadowBlur=28;g.shadowColor='#000000cc';g.shadowOffsetY=11;g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#0d0c11';g.strokeText(s,0,0);g.fillStyle=col;g.fillText(s,0,0);g.restore()
}
line('GPT-6.3 ASTRA',436,'#fffdf3',148);
line('EDİT YAPTI',643,'#F5C518',181);
g.save();g.translate(410,1155);g.rotate(-.052);g.beginPath();g.roundRect(-345,-454,690,908,35);g.shadowBlur=66;g.shadowOffsetY=15;g.shadowColor='#000c';g.fill();g.shadowColor='transparent';g.lineWidth=14;g.strokeStyle='#fff7db';g.stroke();g.clip();g.drawImage(panel,0,162,1080,1421,-345,-454,690,908);g.restore();
g.save();g.translate(855,1240);g.rotate(.097);g.shadowColor='#120d07ac';g.shadowBlur=50;g.shadowOffsetX=-15;g.drawImage(limon,-209,-511,418,1022);g.restore();
fs.writeFileSync(out+'astra-levent-alpoge.jpg',c.encodeSync('jpeg',94));
})()
