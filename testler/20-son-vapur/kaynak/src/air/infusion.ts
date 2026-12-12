import * as T from 'three'
import {random,smooth} from '../route'
import {turbulence} from '../turbulence'
/** Fine surface foam, refractive condensation and the last trace of steam.
 * Units match Blender. Each bubble rests against the glass or the handle.
 */
export function infusion(root:T.Group){
 const rand=random(161291),frame=new T.Object3D()
 const beads=new T.InstancedMesh(new T.SphereGeometry(1,10,6),new T.MeshStandardMaterial({
  color:0x774117,metalness:.61,roughness:.107,envMapIntensity:3.7,transparent:true,opacity:.74,depthWrite:false
 }),132)
 const points=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:new T.Color(2.1,1.52,.91)}),132)
 for(let i=0;i<132;i++){
  const group=i%6
  const r=.000082+.00041*rand()**2
  const a=[1.03,2.77,.11,.17,4.47,4.55][group]+(rand()-.5)*.53
  const radius=.02729-rand()**2*.00128
  const x=radius*Math.cos(a),z=radius*Math.sin(a)
  frame.position.set(x,.09687,z)
  frame.scale.set(r,r*.62,r);frame.updateMatrix()
  beads.setMatrixAt(i,frame.matrix)
  frame.position.set(x-r*.21,.09687+r*.575,z-r*.32)
  frame.scale.setScalar(r*.17);frame.updateMatrix();points.setMatrixAt(i,frame.matrix)
 }
 beads.renderOrder=15;root.add(beads,points)
 const mist=new T.Group()
 const t={value:0},visibility={value:1}
 for(let i=0;i<3;i++){
  const mat=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{t,phase:{value:i*3.7},visibility,field:{value:turbulence()}},
   vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
   varying vec2 st;
   uniform float phase,t,visibility;
   uniform sampler2D field;
   void main(){
    float y=st.y;
    float rise=y-.31*t;
    float sway=.081*sin(7.8*rise+phase+.4*t)+.061*cos(14.3*rise+t);
    float x=st.x-.5+y*.25+sway*(.31+y);
    vec2 p=vec2(x*.3,rise*.52)+phase*.09;
    vec3 smoke=texture2D(field,p).rgb;
    float strand=1.-smoothstep(.0,.102+.32*y,abs(x+(smoke.g-.5)*(.173+.42*y)));
    float veil=smoothstep(.0,.09,y)*(1.-smoothstep(.14,.98,y));
    float fine=smoothstep(.3,.84,texture2D(field,p*2.+smoke.rg*.18).g);
    float alpha=veil*strand*(.014+.06*fine)*visibility;
    gl_FragColor=vec4(.78,.71,.63,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
  })
  mat.forceSinglePass=true
  const plane=new T.Mesh(new T.PlaneGeometry(.061,.121),mat)
  plane.rotation.y=1.3+i*.76;plane.position.set((i-1)*.008,.1573,(i-1)*.0105)
  plane.renderOrder=19;mist.add(plane)
 }
 root.add(mist)
 return (clock:number,distance:number)=>{
  t.value=clock
  visibility.value=1-smooth(1.5,4.5,distance)
  mist.visible=visibility.value>.001;beads.visible=points.visible=distance<1.4
 }
}
