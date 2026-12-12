import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Surfaces } from './surfaces'

export type P=[number,number,number]
export const v=(...a:P)=>new T.Vector3(...a)
const up=v(0,1,0)
export const tau=Math.PI*2
type Mesh=T.Mesh<T.BufferGeometry,T.Material>

// All parts are built in metres. Batching preserves UV islands and hard edges.
export function craft(root:T.Group, m:Surfaces){
  const fixed=new T.Group()
  root.add(fixed)
  function part(g:T.BufferGeometry,material:T.Material,p:P,parent=fixed){
    const o=new T.Mesh(g,material)
    o.position.set(...p)
    o.castShadow=o.receiveShadow=true
    parent.add(o)
    return o
  }
  function box(mat:T.Material,p:P,size:P,r=0,parent=fixed){
    const g=r ? new RoundedBoxGeometry(...size,1,r) : new T.BoxGeometry(...size)
    if(mat===m.deck||mat===m.oak||mat===m.teak||mat===m.trim){
      // Lay grain along the long axis of the workpiece and across its end grain.
      const axis=size[1]>Math.max(size[0],size[2])?1:size[0]>size[2]?0:2
      const attr=g.attributes.position,normal=g.attributes.normal,uv=g.attributes.uv
      const deck=mat===m.deck
      for(let i=0;i<attr.count;i++){
        const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i)
        const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i))
        const horizontal=ny>.63
        const u=axis===2?z:axis===1?y:x
        const t=axis===2?(horizontal?x:y):axis===1?(nx>.65?z:x):(horizontal?z:y)
        uv.setXY(i,u/(deck?3.12:1.6)+p[2]*.54,t/(deck?1.82:.72)+p[0]*.31)
      }
    }
    return part(g,mat,p,parent)
  }
  function rod(mat:T.Material,a:P,b:P,r:number,n=8,parent=fixed,r2=r){
    const dir=v(...b).sub(v(...a)),mid=v(...a).addScaledVector(dir,.5)
    const o=part(new T.CylinderGeometry(r2,r,dir.length(),n),mat,[mid.x,mid.y,mid.z],parent)
    o.quaternion.setFromUnitVectors(up,dir.normalize())
    return o
  }
  function ring(mat:T.Material,p:P,r:number,size:number,axis:'x'|'y'|'z'='z',n=24,parent=fixed,sides=6){
    const o=part(new T.TorusGeometry(r,size,sides,n),mat,p,parent)
    if(axis==='x')o.rotation.y=Math.PI/2
    else if(axis==='y')o.rotation.x=-Math.PI/2
    return o
  }
  function bead(mat:T.Material,p:P,size:P,n=12,parent=fixed){
    const o=part(new T.SphereGeometry(1,n,Math.max(4,Math.floor(n/2))),mat,p,parent)
    o.scale.set(...size)
    return o
  }
  function pipe(mat:T.Material,pts:P[],r:number,steps=pts.length*2,sides=6,parent=fixed,closed=false){
    const path=new T.CatmullRomCurve3(pts.map(p=>v(...p)),closed)
    return part(new T.TubeGeometry(path,steps,r,sides,closed),mat,[0,0,0],parent)
  }
  function turned(mat:T.Material,p:P,profile:[number,number][],n=16,parent=fixed){
    return part(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),mat,p,parent)
  }
  function rope(pts:P[],r:number,turns:number,parent=fixed){
    // The visible marline winding follows the cable's moving normal, including over a bend.
    const curve=new T.CatmullRomCurve3(pts.map(p=>v(...p)))
    const cnt=turns*5
    const frames=curve.computeFrenetFrames(cnt,false)
    const twisted:P[]=[]
    for(let i=0;i<=cnt;i++){
      const a=tau*i/5
      twisted.push(curve.getPointAt(i/cnt).addScaledVector(frames.normals[i],r*.8*Math.cos(a))
        .addScaledVector(frames.binormals[i],r*.8*Math.sin(a)).toArray())
    }
    pipe(m.rope,pts,.88*r,Math.max(24,pts.length*5),8,parent)
    pipe(m.rope,twisted,.32*r,cnt,4,parent)
  }
  function batch(group=fixed){
    const bins=new Map<T.Material,T.BufferGeometry[]>()
    for(const child of [...group.children]){
      if(!(child as Mesh).isMesh)continue
      const o=child as Mesh
      o.updateMatrix()
      if(!bins.has(o.material))bins.set(o.material,[])
      const g=o.geometry
      if(!g.index){
        const index=new Uint32Array(g.attributes.position.count)
        for(let i=0;i<index.length;i++)index[i]=i
        g.setIndex(new T.BufferAttribute(index,1))
      }
      bins.get(o.material)!.push(g.applyMatrix4(o.matrix))
      group.remove(o)
    }
    bins.forEach((geometries,mat)=>{
      const g=mergeGeometries(geometries,false)
      if(!g)throw Error('Geometri birleşmedi '+mat.name)
      if(mat===m.deck){
        const uv:number[]=[],positions=g.attributes.position
        for(let i=0;i<positions.count;i++){
          const upper=positions.getY(i)>4
          uv.push((upper?.75:.25)+positions.getX(i)*72/960,.5-positions.getZ(i)*60/1536)
        }
        g.setAttribute('uv1',new T.Float32BufferAttribute(uv,2))
      }
      const mesh=part(g,mat,[0,0,0],group)
      mesh.name=mat.name
      mesh.castShadow=!mat.transparent && !mat.userData.noShadow
      mesh.receiveShadow=!mat.transparent
    })
  }
  // Parametric mesh. u and v are guaranteed to include both endpoints.
  function patch(mat:T.Material,n:number,k:number,point:(u:number,v:number)=>[...P,number,number],parent=fixed){
    const xyz:number[]=[],uv:number[]=[],index:number[]=[]
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      const [x,y,z,s,t]=point(i/n,j/k)
      xyz.push(x,y,z);uv.push(s,t)
      if(i<n&&j<k){
        const a=j*(n+1)+i,b=a+n+1
        index.push(a,a+1,b,b,a+1,b+1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(index);g.computeVertexNormals()
    return part(g,mat,[0,0,0],parent)
  }
  return {root,m,fixed,part,box,rod,ring,bead,pipe,turned,rope,batch,patch}
}
export type Builder=ReturnType<typeof craft>
