import * as T from './three.module.js'
import {V,geom} from './form.js'
import {pose} from './motion.js'
// Evaluate the show path at fixed intervals behind the current sample, so seeking never leaves stale trails.
export function wisps(scene) {
 const count=59, data=[],uv=[],indices=[]
 for(let i=0;i<=count;i++){
 data.push(0,0,0,0,0,0);uv.push(-1,i/count,1,i/count)
 let k=2*i;if(i<count)indices.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 let material=new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,transparent:true,
 uniforms:{t:{value:0},strength:{value:0}},
 vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 q;uniform float t,strength;void main(){
 float ripple=(sin(q.y*69.-t*7.)+.61*sin(q.y*142.-t*17.))*.154*q.y;
 float shape=exp(-6.*pow(abs(q.x+ripple),2.));
 float alpha=shape*pow(1.-q.y,2.)*smoothstep(.0,.038,q.y)*strength;
 gl_FragColor=vec4(.94,.98,1.,alpha);
 }`})
 let ribbons=[-1,1].map(s=>{
 let mesh=new T.Mesh(geom(data,indices,uv),material)
 mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh);return mesh})
 const boat=new T.Group(),ghost=new T.Group(),cam=new T.PerspectiveCamera()
 return (t,camera,play)=>{
 let s=T.MathUtils.smoothstep
 let a=.44*s(t,4.1,6.5)*(1-s(t,8.1,10.3))+.58*s(t,25.8,28.3)*(1-s(t,31,33.8))+.33*s(t,34,38)
 material.uniforms.strength.value=a;material.uniforms.t.value=t
 for(let mesh of ribbons)mesh.visible=!play&&a>.001
 if(play||a<=.001)return
 let prev=[]
 for(let i=0;i<=count;i++){
 let v=i/count
 pose(t-1.46*v,boat,ghost,cam,null)
 for(let j=0;j<2;j++){
 let tip=V((j?1:-1)*5.11,.116,3.04).applyQuaternion(ghost.quaternion).add(ghost.position)
 tip.y+=v*(v+.25*Math.sin(v*21-t*3.2+j));tip.x+=v*v*Math.sin(v*13-t*2.5+j)*.42
 let dir=prev[j]?tip.clone().sub(prev[j]):V(0,0,1).applyQuaternion(ghost.quaternion)
 let side=dir.cross(tip.clone().sub(camera.position)).normalize().multiplyScalar(.096+v*1.06)
 let attr=ribbons[j].geometry.attributes.position
 attr.setXYZ(i*2,tip.x-side.x,tip.y-side.y,tip.z-side.z)
 attr.setXYZ(i*2+1,tip.x+side.x,tip.y+side.y,tip.z+side.z)
 prev[j]=tip
 }}
 for(let m of ribbons)m.geometry.attributes.position.needsUpdate=true
 }
}
