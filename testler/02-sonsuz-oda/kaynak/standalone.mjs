import {build} from 'esbuild';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import './serve.mjs';
// Embed the baked model so the viewer can be opened by double-clicking it.
const assets=Object.fromEntries(['model','light'].map(k=>[k,gzipSync(fs.readFileSync('assets/'+k+'.bin'),{level:8}).toString('base64')]));
const code=fs.readFileSync('src/room.js','utf8').replace(/async function load\(name\).*\n/,`
const packed=${JSON.stringify(assets)};
async function load(name){
 let bytes=atob(packed[name]),raw=new Uint8Array(bytes.length);
 for(let i=0;i<raw.length;i++)raw[i]=bytes.charCodeAt(i);
 delete packed[name];
 return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
}
`);
const bundled=await build({stdin:{contents:code,resolveDir:process.cwd()+'/src',loader:'js'},write:false,bundle:true,format:'iife',minify:true,legalComments:'inline'});
const shell=fs.readFileSync('index.html','utf8').split('<script')[0];
const script=bundled.outputFiles[0].text.replaceAll(/<\/script/ig,'<\\/script');
const out='The Infinite Room.html';
fs.writeFileSync(out,shell+'</head><body><script>'+script+'</script></body></html>');
console.log('Standalone ready',fs.statSync(out).size)
