const T=require(process.env.DEPS+'/three'),fs=require('fs'),s=fs.readFileSync('work/game.js','utf8'),part=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const obj={style:{},classList:{add(){},remove(){}}};
new Function('T','document',part('const $=', 'const canvas=')+part('const path=', 'const fogGL=')+`
function vec(...p){return new T.Vector3(...p)}
let paused=false;const U={traffic:{value:Array.from({length:10},()=>new T.Vector4())}};
const close=[],fleet=[],models=[0,1,2,3,4,5],cam=new T.PerspectiveCamera(53.4,16/9,.055,520);
function impact(){}
`+part('function spawnCar(','// Moving rain').replace('let obj=models[m].clone();scene.add(obj);','let obj={position:{set(){}},rotation:{}};').replace('const close=[],distS','const distS')+part('let car={},','function updateCamera()')+`
restart();
console.log('length',LEN,'areas',sections);
const c=car,pt=road(0,c.x),pos=at(pt,c.camSide,1.992,6.31),focus=at(pt,-c.camSide*1.53+sin(-bend(0,12))*1.36,1.221,-10.5);
cam.position.fromArray(pos);cam.lookAt(...focus);cam.updateMatrixWorld();
function show(a){const q=vec(...a).project(cam);console.log(a.map(k=>k.toFixed(2)),round((q.x+1)*640),round((1-q.y)*360))}
for(let v of [[0,.17,2.22],[-1.06,.92,2.07],[1.06,.92,2.07],[0,1.33,.38],[0,.19,0]])show(at(pt,...v));
for(let s of [14,19,23,38,64]){for(let e of [-1,1])show(at(road(s),e*10.8,6))}
keys.add('KeyW');for(let i=0;i<120*135;i++){step(1/120);if(i%1200===0)console.log('elapsed',i/120,'lap',lap,round(car.s),round(car.v*3.6),car.x.toFixed(1),lapPenalty)}
console.log('best',bestTime);restart();keys.add('KeyW');for(let i=0;i<480;i++){if(i===200)keys.add('KeyA');if(i===250){keys.delete('KeyA');keys.add('KeyD')}if(i===340){keys.clear();keys.add('ArrowDown')}step(.01);if(i%50===0)console.log(i/100,'s',car.s.toFixed(1),'x',car.x.toFixed(2),'speed',round(car.v*3.6))}
`)(T,{getElementById(){return obj}})
