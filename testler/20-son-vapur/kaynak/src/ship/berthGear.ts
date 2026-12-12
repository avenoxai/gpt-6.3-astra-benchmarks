import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {type P,tau,v} from './craft'
import {clip} from '../route'

export type Warp={side:number;bit:P;exit:P;post:P;thickness:number;lag:number}

// Mooring arrangement references the same paired bitts and shore posts as hull.ts and pier.ts.
export const warps:Warp[]=[
  {side:-1,bit:[-2.74,2.016,6.9],exit:[-3.164,2.191,6.886],post:[-4.35,2.979,0],thickness:.054,lag:0},
  {side:-1,bit:[-2.45,2.082,-7],exit:[-2.968,2.244,-7.02],post:[-4.35,2.941,-12],thickness:.054,lag:.135},
  {side:1,bit:[2.74,2.016,6.9],exit:[3.164,2.191,6.886],post:[4.35,2.993,-1674],thickness:.058,lag:0},
  {side:1,bit:[2.45,2.082,-7],exit:[2.968,2.244,-7.02],post:[4.35,2.965,-1686],thickness:.056,lag:.115},
  {side:1,bit:[2.16,2.055,9.6],exit:[2.766,2.222,9.596],post:[4.35,2.957,-1662],thickness:.056,lag:.185}
]

export function fairleads(boat:T.Group,hemp:T.Material){
  const bronze=new T.MeshStandardMaterial({color:0xc18546,roughness:.31,metalness:.58})
  const iron=new T.MeshStandardMaterial({color:0x19313e,roughness:.49,metalness:.36})
  const bins=new Map<T.Material,T.BufferGeometry[]>()
  function put(g:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){
    if(!bins.has(mat))bins.set(mat,[])
    bins.get(mat)!.push(g.translate(x,y,z))
  }
  for(const {side,bit:[x,y,z],exit:[u,h,w]} of warps){
    const roller=u-.073*side
    put(new T.BoxGeometry(.287,.034,.419),iron,roller-side*.043,h-.126,w)
    put(new T.BoxGeometry(.223,.052,.287),iron,roller-side*.062,h-.164,w)
    for(const sign of [-1,1]){
      const s=w+.142*sign
      put(new T.CylinderGeometry(.052,.052,.191,14),bronze,roller,h,s)
      for(const k of [-1,1])put(new T.CylinderGeometry(.067,.067,.03,14),iron,roller,h+.094*k,s)
      put(new T.CylinderGeometry(.032,.032,.032,6),bronze,roller,h+.116,s)
      put(new T.BoxGeometry(.007,.005,.036),iron,roller,h+.132,s)
      put(new T.CylinderGeometry(.024,.024,.016,6),bronze,roller-side*.129,h-.105,s)
    }
    put(new T.CylinderGeometry(.044,.044,.36,16).rotateX(Math.PI/2),iron,roller,h-.063,w)
    const pts=[v(x+.132*side,y+.177,z+.206)]
    for(let j=1;j<=21;j++){
      const a=tau*j/42
      pts.push(v(x+.133*side*Math.cos(a),y+.17,z+.219+Math.sin(a)*.13))
    }
    pts.push(v(x-.121*side,y+.17,z-.229))
    for(let j=1;j<=25;j++){
      const a=Math.PI+tau*j/42
      pts.push(v(x+.133*side*Math.cos(a),y+.158,z-.224+Math.sin(a)*.131))
    }
    pts.push(v(x+.18*side,h,z-.025),v(u,h,w))
    const cable=new T.TubeGeometry(new T.CatmullRomCurve3(pts),57,.046,10)
    const uv=cable.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i)*7.4)
    cable.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(uv.count*3).fill(.88),3))
    put(cable,hemp,0,0,0)
    // The free end turns here. A tucked crown covers the end of the fixed winding.
    const tuck=new T.SphereGeometry(.046,12,8)
    tuck.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(tuck.attributes.uv.count*3).fill(.82),3))
    put(tuck,hemp,u,h,w)
  }
  bins.forEach((gs,m)=>{
    const mesh=new T.Mesh(mergeGeometries(gs,false),m)
    mesh.name='Kurtağzı • Sefa'
    mesh.castShadow=mesh.receiveShadow=true
    boat.add(mesh)
  })
}

// A timber rubbing strake with individual rubber-faced spring blocks. These close
// the actual clearance to the ship-mounted tyres without moving the masonry.
export function buffers(scene:T.Scene){
  const box=new RoundedBoxGeometry(1,1,1,1,.092)
  const rubber=new T.MeshStandardMaterial({color:0xffffff,metalness:.051,roughness:.667})
  const separate=new T.Group()
  scene.add(separate)
  separate.name='Rıhtım tamponları'
  const rows=[-1,1].map(side=>{
    const rear=side<0?11:-1660,count=11
    const parts=new T.InstancedMesh(box,rubber,count*4)
    const wood=new T.Color(0x5b3f35),pad=new T.Color(0x383839)
    for(let i=0;i<count*4;i++){
      const tint=(i%4===0?wood:pad).clone().multiplyScalar(1+.114*Math.cos(i*9.54))
      parts.setColorAt(i,tint)
    }
    parts.frustumCulled=false
    parts.receiveShadow=parts.castShadow=true
    parts.instanceMatrix.setUsage(T.DynamicDrawUsage)
    separate.add(parts)
    return {side,rear,count,parts}
  })
  const point=new T.Object3D()
  const tyres=Array.from({length:3},()=>new T.Vector3())
  return (s:number,boat:T.Group,compression:number)=>{
    separate.visible=s<70||(s>1590&&s<1754)
    if(!separate.visible)return
    for(const {side,rear,count,parts} of rows){
      parts.visible=side<0?s<70:s>1590
      if(!parts.visible)continue
      let i=0
      const depth=side===1?compression:0
      for(const z of [-4.166,.39,4.95])tyres[i++].set((3.356-.132*depth)*side,1.1,z).applyMatrix4(boat.matrixWorld)
      function slab(index:number,x:number,y:number,z:number,w:number,h:number,l:number){
        point.position.set(side*x,y,z);point.scale.set(w,h,l);point.updateMatrix()
        parts.setMatrixAt(index,point.matrix)
      }
      for(let j=0;j<count;j++){
        const z=rear-j*2
        let travel=side<0?.654:.468
        for(const a of tyres){
          const dist=Math.abs(z-a.z)
          if(dist<1.46){
            const gap=clip(4.027-a.x*side,.054,travel)
            const u=T.MathUtils.smoothstep(dist,.96,1.458)
            travel=Math.min(travel,gap+(travel-gap)*u)
          }
        }
        const x=4.024
        slab(j*4,x-travel*.467,1.094,z,travel*.935,.734,1.846)
        for(let k=0;k<3;k++)slab(j*4+1+k,x-travel*.913,.801+.291*k,z,travel*.188,.166,1.902)
      }
      parts.instanceMatrix.needsUpdate=true
    }
  }
}
