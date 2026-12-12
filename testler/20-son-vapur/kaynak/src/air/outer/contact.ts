import * as T from 'three'
import {type State,time} from '../../sim'
import {turbulence} from '../../turbulence'

// A small, feathered contact patch. Reproject onto the same moving cloud
// sheet as the keel. Moon-blue curls form behind the blades, never a trail
// of bright dots that might be mistaken for the fairway.
export function contact(){
 const uniforms={
  field:{value:turbulence()},
  motion:{value:new T.Vector3()},
  cell:{value:new T.Vector2()},
  pulse:{value:new T.Vector3()},
  ferry:{value:new T.Vector4()}
 }
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-.006,
  vertexShader:`
   uniform sampler2D field;
   uniform vec4 ferry;
   uniform vec3 motion;
   uniform vec2 cell;
   uniform vec3 pulse;
   varying vec2 coord;
   varying float visibility;
   void main(){
    float t=motion.x;
    vec2 k=(cell+position.xz)/121.;
    vec2 k3=k*k*k;
    vec2 p=cameraPosition.xz+k*49.+k3*150.+k3*k3*k3*845.;
    vec2 delta=p-modelMatrix[3].xz;
    coord=vec2(dot(delta,modelMatrix[0].xz),dot(delta,modelMatrix[2].xz));
    vec2 q=p+vec2(-t*.23+4.*sin(p.y*.021+t*.09),t*.86+.44*cos(p.x*.087+t*.38));
    vec4 a=textureLod(field,q/121.,0.);
    vec4 b=textureLod(field,q/59.+a.rg*.064,0.);
    vec2 d=p-ferry.xy;
    vec2 local=abs(vec2(dot(d,ferry.zw),dot(d,vec2(-ferry.w,ferry.z))));
    float close=smoothstep(8.,45.,length(local*vec2(1.,.52)));
    float swell=(a.r-.5)*3.8+(b.g-.5)*1.35+(b.b-.55)*.87;
    float wave=distance(p,pulse.xy)-pulse.z*55.;
    float echo=smoothstep(.0,.28,pulse.z)*(1.-smoothstep(2.6,5.,pulse.z));
    float y=-.379+mix(.12,1.,close)*swell;
    y+=.46*smoothstep(0.,2.,local.x)*exp(-.16*local.x-.125*local.y);
    y+=echo*(.51*exp(-abs(wave)*.62)-.37*exp(-abs(wave+2.)*.48));
    vec3 v=vec3(p.x,y,p.y);
    visibility=1.-smoothstep(74.,159.,distance(cameraPosition,v));
    gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
   }`,
  fragmentShader:`
   uniform sampler2D field;
   uniform vec3 motion;
   varying vec2 coord;
   varying float visibility;
   void main(){
    vec2 p=coord;
    if(abs(p.x)>5. || abs(p.y)>6.5) discard;
    float u=abs(p.x),z=p.y,t=motion.x;
    vec4 billow=texture2D(field,(p-vec2(t*.07,t*.46))*.145);
    float keel=exp(-.373*p.x*p.x-.084*z*z);
    float curl=u-.19*max(z+3.,0.)-.78+.32*(billow.g-.5);
    float streak=exp(-17.*curl*curl)*smoothstep(-4.,-1.,z)*(1.-smoothstep(1.,6.,z));
    vec2 eddy=vec2(u-3.37,z-.52-.48*sin(motion.z-.45));
    float blade=exp(-dot(eddy,eddy)*1.82)*smoothstep(-.55,1.,cos(motion.z-.79));
    float foam=motion.y*(streak*.27+blade*.46)*smoothstep(.08,.85,billow.g);
    float light=exp(-dot(p-vec2(0.,1.24),p-vec2(0.,1.24))*.51);
    float shade=keel*(.48+.29*billow.r);
    vec3 rgb=vec3(.012,.014,.037)+vec3(.27,.07,.008)*light*(.51+billow.g);
    vec3 color=mix(rgb,vec3(.34,.46,.65),foam/(.001+shade+foam));
    gl_FragColor=vec4(color,visibility*(foam+shade));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 mat.forceSinglePass=true
 const geo=new T.PlaneGeometry(38,38,38,38).rotateX(-Math.PI/2)
 const mesh=new T.Mesh(geo,mat)
 mesh.renderOrder=3.5
 geo.boundingSphere=new T.Sphere(new T.Vector3(),8)
 // Use exactly the parent cloud grid, a warped 242-cell square translated
 // with the active lens. An independently sampled plane would cross through
 // it between crests and cause flickering slivers, especially from the deck.
 function index(v:number){
  let l=-121,h=121
  while(l<h){
   const i=(l+h)>>1,k=i/121
   if(k*49+k**3*150+k**9*845<v)l=i+1
   else h=i
  }
  return l
 }
 mesh.onBeforeRender=(_renderer,_scene,camera)=>{
  const m=mesh.matrixWorld.elements
  uniforms.cell.value.set(index(m[12]-camera.position.x),index(m[14]-camera.position.z))
 }
 return {mesh,update:(g:State,drive:number,phase:number)=>{
  const t=time(g)
  uniforms.motion.value.set(t,drive,phase)
  uniforms.pulse.value.set(g.hx,-g.hs,t-g.horn)
  uniforms.ferry.value.set(g.x,-g.s,Math.cos(g.a),Math.sin(g.a))
 }}
}
