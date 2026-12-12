import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {random} from '../route'
import {turbulence} from '../turbulence'
import {cabinTicket} from '../ticket'

const vert=`varying vec2 st;
void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
function radial(root:T.Group,x:number,y:number,z:number,w:number,h:number,color:number,alpha:number){
 const corn=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexShader:vert,
  uniforms:{tint:{value:new T.Color(color)},amount:{value:alpha}},
  fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float amount;
   void main(){float a=1.-smoothstep(.12,1.,length(st));gl_FragColor=vec4(tint,amount*a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`
 }))
 corn.rotation.x=-Math.PI*.5;corn.position.set(x,y,z);corn.renderOrder=11;root.add(corn)
}
export function setTable(root:T.Group){
 cabinTicket(root)
 radial(root,.005,.00673,.0008,.069,.067,0x551909,.86)
 radial(root,.025,.0026,.002,.179,.152,0x200c07,.58)
 radial(root,-.063,.00064,.079,.136,.178,0x1f120b,.35)
 const map=turbulence()
 const sugar=new T.MeshStandardMaterial({color:0xfff0d4,roughness:.86,bumpMap:map,bumpScale:.00184})
 sugar.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float grains=texture2D(bumpMap,vBumpMapUv*1.9).a;
   diffuseColor.rgb*=.76+.44*grains;
   diffuseColor.rgb+=.22*smoothstep(.81,.94,grains);
  `)
 }
 const shape=new RoundedBoxGeometry(.0126,.0125,.014,3,.00132)
 for(const [x,z,r] of [[-.003,.044,.46],[.012,.043,-.14]]){
  const cube=new T.Mesh(shape,sugar)
  cube.position.set(x,.0174,z);cube.rotation.set(.30,r,-.064,'YXZ');root.add(cube)
  radial(root,x,.01167,z,.026,.029,0x5a2b13,.57)
 }
 const rng=random(8793)
 const crumbs=new T.InstancedMesh(new T.OctahedronGeometry(1,0),new T.MeshStandardMaterial({color:0xffe2af,roughness:.8}),72)
 const o=new T.Object3D()
 for(let i=0;i<72;i++){
  const r=.00009+rng()*.00021
  const a=rng()*1.1+.77,dist=.038+rng()*.016
  o.position.set(Math.cos(a)*dist,.0076+(dist-.035)*.3326,Math.sin(a)*dist)
  o.scale.set(r,r*.88,r*1.17);o.rotation.set(i,i*.72,r*10013);o.updateMatrix();crumbs.setMatrixAt(i,o.matrix)
 }
 root.add(crumbs)
 const caustic=new T.Mesh(new T.PlaneGeometry(.16,.114),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:vert,
  fragmentShader:`
   varying vec2 st;
   void main(){
    float r=length(st*vec2(1.,1.36)+vec2(.32,.0));
    float arc=exp(-35.*abs(r-.56));
    float d=1.-smoothstep(.02,.94,length(st));
    float l=d*(.28*arc+.123*exp(-5.*abs(r-.53)));
    gl_FragColor=vec4(1.,.41,.09,l);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}))
 caustic.rotation.x=-Math.PI/2;caustic.position.set(.063,.0029,.006);caustic.renderOrder=12;root.add(caustic)
}
