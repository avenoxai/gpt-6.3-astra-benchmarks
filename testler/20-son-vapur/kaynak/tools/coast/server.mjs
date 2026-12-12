import {createServer} from 'vite'
import {resolve} from 'node:path'
const root=resolve('qa/coast/lift/app'),port=15481
const server=await createServer({root,cacheDir:resolve('qa/coast/lift/vite'),server:{port,host:'127.0.0.1',strictPort:true,hmr:false,watch:null}})
await server.listen()
server.printUrls()
