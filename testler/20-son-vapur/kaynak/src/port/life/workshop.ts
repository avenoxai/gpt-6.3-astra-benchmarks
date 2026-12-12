import * as T from 'three'
import {District} from '../../city/stone'

const soft=new T.SphereGeometry(.5,12,8)
const pebble=new T.SphereGeometry(.5,8,5)
const shaft=new T.CylinderGeometry(.5,.5,1,8)
const disk=new T.CylinderGeometry(.5,.5,1,18)

// Keep lamps, painted parts and lit windows in the same draw.
export function lacquer(clock:T.Vector4){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=> 'portLife'
  m.onBeforeCompile=shader=>{
    shader.uniforms.harbourClock={value:clock}
    shader.vertexShader='uniform vec4 harbourClock; attribute vec2 finish; varying float lamp;\n'+shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n lamp=finish.x;\n'+`
        #ifdef USE_INSTANCING
          if(finish.y>1.5){
            float dye=mod(-instanceMatrix[3].z,3.);
            if(dye<1.)vColor.rgb*=vec3(.286,1.,2.3);
            if(dye>2.)vColor.rgb*=vec3(.512,.84,.86);
          }else if(finish.y>.5){
            vec2 h=transformed.xz-vec2(.788,0.);
            float angle=.29*sin(harbourClock.x*1.127+instanceMatrix[3].x);
            transformed.xz=vec2(.788,0.)+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*h;
          }
        #endif`)
      .replace('#include <skinning_vertex>',`
        #include <skinning_vertex>
        #ifdef USE_SKINNING
          if(finish.y>0.){
            float u=finish.y, phase=9.31*u-8.72*harbourClock.x;
            transformed.x+=u*.031*sin(phase);
            transformed.y+=u*.037*cos(phase*.7+1.6);
            lamp+=u*(.094*sin(phase)+.039*sin(2.31*phase));
          }
        #endif`)
    shader.fragmentShader='varying float lamp;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        outgoingLight+=vColor.rgb*(lamp+.063);
        #include <opaque_fragment>`)
  }
  return m
}

export class Toy extends District{
  constructor(name:string){super(name,671)}
  round(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0,light=0){
    this.stamp(Math.max(w,h,d)>.165?soft:pebble,c,x,y,z,w,h,d,0,light,0,rz,rx)
  }
  // Endpoints are local and can belong to an animated joint.
  tube(c:number,x:number,y:number,z:number,a:number,b:number,g:number,r:number,glow=0){
    const dx=a-x,dy=b-y,dz=g-z
    this.stamp(r>.18?disk:shaft,c,(a+x)*.5,(b+y)*.5,(g+z)*.5,r,Math.hypot(dx,dy,dz),r,
      Math.atan2(dx,dz),glow,0,0,Math.atan2(Math.hypot(dx,dz),dy))
  }
  solid(mat:T.Material){
    const mesh=new T.Mesh(this.masses.build(),mat)
    mesh.name=this.name
    mesh.receiveShadow=true
    return mesh
  }
}

// Rigid costume panels are assigned to joints at authoring time. A single skin
// holds the whole character, including head, hands, cloth and hat.
export class Actor extends Toy{
  private joints:T.Bone[]=[]
  private start:number[]=[]
  joint(parent:T.Bone|null,x:number,y:number,z:number,vertex=this.masses.xyz.length/3){
    const joint=new T.Bone()
    if(parent)parent.add(joint)
    joint.position.set(x,y,z)
    joint.updateWorldMatrix(true,false)
    this.frame.copy(joint.matrixWorld)
    this.joints.push(joint)
    this.start.push(vertex)
    return joint
  }
  skin(mat:T.Material){
    const geo=this.masses.build(),n=geo.attributes.position.count
    const weight=new Float32Array(n*4),index=new Uint16Array(n*4)
    for(let i=0;i<this.joints.length;i++){
      const end=this.start[i+1]??n
      for(let k=this.start[i];k<end;k++){weight[k*4]=1;index[k*4]=i}
    }
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4))
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
    const mesh=new T.SkinnedMesh(geo,mat)
    mesh.name=this.name
    mesh.add(this.joints[0])
    mesh.bind(new T.Skeleton(this.joints))
    mesh.receiveShadow=mesh.castShadow=true
    mesh.boundingSphere=geo.boundingSphere!.clone()
    mesh.boundingSphere.radius+=.86
    return mesh
  }
}
