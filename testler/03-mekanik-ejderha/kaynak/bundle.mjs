import {build} from 'esbuild';
import fs from 'node:fs';
import {root} from './server.mjs';
process.chdir(root);
const {outputFiles}=await build({entryPoints:['scene.js'],bundle:true,format:'esm',minify:true,legalComments:'inline',target:'es2022',write:false});
const html=fs.readFileSync('index.html','utf8');
let result=html.replace(/<script type="importmap">[\s\S]*?<\/script>/,'').replace('<script type="module" src="./scene.js"></script>',()=>'<script type="module">'+outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>');
fs.writeFileSync('Daybreak.html',result);
console.log('Daybreak.html',Buffer.byteLength(result));
