import * as T from 'three'
import {turbulence} from './turbulence'
import {type State,time} from './sim'
import {smooth} from './route'
import {young,adult,type Swim} from './whale/motion'
import {parcel,flow,overhead} from './air/steam/flow'
import {vertex,fragment} from './air/steam/shader'
import type {lighting} from './light'

// Sight lines are defined by the actual hull and whale trajectories. They work
// for the chase rig, a moving film camera, and a player looking over a shoulder.
function subject(){
  const axis=new T.Vector3()
  let distance=0
  function aim(camera:T.Camera,p:Swim|T.Vector3){
    axis.set(p.x,p.y,p.z).sub(camera.position)
    distance=axis.length()
    axis.normalize()
  }
  function cover(ray:T.Vector3,size:number,radius:number){
    const depth=ray.dot(axis)
    if(depth<=0||depth>=distance)return 0
    const offset=Math.sqrt(Math.max(0,ray.lengthSq()-depth*depth))
    const width=radius*depth/Math.max(.001,distance)
    return (1-smooth(Math.max(0,width-size*.624),width+size*1.374,offset))*smooth(.29,4.2,distance-depth)
  }
  return {axis,aim,cover}
}

export function plume(scene:T.Scene,rig:ReturnType<typeof lighting>,stacks:T.Vector3[]){
  const count=168,geo=new T.PlaneGeometry(2,2)
  function attribute(name:string){
    const a=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name,a)
    return a
  }
  const particles=attribute('particle'),variation=attribute('variation')
  const archFrame=new T.Vector4()
  const uniforms={...rig.uniforms,field:{value:turbulence()},archFrame:{value:archFrame},archSpan:{value:0}}
  const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,uniforms,depthWrite:false})
  const mesh=new T.InstancedMesh(geo,mat,count)
  mesh.name='Bacalar • yoğuşan buhar'
  mesh.frustumCulled=false;mesh.renderOrder=10
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const transform=new T.Matrix4(),ray=new T.Vector3(),focus=new T.Vector3(),forward=new T.Vector3()
  const ferry=subject(),calf=subject(),mother=subject()
  const rows=Array.from({length:count},(_,i)=>parcel(i))
  const advect=flow(count,stacks)
  return (g:State,camera:T.Camera)=>{
    const t=time(g),vault=overhead(g)
    uniforms.archSpan.value=vault?.span||0
    if(vault)archFrame.set(vault.x,-vault.s,vault.c,vault.d)
    ferry.aim(camera,focus.set(g.x,4.98,-g.s))
    const child=g.child>=0?smooth(-.04,1.83,t-g.child):0
    const adultSeen=g.mother>=0?smooth(.0,2.1,t-g.mother):0
    if(child)calf.aim(camera,young(g))
    if(adultSeen)mother.aim(camera,adult(g))
    const high=smooth(.231,.74,-ferry.axis.y)
    const alignment=ferry.axis.x*Math.sin(g.a)-ferry.axis.z*Math.cos(g.a)
    const stern=smooth(.476,.996,alignment)
    forward.set(0,0,-1).applyQuaternion(camera.quaternion)
    for(const p of rows){
      advect(g,vault,p)
      ray.subVectors(p.point,camera.position)
      p.distance=ray.dot(forward)
      const cover=ferry.cover(ray,p.rx,4.65)
      const juvenile=child?calf.cover(ray,p.rx,5.22)*child:0
      const matriarch=adultSeen?mother.cover(ray,p.rx,26.13)*adultSeen:0
      const tail=smooth(.27,2.13,p.age)
      const backing=(1-.34*high)*(1-stern*(.172+.296*tail))
      const end=(1-.321*child*tail)*(1-adultSeen*(.297+.468*tail))
      p.density*=backing*end*(1-.959*Math.max(cover,juvenile,matriarch))
    }
    rows.sort((a,b)=>b.distance-a.distance||a.id-b.id)
    for(let i=0;i<count;i++){
      const p=rows[i]
      transform.makeScale(p.rx,p.ry,1).setPosition(p.point)
      mesh.setMatrixAt(i,transform)
      particles.setXYZW(i,p.turn,p.density,p.warmth,p.steam)
      variation.setXYZW(i,p.pressure,p.phase,p.age,p.shade)
    }
    particles.needsUpdate=variation.needsUpdate=mesh.instanceMatrix.needsUpdate=true
  }
}
