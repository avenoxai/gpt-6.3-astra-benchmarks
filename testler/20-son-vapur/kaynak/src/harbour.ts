import * as T from 'three'
import { random } from './route'
import { trimDistance } from './city/stone'
import { Block,type Lights } from './port/blocks'
import { harbourLife } from './port/life'
import { newSurface } from './port/surfaces'
import { inscriptions } from './port/signs'
import { pier } from './port/pier'
import { building,bridge } from './port/quay'
import { fork } from './port/fork'
import { motion } from './port/motion'

export function createHarbour(){
  const root=new T.Group()
  root.name='İki Balık • iskeleler'
  const list:Lights={lamps:[],fish:[],bells:[],strings:[]}
  const clock=new T.Vector4()
  const material=newSurface(clock)
  const signs=inscriptions(root)
  const life=harbourLife(root,clock)
  const cells:{mesh:T.Mesh,x:number,s:number,r:number,detail:boolean}[]=[]
  function build(name:string,seed:number,builder:(a:Block)=>void){
    const block=new Block(name,seed,list)
    builder(block)
    for(const detail of [false,true]){
      const mesh=block.mesh(material,detail)
      if(!mesh)continue
      const sphere=mesh.geometry.boundingSphere!
      cells.push({mesh,x:sphere.center.x,s:-sphere.center.z,r:sphere.radius,detail})
      root.add(mesh)
    }
  }
  build('İki Balık',1879,a=>pier(a,false,signs.sign))
  build('Bulut İskelesi',1893,a=>pier(a,true,signs.sign))
  function shore(side:number,first:number,last:number){
    const r=random(5311+side*57+first)
    let index=0,a=first
    while(a<last){
      const houses:[number,number][]=[]
      while(a<last&&houses.length<5){
        const b=last-a<22?last:a+10+r()*7
        houses.push([a,b])
        a=b
      }
      build((side<0?'İskele':'Sancak')+' • '+Math.round(a),Math.round(6614+a*79+side),block=>{
        for(const [start,end] of houses){
          building(block,start,end,side,start===first,end===last,index,signs.sign)
          life.cafe(block.frame,start,end,side,index++)
        }
      })
    }
  }
  for(const side of [-1,1]){
    shore(side,-50,225)
    shore(side,430,960)
  }
  build('Yol ayrımı',7117,fork)
  build('Çinili Kemer',6511,a=>bridge(a,510,false))
  build('Kapalı Kemer',6541,a=>bridge(a,852,true))
  const animate=motion(root,list,clock)
  function update(t:number,x:number,s:number,windX:number,windZ:number,dock:number,pulseS:number,pulseAge:number){
    clock.set(t,dock,pulseS,pulseAge)
    for(const cell of cells){
      const d=Math.hypot(x-cell.x,s-cell.s)-cell.r
      cell.mesh.visible=d<(cell.detail?90:428)
      cell.mesh.castShadow=!cell.detail&&d<132
      cell.mesh.receiveShadow=d<141
      if(cell.mesh.visible)trimDistance(cell.mesh.geometry,d)
    }
    life.update(t,x,s)
    signs.update(x,s)
    animate(t,x,s,windX,windZ)
  }
  return {root,update}
}
