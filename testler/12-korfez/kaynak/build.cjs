const fs=require('fs'),deps=process.env.DEPS,es=require(deps+'/esbuild');
const out=es.buildSync({entryPoints:['work/game.js'],write:false,bundle:true,minify:true,legalComments:'none',nodePaths:[deps],format:'iife',target:'es2020',charset:'utf8'}).outputFiles[0].text
const html=fs.readFileSync('work/base.html','utf8').replace('/*GAME*/',()=>'/* Three.js r187\n'+fs.readFileSync(deps+'/three/LICENSE','utf8')+'*/\n'+out.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync('work/ready',html);fs.renameSync('work/ready','outputs/27-Yagmurda-Gece.html');console.log(html.length)
