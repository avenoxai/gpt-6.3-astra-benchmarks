const fs=require('fs');
const T=require(process.env.DEPS+'/three');
const nothing=()=>{},ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)}),createLinearGradient:()=>({addColorStop:nothing})},{get:(o,n)=>n in o?o[n]:nothing}),element={style:{},getContext:()=>ctx,addEventListener:nothing,after:nothing,classList:{add:nothing,remove:nothing}};ctx.canvas=element;
Object.assign(global,{document:{getElementById:()=>element,createElement:()=>element,addEventListener:nothing},addEventListener:nothing,requestAnimationFrame:nothing,innerWidth:1280,innerHeight:720,devicePixelRatio:1});
let body=fs.readFileSync('work/game.js','utf8').replace("import * as T from 'three';","").replace(/new T.WebGLRenderer\(.*?\),scene=/,'({setClearColor(){},setSize(){},render(){},setRenderTarget(){}}),scene=');
new Function('T',body+`
draw();cam.updateMatrixWorld();
let count=0,tri=0;scene.traverse(m=>{if(m.geometry){const g=m.geometry;count+=g.attributes.position.count;tri+=(g.index?.count||0)/3;for(let key in g.attributes)if(g.attributes[key].array.some(a=>!Number.isFinite(a)))throw Error('invalid '+key)}});
console.log({LEN,count,tri,lamp:lampList.length,fleet:fleet.length,sections});
let v0=vec();for(let v of [[0,0,0],[0,1.335,.15],[0,.35,2.23],[-1.05,.94,1.7],[1.05,.94,1.7],[0,.175,2.21]])console.log(v,v0.fromArray(at(road(0,car.x),...v)).project(cam).toArray());
let projected=0; for(let l of lampList){v0.fromArray(l).project(cam);if(l[2]<0&&l[2]>-52&&v0.z>0) console.log(l.slice(0,3).map(x=>x.toFixed(1)),v0.toArray().slice(0,2).map(x=>x.toFixed(2)))}
keys.add('KeyW');for(let i=0;i<60*13;i++){step(1/60);if(i%60===0)console.log(i/60,'s',car.s,'v',car.v,'x',car.x,'penalty',lapPenalty)}restart();keys.clear();
for(let i=0;i<60*16;i++)step(1/60);
console.log({idleS:car.s,idleX:car.x,lapTime});
const runFrames=(n)=>{for(let i=0;i<n;i++)step(1/100)};
restart();keys.add('KeyW');runFrames(200);keys.add('KeyA');runFrames(43);const left=car.x;keys.delete('KeyA');keys.add('KeyD');runFrames(85);const right=car.x;keys.clear();const before=car.v;keys.add('KeyS');runFrames(75);const after=car.v;keys.clear(); console.log({left,right,before,after});if(!(left<right&&before>after))throw Error('controls');
restart();keys.add('KeyW');car.s=LEN-3;runFrames(120);console.log('lap',lap,bestTime,car.s);
restart();keys.clear();keys.add('KeyW');runFrames(17500);console.log('full run',car.s,lap,lapTime,lapPenalty,bestTime);

`)(T)
if(process.argv[2]!=='cpu')require('./check.cjs');
