import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const dir='qa/coast/lift/',root=dir+'app/src/'
const original=readFileSync(root+'lanterns.ts','utf8')
 .replace("import {lift} from './lift'\n",'')
 .replace('y+lift((globalThis as any).__lift??0,g.cam,s,d,hit,t-g.horn)','y')
if(!original.includes('place(x+drift,y,-s,'))throw Error('baseline')
const selected=original.replace('  let n=0',`  // Lift the fog lights together, keeping their depth order through the bridge windows.
  const age=t-g.horn
  const pass=smooth(1110,1235,g.s)*(1-smooth(1552,1597,g.s))
  const rise=g.cam ? .54 : 1.45+2.15*smooth(1492,1535,g.s)
  const crest=pass*rise*smooth(.72,2.26,age)*(1-smooth(2.75,4.18,age))
  let n=0`).replace('   const y=1.82+.3*Math.sin(t*1.25+phase)',`   const lift=crest>0&&s<=1634 ? crest*smooth(-.1,.5,hit)*smooth(9,18,d)*(1-.36*smooth(41,70,d)) : 0
   const y=1.82+.3*Math.sin(t*1.25+phase)+lift`)
writeFileSync(root+'baseline.ts',original)
writeFileSync(root+'choice.ts',selected)
const result=spawnSync('diff',['-u','-L','a/src/lanterns.ts','-L','b/src/lanterns.ts',root+'baseline.ts',root+'choice.ts'])
if(result.status!==1)throw Error(result.stderr.toString())
writeFileSync(dir+'selected.patch',result.stdout)
