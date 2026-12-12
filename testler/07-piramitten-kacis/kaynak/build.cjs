const fs=require('fs')
const src=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,loader:{'.m4a':'base64'},format:'iife',minify:true,write:false,legalComments:"none",target:'es2021'}).outputFiles[0].text
fs.writeFileSync('Piramidin Kalbi.html',`<!doctype html><!--
${fs.readFileSync("node_modules/three/LICENSE","utf8")}
--><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Piramidin Kalbi</title><style>*{margin:0}body{overflow:hidden;background:#050a12}canvas{width:100vw;height:100vh;display:block;cursor:none}</style><body><script>${src.replaceAll('</script','<\\/script')}</script></body></html>`)
