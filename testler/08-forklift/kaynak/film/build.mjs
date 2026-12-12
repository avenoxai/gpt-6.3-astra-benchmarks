import {build} from 'esbuild'
import {existsSync,writeFileSync,readdirSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const dir=resolve(dirname(fileURLToPath(import.meta.url)),'..')
process.chdir(dir)
await build({entryPoints:['src/main.mjs'],bundle:true,minify:true,outfile:'lib/depo.js',nodePaths:process.env.NODE_PATH?[process.env.NODE_PATH]:[]})
if(!existsSync('lib/assets.js')||process.argv.includes('--assets')){
 const files={}
 for(let f of readdirSync('assets'))if(/\.(jpg|hdr)$/.test(f))files[f]='data:'+(f.endsWith('.hdr')?'application/octet-stream':'image/jpeg')+';base64,'+readFileSync('assets/'+f).toString('base64')
 writeFileSync('lib/assets.js','window.file='+JSON.stringify(files))
}
