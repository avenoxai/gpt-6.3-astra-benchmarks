const fs=require('fs')
function gen(name,patch){
 let s=fs.readFileSync('v4/src/'+name,'utf8')
 for(let [a,b] of patch){if(!s.includes(a))throw Error('missing '+a);s=s.replaceAll(a,b)}
 fs.writeFileSync('epidemic/src/'+name,s)
}
const old=fs.readFileSync('v4/docs/planlar.tsv','utf8').trim().split('\n').slice(1).map(x=>Number(x.split('\t')[0]))
gen('edit.swift',[['v4/src/reel.metal','epidemic/src/reel.metal'],['v3/docs/tempo.tsv','epidemic/docs/tempo.tsv'],['v4/ses/pulse.bin','epidemic/ses/pulse.bin'],['let starts=cuts.map','let anchors=[ '+old.join(',')+' ]\nlet starts=cuts.map'],['let prev=starts[n]-1','let prev=anchors[n]-1'],['(realTime-4.7272727)*1.8333333,Float(starts[n])','(realTime>17.65 ? 20+(realTime-17.8181818)*1.5 : (realTime-4.7272727)*1.5),Float(anchors[n])'],['min(64,f-starts[n])','min(64,Int(round(64*pt)))']])
gen('reel.metal',[['float power=smoothstep(0.,.102,t);','float power=1.;'],['float age=U[3].x','float age=t<.80?U[3].x+.11:U[3].x'],['beatNumber>15.86','beatNumber>12.86']])
gen('frequencies.py',[['v4/ses','epidemic/ses']])
gen('check.sh',[['Gorduk-Final','Gorduk-Epidemic']])
gen('run.sh',[['v4/','epidemic/'],['Gorduk-Final','Gorduk-Epidemic'],['Matushka Ultrafunk | Final','Epidemic Sound'],['Music Matushka Ultrafunk, TrapMusicHDTV (CsrsR_sC2jE).','Music White Rooftops by FormantX, Epidemic Sound.'],['-vf "scale=in_range','-vf "${FRAMEFX:-null},scale=in_range']])
