import {mkdirSync,copyFileSync,cpSync,readFileSync,writeFileSync} from 'node:fs'
const root='qa/coast/lift/app/'
mkdirSync(root,{recursive:true})
for(const src of ['src','index.html','public'])cpSync(src,root+src,{recursive:true})
copyFileSync('tools/coast/lift.ts.in',root+'src/lift.ts')
const path=root+'src/lanterns.ts'
const original=readFileSync('qa/coast/lift/baseline.ts.in','utf8')
const key='place(x+drift,y,-s,'
if(!original.includes(key))throw Error('lantern path changed')
const variant=`import {lift} from './lift'\n`+original.replace(key,'place(x+drift,y+lift((globalThis as any).__lift??0,g.cam,s,d,hit,t-g.horn),-s,')
writeFileSync(path,variant)
