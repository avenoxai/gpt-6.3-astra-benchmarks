import {build} from 'esbuild';
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
const maps=Object.fromEntries(fs.readdirSync('.').filter(f=>f.endsWith('.jpg')).map(f=>[f.slice(3,-4),'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64')]));
const built=await build({entryPoints:['main.js'],bundle:true,format:'iife',minify:true,write:false,legalComments:'none',define:{'SCORE':JSON.stringify(fs.existsSync('iz.m4a')?fs.readFileSync('iz.m4a').toString('base64'):''),'CATALOG':JSON.stringify(read('stars.b64'))}});
const out=read('ui.html').replace('/*CODE*/',()=>('/*'+read('node_modules/three/LICENSE')+'*/\nconst MAPS='+JSON.stringify(maps)+';\n'+built.outputFiles[0].text).replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync('../outputs/Evren.html',out);console.log(out.length)
