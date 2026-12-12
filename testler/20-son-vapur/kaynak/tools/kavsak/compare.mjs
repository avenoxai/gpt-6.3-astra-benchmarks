import {grid,face} from '../grid.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
export const url='http://127.0.0.1:4176/'
export const source='qa/r4/lab-g/tide-inner-8.json'
export const plans={
 A:[2190,[40,23,-315],[11,35,-337],[1,12,-396],[0,8,-423],50],
 B:[2190,[-20,26,-313],[-25,51,-337],[16,6,-415],[11,8,-437],50],
 C:[2190,[9,42,-300],[22,56,-326],[13,1,-424],[5,2,-447],43],
 D:[2190,[35,16,-310],[22,23,-340],[1,7,-405],[2,8,-425],46],
}
function lerp(a,b,u){return a.map((v,i)=>v+u*(b[i]-v))}
export function lock(name){
 const data=plans[name]
 const [start,from,to,look0,look1,fov]=data
 const shots=Array.from({length:180},(_,f)=>{
  const u=f/179
  return face(lerp(from,to,u),lerp(look0,look1,u),fov)
 })
 return {start,shots}
}
export async function compare(names,dest,indices=[0,90,179]){
 const root='qa/kavsak/'+dest
 const sets=names.map(lock)
 const views=sets.flatMap(({start,shots})=>indices.map(i=>({frame:start+i,pose:shots[i]})))
 await grid({root,views,url,source,width:768,thumb:486,queries:['capture'],cols:indices.length})
 writeFileSync(root+'/plans.json',JSON.stringify(names.map((name,i)=>({name,...sets[i]}))))
}
if(process.argv[1]?.endsWith('compare.mjs'))await compare(['A','B','C','D'],'ab')
