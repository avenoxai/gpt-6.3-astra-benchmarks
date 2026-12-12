import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const dir='qa/coast/lift/',font='/System/Library/Fonts/Supplemental/Arial Bold.ttf'
const bg='#0c1724',light='#f2e6c9'
const image=(args,dest)=>execFileSync('magick',[...args,'-quality','97',dir+dest])
const label=(s,w,h,sz=19)=>['(','-size',w+'x'+h,'xc:'+bg,'-font',font,'-fill',light,'-gravity','center','-pointsize',String(sz),'-annotate','0',s,')']
const heads=['Özgün','I    Tek yükseklik','II    Köşke duyarlı']
const heading=['(',...heads.flatMap(h=>label(h,480,49,20)),'+append',')']
const strip=(base,crop)=>['(',...[0,1,2].flatMap(mode=>['(',dir+base+mode+'.png','-gravity','NorthWest','-crop',crop,'+repage','-resize','480x270!','-shave','1x1','-bordercolor',bg,'-border','1x1',')']),'+append',')']
const proof=(base,txt,crop)=>[...label(txt,1440,36,16),...strip(base,crop)]
image([...heading,
 ...proof('DB','B  /  Takip','208x117+292+117'),
 ...proof('KB','B  /  Köşk','304x171+226+114'),
 ...proof('KN','N  /  Köşk','304x171+253+114'),
 ...proof('DR','R  /  Takip','208x117+316+123'),
 '-background',bg,'-append'],'close.jpg')
if(process.argv.includes('--close'))process.exit(0)
for(let i=0;i<25;i++){
 const tick=i*10, k=Math.floor(i/2)*20
 const follow='DB'+String(tick).padStart(3,'0'), cabin='KB'+String(k).padStart(3,'0')
 const at=tick=>(.4+tick/60).toFixed(2).replace('.',',')+' s'
 const stamp=String(i).padStart(2,'0')
 image([...heading,
  ...proof(follow,'Takip   /   Düdükten sonra '+at(tick),'208x117+218+95'),
  ...proof(cabin,'Köşk   /   Düdükten sonra '+at(k),'256x144+181+106'),
  ...label('Takip 6 kare/sn    •    Köşk 3 kare/sn    •    672 × 378 görüntüden kesit',1440,35,15),
  '-background',bg,'-append'], 'strip'+stamp+'.png')
}
execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','6','-i',dir+'strip%02d.png','-an','-c:v','libx264','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',dir+'pulse-lift.mp4'])
const moments=[4,8,12,16,20]
image([...moments.flatMap(t=>['(',dir+'strip'+String(t).padStart(2,'0')+'.png','-resize','800x',')']),'-append'],'pulse-lift.jpg')
