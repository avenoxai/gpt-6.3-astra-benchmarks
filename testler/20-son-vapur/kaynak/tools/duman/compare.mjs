import {execFileSync as run} from 'node:child_process'
import fs from 'node:fs'
const frameNo=JSON.parse(fs.readFileSync('qa/r6/A/picture-plan.json')).cuts.find(c=>c.name==='buhar').f
const labels=['original',...process.argv.slice(2)]
const files=[]
for(const tag of labels){
 const isA=tag==='original'
 const src=isA?'qa/r6/A/film.mp4':'qa/duman/'+tag+'.mp4'
 const nums=[0,24,39,54,67,77,87,97].map(n=>'eq(n\\,'+(n+(isA?frameNo:0))+')').join('+')
 const file='qa/duman/strip-'+tag+'.jpg'
 run('ffmpeg',['-loglevel','error','-y','-i',src,'-vf','select='+nums+',scale=402:-2,tile=1x8:padding=2','-q:v','2','-frames:v','1',file])
 files.push(file)
}
run('magick',[...files,'+append','-quality','95','qa/duman/compare.jpg'])
