import fs from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {step,state,time,K} from '../src/sim'
import {young,adult} from '../src/whale/motion'
import {physique} from '../src/whale/spine'
import {smooth} from '../src/route'

const bytes=fs.readFileSync('public/whale.glb')
const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
scene.updateMatrixWorld(true)
const cloud:number[][]=[]
scene.traverse(m=>{
 if(!(m instanceof T.Mesh))return
 const part=m.material.name
 if(!['Body','Pectoral','Fluke','Dorsal'].includes(part))return
 const g=m.geometry.applyMatrix4(m.matrixWorld)
 const a=g.attributes.position
 for(let i=0;i<a.count;i+=Number(process.env.STRIDE)||11)cloud.push([a.getX(i),a.getY(i),a.getZ(i),['Body','Pectoral','Fluke','Dorsal'].indexOf(part)])
})
const actor=physique(new T.BufferGeometry(),'void main(){}',{})
const cases=['tape','gas','astern','port','star','fullPort','fullStar','hardOver','R','loose','sweep','counter']
const stats:any[]=[]
const {cos,sin,abs,max,min}=Math
const V=new T.Vector3(),Q=new T.Quaternion()
for(const lane of ['inner','outer']){
 const path=process.env.TAPE?process.env.TAPE.replace('{lane}',lane):'qa/'+lane+'.json'
 const keys=JSON.parse(fs.readFileSync(path,'utf-8')).keys
 const initial=state()
 const song=process.env.SONG
 while((song?initial.child<0||time(initial)-initial.child<12:initial.mother<0)&&initial.n<keys.length)step(initial,keys[initial.n])
 if(song?initial.child<0:initial.mother<0)throw Error('mother')
 for(const name of cases){
  const g=structuredClone(initial)
  const series=[{nearest:1000,n:0,contacts:0},{nearest:1000,n:0,contacts:0}]
  for(let k=0;k<780;k++){
   const held={tape:keys[g.n]||0,gas:1,astern:2,port:1+(k>186&&k<241?K.left:0),star:1+(k<49?K.right:0),
    fullPort:1+4,fullStar:1+8,hardOver:1+(k<86?4:0),R:k===175?32:1,loose:0,sweep:1+(k>32&&k<59?4:0),counter:1+(k<52?4:k<100?8:0)}[name]
   step(g,held!|(song&&(k===7||k===437)?16:0))
   if(k%(Number(process.env.STEP)||5))continue
   for(const [b,f] of (song?[young(g)]:[young(g),adult(g)]).entries()){
    const record=series[b]
    if(Math.hypot(f.x-g.x,f.z+g.s)>f.k*9+24)continue
    actor.move(f)
    const w=actor.skin.material.uniforms,swing=w.swing.value as T.Vector3
    let best=9999,pt=0
    const cs=cos(g.a),sn=sin(g.a)
    for(let i=0;i<cloud.length;i++){
     let [x,y,z,o]=cloud[i]
     const s=Math.sign(x)
     if(o===1){
      const ang=s*(swing.x+s*swing.y)*smooth(1.24,1.96,abs(x))
      const dx=x-1.27*s,dy=y+.38
      x=dx*cos(ang)-dy*sin(ang)+1.27*s;y=dx*sin(ang)+dy*cos(ang)-.38
      const stroke=(swing.x+.31)*.29*s,x1=x-1.27*s,z1=z+1.3
      x=x1*cos(stroke)-z1*sin(stroke)+1.27*s;z=x1*sin(stroke)+z1*cos(stroke)-1.3
     }else if(o===2){
      const stroke=swing.z*smooth(.06,1.12,abs(x)),y1=y,z1=z-6.31
      y=y1*cos(stroke)-z1*sin(stroke);z=y1*sin(stroke)+z1*cos(stroke)+6.31
     }
     const j=min(41.999,max(0,z*3+18)),l=Math.floor(j),r=j-l
     const q=w.tangentQ.value,p=w.bone.value
     Q.set(q[l].x*(1-r)+q[l+1].x*r,q[l].y*(1-r)+q[l+1].y*r,q[l].z*(1-r)+q[l+1].z*r,q[l].w*(1-r)+q[l+1].w*r).normalize()
     V.set(x,y,0).applyQuaternion(Q).addScaledVector(p[l],1-r).addScaledVector(p[l+1],r).applyMatrix4(actor.skin.matrixWorld)
     const dx=V.x-g.x,dz=V.z+g.s
     const d=max(abs(dx*cs+dz*sn)-3.56,abs(-dx*sn+dz*cs)-12.32,abs(V.y-4.7)-5.9)
     if(d<best){best=d;pt=o}
    }
    if(best<record.nearest){record.nearest=+best.toFixed(3);record.n=g.n;Object.assign(record,{organ:pt})}
    if(best<0)record.contacts++
   }
  }
  stats.push({lane,name,calf:series[0],mother:series[1]})
 }
}
fs.writeFileSync(process.argv[2]||'qa/r3/clearance.json',JSON.stringify({stride:Number(process.env.STRIDE)||11,count:cloud.length,stats},null,2))
console.table(stats.map(s=>({lane:s.lane,name:s.name,calf:s.calf.nearest,mother:s.mother.nearest,contacts:s.calf.contacts+s.mother.contacts})))
