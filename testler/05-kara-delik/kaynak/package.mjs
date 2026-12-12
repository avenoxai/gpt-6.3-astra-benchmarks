import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
const bundle=await build({entryPoints:['app.js'],format:'iife',minify:true,bundle:true,write:false,loader:{'.frag':'text','.png':'dataurl','.m4a':'dataurl'},plugins:[{
 name:'embed',setup(api){
  api.onLoad({filter:/assets\.js$/},()=>({contents:`import flow from './flow.png'
  import sky from './firmament.png'
  import galaxy from './island.png'
  import audio from './tide.m4a'
  export const urls=[flow,sky,galaxy]
  export const sound=audio`,loader:'js',resolveDir:process.cwd()}))
 }
}]})
const source=await readFile('frame.html','utf8'),license=await readFile('node_modules/three/LICENSE','utf8')
const output=source.replace('<script src="live.js"></script>',()=>'<script>\n/*\n'+license+'*/\n'+bundle.outputFiles[0].text.replace(/data:application\/octet-stream;base64,/g,'data:audio/mp4;base64,')+'\n</script>')
await writeFile(process.argv[2]||'Sinir.html',output)
