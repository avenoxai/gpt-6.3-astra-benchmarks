// Package the live viewer for direct opening, including all local shader resources.
import { build } from 'esbuild';
import { readFile,writeFile,readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const shaders={};
for(const f of await readdir('src'))if(f.endsWith('.glsl'))shaders[f.slice(0,-5)]=await readFile('src/'+f,'utf8');
const main=(await readFile('src/main.js','utf8'))
  .replace(/const load=async id=>\{[\s\S]*?\n\};/,'')
  .replace(/const source=Object.fromEntries\(await Promise\.all\(.*?\)\);/,'const source='+JSON.stringify(shaders)+';');
if(!main.includes('const source={')||main.includes('fetch('))throw Error('Cannot embed shaders');
const result=await build({stdin:{contents:main,resolveDir:process.cwd()+'/src',sourcefile:'main.js'},
  format:'iife',bundle:true,minify:true,write:false,legalComments:'inline',target:'es2022'});
const script=result.outputFiles[0].text.replaceAll('</script','<\\/script');
const html=(await readFile('index.html','utf8')).replace('<script type="module" src="./src/main.js"></script>',()=>'<script>'+script+'</script>');
await writeFile('The Universe Is Watching You.html',html);
