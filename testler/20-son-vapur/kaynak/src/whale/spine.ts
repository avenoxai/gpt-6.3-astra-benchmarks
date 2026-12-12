import * as T from 'three'
import {smooth} from '../route'
import type {Swim} from './motion'
const {sin,cos}=Math
const count=43,origin=18,dz=1/3
function stations(){
 const p=Array.from({length:count},()=>new T.Vector3()),q=Array.from({length:count},()=>new T.Quaternion())
 const a=new T.Vector3(),b=new T.Vector3(),rot=new T.Euler()
 const uniforms={bone:{value:p},tangentQ:{value:q},swing:{value:new T.Vector3()}}
 function update(f:Swim){
  const {turn,phase}=f
  // Integrate rotations over constant-length intervals. Pitch travels several beats
  // behind the head at the root of the fluke. The tail steers past the trunk.
  const gain=f.k>3?.79:1
  for(let i=0;i<count;i++){
   const z=(i-origin)*dz
   const peduncle=smooth(-2,6.34,z),u=smooth(-1.5,7.3,z)
   const th=phase-.65*z
   const pitch=gain*(.043*sin(phase+.9)+peduncle*(.56*sin(th)-.11*cos(.5*th)))
   const yaw=.025*cos(phase)-turn*u+.14*sin(th*.6-.43)*u
   const roll=.12*sin(.63*th)*peduncle
   q[i].setFromEuler(rot.set(pitch,yaw,roll,'YXZ'))
  }
  for(const side of [1,-1]){
   for(let i=origin+side;i>=0&&i<count;i+=side){
    a.set(0,0,side*dz*.5).applyQuaternion(q[i])
    b.set(0,0,side*dz*.5).applyQuaternion(q[i-side])
    p[i].copy(p[i-side]).add(a).add(b)
   }
  }
  // The near fin is swept clear of the rising deck. Leave the far
  // pectoral extended through the turn and unfold on the next stroke.
  const guard=f.k>8?.616*smooth(1.87,4.72,f.age)*(1.-smooth(5.09,7.7,f.age)):0
  uniforms.swing.value.set(-.22+.24*sin(.71*phase)+guard*.53,.17*cos(phase*.72)+turn*.43-guard*.47,.33*cos(phase-4.05))
 }
 function worldAt(o:T.Object3D,x:number,y:number,z:number){
  const v=z/dz+origin,j=Math.floor(v),r=v-j
  const q0=q[j].clone().slerp(q[j+1],r)
  const pos=p[j].clone().lerp(p[j+1],r).add(a.set(x,y,0).applyQuaternion(q0))
  return pos.applyMatrix4(o.matrixWorld)
 }
 return {uniforms,update,worldAt}
}
export const swimVertex=`
 attribute float organ;
 uniform vec3 bone[43];
 uniform vec4 tangentQ[43];
 uniform vec3 swing;
 varying vec3 pos,body,N;
 varying vec2 st;
 varying float part;
 vec3 rotateQ(vec4 q,vec3 v){
  return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);
 }
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
  vec3 p=position,normalLocal=normal;
  float x=abs(p.x);
  if(organ==2.){
   float s=sign(p.x);
   float opening=s*(swing.x+s*swing.y)*smoothstep(1.24,1.96,x);
   vec2 root=vec2(s*1.27,-.38);
   p.xy=rot(opening)*(p.xy-root)+root;
   normalLocal.xy=rot(opening)*normalLocal.xy;
   float stroke=(swing.x+.31)*.29*s;
   p.xz=rot(stroke)*(p.xz-vec2(s*1.27,-1.3))+vec2(s*1.27,-1.3);
   normalLocal.xz=rot(stroke)*normalLocal.xz;
  }else if(organ==3.){
   float stroke=swing.z*smoothstep(.06,1.12,x);
   p.yz=rot(stroke)*(p.yz-vec2(.0,6.31))+vec2(.0,6.31);
   normalLocal.yz=rot(stroke)*normalLocal.yz;
  }
  float joint=clamp(p.z*3.+18.,.0,41.999);
  int j=int(joint);
  float blend=fract(joint);
  vec4 q=normalize(mix(tangentQ[j],tangentQ[j+1],blend));
  p=mix(bone[j],bone[j+1],blend)+rotateQ(q,vec3(p.xy,.0));
  pos=(modelMatrix*vec4(p,1.)).xyz;
  N=normalize(mat3(modelMatrix)*rotateQ(q,normalLocal));
  st=uv;part=organ;body=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`
export function physique(mesh:T.BufferGeometry,fragmentShader:string,uniforms:Record<string,T.IUniform>){
 const spine=stations()
 const shader=new T.ShaderMaterial({vertexShader:swimVertex,fragmentShader,uniforms:{...spine.uniforms,...uniforms}})
 const skin=new T.Mesh(mesh,shader)
 skin.frustumCulled=false
 function move(f:Swim){
  spine.update(f)
  skin.position.set(f.x,f.y,f.z)
  skin.rotation.set(f.lift,-f.heading,f.roll,'YXZ')
  skin.scale.setScalar(f.k)
  skin.updateMatrixWorld()
 }
 return {skin,move,at:(x:number,y:number,z:number)=>spine.worldAt(skin,x,y,z)}
}
