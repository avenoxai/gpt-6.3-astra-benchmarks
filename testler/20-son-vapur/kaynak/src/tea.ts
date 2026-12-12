import {clink} from './air/cutlery'
import {setTable} from './air/table'
import {infusion} from './air/infusion'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {turbulence} from './turbulence'
import {clip,smooth} from './route'
import {time,type State} from './sim'
export const teaAt=new T.Vector3(-1.36,5.5425,-5.365)
export const ticks=[34/60,69/60]
const surface=.0967
const V=T.Vector3
const flat=`
 varying vec2 st;
 void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const fragment=`
 varying vec2 st;
 uniform float t;
 uniform sampler2D reflection;
 uniform vec2 impacts,first,second,handle;
 uniform vec2 glint;
 uniform vec2 eye;
 uniform float presence;
 uniform float surfaceLight;
 vec2 ring(vec2 x,vec2 contact,float age){
  vec2 a=x-contact;
  float r=length(a);
  float front=r-age*5.1;
  float fade=exp(-max(age,0.)*2.28);
  float signal=smoothstep(-.023,.02,age);
  float strength=exp(-abs(front)*1.84)+.36*exp(-abs(front+1.)*1.32);
  return a/max(.001,r)*strength*fade*signal*cos(30.*front);
 }
 void main(){
  float r=length(st);

  vec2 v=ring(st,first,t-impacts.x)+.73*ring(st,second,t-impacts.y);
  vec2 q=st;
  q+=.052*v;
  q+=.009*vec2(sin(st.y*19.+5.25*t+st.x*7.),sin(st.x*16.-t*6.4+st.y*3.));
  float bend=smoothstep(.66,.997,r);
  q+=.076*st*bend;
  vec2 uv=.5+vec2(q.y,q.x)*vec2(.54,.56)+eye;
  vec3 image=texture2D(reflection,uv).rgb;
  float light=.25+.75*smoothstep(-.95,.9,-q.x+.16*q.y);
  vec3 brew=mix(vec3(.038,.002,.0006),vec3(.29,.031,.003),light*light);
  brew+=vec3(.19,.028,.002)*smoothstep(.61,.98,r);
  float gleam=pow(1.-abs(clamp(.67*q.x-.44*q.y+.02,-1.,1.)),42.);
  vec3 col=brew*.49+image*vec3(1.26,.91,.71)*(.8-smoothstep(.59,.98,r)*.71)*presence*surfaceLight;
  col+=vec3(.94,.42,.15)*(gleam*.033+dot(v,v)*.25+smoothstep(.979,.999,r)*.062);
  vec2 d=st-handle;
  float across=dot(d,vec2(-glint.y,glint.x));
  float along=dot(d,glint);
  float trail=exp(-abs(along)*6.9)*smoothstep(-.035,.021,along)*(1.-smoothstep(.066,.113,abs(across)));
  col=mix(col,vec3(.048,.021,.011),trail*.82);
  col+=vec3(.51,.31,.146)*trail*(.16+exp(-192.*abs(across-.056)));
  float seam=length(d/vec2(.049,.115));
  col*=1.-.71*exp(-abs(seam-.8)*3.);
  col+=vec3(.45,.21,.075)*exp(-43.*abs(seam-1.07));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
const vitreous=`
 varying vec3 view;
 varying vec3 outward;
 varying vec3 local;
 uniform sampler2D reflection;
 uniform sampler2D field;
 uniform sampler2D backdrop;
 uniform vec2 pixels;
 uniform float macro;
 uniform float presence;
 void main(){
  vec3 v=normalize(view),n=normalize(outward);
  float f=pow(1.-abs(dot(n,v)),3.12);
  vec3 ray=reflect(-v,n);
  vec2 env=vec2(.5+atan(ray.z,ray.x)*.15915494,.5+asin(clamp(ray.y,-1.,1.))*.31831);
  vec3 town=texture2D(reflection,vec2(fract(env.x*3.),env.y)).rgb;
  float stripe=pow(abs(dot(ray,normalize(vec3(-.7,.04,.7)))),34.);
  float back=pow(max(.0,dot(ray,normalize(vec3(-.82,.51,-.22)))),68.);
  float glint=pow(max(.0,dot(ray,normalize(vec3(.2,.92,.34)))),164.);
  float seed=texture2D(field,vec2(atan(local.z,local.x)*.41,local.y*8.6)).r;
  vec3 sky=mix(vec3(.11,.14,.23),vec3(.98,.78,.48),smoothstep(-.08,.3,ray.y));
  vec3 col=sky*(.42+f)+town*.61*presence+vec3(1.,.85,.66)*(stripe*1.11+back*2.4+glint*2.1);
  float alpha=clamp(.054+.61*f+.36*stripe+.61*back+.76*glint+(seed-.5)*.035,.035,.86);
  vec2 loc=gl_FragCoord.xy/pixels;
  vec3 worldN=mat3(viewMatrix)*n;
  float foot=1.-smoothstep(.011,.019,local.y);
  vec2 offset=(.011+.018*foot)*worldN.xy*(.61+f);
  vec3 transmitted=texture2D(backdrop,clamp(loc+offset,vec2(.002),vec2(.998))).rgb;
  float catchlight=pow(1.-abs(sin((ray.x+ray.y*.34)*3.3+.53)),19.)*smoothstep(.21,.68,abs(ray.y));
  col+=vec3(1.75,1.31,.88)*catchlight*(.15+foot*.37);
  float mixed=clamp(alpha+foot*.134+catchlight*.23,.012,.92);
  gl_FragColor=vec4(mix(col,mix(transmitted*vec3(.98,.99,.99),col,mixed),macro),mix(mixed,1.,macro));

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
function glassShader(uniforms:Record<string,T.IUniform>){
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.FrontSide,uniforms,
  vertexShader:`
   varying vec3 outward;
   varying vec3 view;
   varying vec3 local;
   void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    local=position;outward=mat3(modelMatrix)*normal;view=cameraPosition-w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
   }`,
  fragmentShader:vitreous})
}
export async function teaService(renderer:T.WebGLRenderer,scene:T.Scene,ferry:T.Group,params:URLSearchParams){
 const {scene:tray}=await new GLTFLoader().loadAsync('/tea.glb')
 tray.position.copy(teaAt)
 tray.name='Kaptanın çayı'
 ferry.add(tray)
 const camera=new T.PerspectiveCamera(61,1.29,.05,450)
 const res=params.has('capture')?1536:864
 const mirror=new T.WebGLRenderTarget(Math.round(res*1.29),res,{type:T.HalfFloatType,samples:2})
 const backdrop=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2})
 const uniforms={
  backdrop:{value:backdrop.texture},pixels:{value:new T.Vector2()},macro:{value:0},
  reflection:{value:mirror.texture},field:{value:turbulence()},presence:{value:1},t:{value:0},
  first:{value:new T.Vector2()},second:{value:new T.Vector2()},handle:{value:new T.Vector2()},glint:{value:new T.Vector2()},
  eye:{value:new T.Vector2()},impacts:{value:new T.Vector2(...ticks)},surfaceLight:{value:1}
 }
 const glass=glassShader(uniforms)
 const brass=new T.MeshStandardMaterial({color:0xe8a554,metalness:.84,roughness:.16,envMapIntensity:2.25,side:T.DoubleSide})
 const bowl=new T.Group()
 bowl.name='Kaşık';bowl.position.y=.015;tray.add(bowl)
 const spoons:T.Mesh[]=[]
 const cutlery=new T.MeshStandardMaterial({color:0xd6e2ed,metalness:.83,roughness:.176,envMapIntensity:2.83,side:T.DoubleSide})
 cutlery.onBeforeCompile=(shader)=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
    vec3 angle=reflect(-normalize(vViewPosition),normal);
    float band=pow(1.-abs(sin(angle.x*3.1+angle.z*.93)),5.);
    float sky=smoothstep(-.25,.58,angle.y);
    outgoingLight+=mix(vec3(.065,.057,.061),vec3(.45,.48,.57),sky)+vec3(.92,.73,.54)*band;
    #include <opaque_fragment>
  `)
 }
 const liquid=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
  vertexShader:`varying vec3 p;varying vec3 n;varying vec3 v;
  void main(){p=position;n=mat3(modelMatrix)*normal;v=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 p;varying vec3 n;varying vec3 v;
   void main(){
    float edge=pow(1.-abs(dot(normalize(n),normalize(v))),1.9);
    float light=clamp(.21+edge*.70+.21*smoothstep(.088,.097,p.y)+.31*(1.-smoothstep(.014,.03,p.y)),0.,1.);
    vec3 col=mix(vec3(.051,.0021,.0005),vec3(.66,.077,.002),pow(light,2.15));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 tray.traverse(item=>{
  if(!(item instanceof T.Mesh))return
  const mat=item.material as T.MeshStandardMaterial
  mat.side=T.DoubleSide
  if(mat.name==='Glass'){item.material=glass;item.renderOrder=17}
  else if(item.name==='Meniscus')item.material=new T.MeshStandardMaterial({color:0x6d2308,side:T.DoubleSide,roughness:.097,metalness:.39,envMapIntensity:1.34})
  else if(mat.name==='Tea')item.material=liquid
  else if(mat.name==='Gilt')item.material=brass
  else if(mat.name==='Silver')item.material=cutlery
  else{mat.roughness=.25;mat.envMapIntensity=1.1}
  if(item.name.startsWith('Spoon'))spoons.push(item)
  item.castShadow=false;item.receiveShadow=true
 })
 for(const piece of spoons){piece.position.set(0,0,0);bowl.add(piece)}
 const metal=clink(tray,bowl,spoons,ticks)
 uniforms.first.value.copy(metal.one);uniforms.second.value.copy(metal.two)
 const tea=new T.Mesh(new T.CircleGeometry(.02737,128),new T.ShaderMaterial({vertexShader:flat,fragmentShader:fragment,uniforms}))
 tea.rotation.x=-Math.PI*.5;tea.position.y=surface;tray.add(tea)
 const contact=new T.Mesh(new T.PlaneGeometry(.184,.17),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
  vertexShader:flat,fragmentShader:`varying vec2 st;
   void main(){
    float w=1.-smoothstep(.35,.96,length(st));
    gl_FragColor=vec4(.022,.005,.003,.66*w);
   }`}))
 contact.rotation.x=-Math.PI/2;contact.position.set(.006,.00046,.002);contact.renderOrder=13;tray.add(contact)
 const deskLight=new T.PointLight(0xffb96c,.055,1.27,2)
 deskLight.position.set(-.25,.25,-.03);tray.add(deskLight)
 const local=new V(),world=new V(),target=new V()
 const steam=infusion(tray)
 const focus={value:0}
 setTable(tray)
 function update(g:State,eye:T.PerspectiveCamera,clock=time(g),cabin=false){
  tray.updateWorldMatrix(true,false)
  local.copy(eye.position);tray.worldToLocal(local)
  const distance=local.length()
  world.set(0,surface,0);tray.localToWorld(world)
  const projected=target.subVectors(world,eye.position).applyQuaternion(eye.quaternion.clone().invert())
  const deflect=Math.hypot(projected.x,projected.y)/Math.max(.001,-projected.z)
  focus.value=distance<.63&&deflect<.63?-projected.z+.51*smooth(.2,.63,deflect):0
  tray.visible=distance<11
  deskLight.intensity=distance<1.6?.057:0
  if(!tray.visible)return
  uniforms.t.value=clock;steam(clock,distance)
  uniforms.handle.value.copy(metal.move(clock))
  uniforms.glint.value.set(local.x,-local.z+.36*(local.y-surface)).normalize()
  const presence=1-smooth(.44,cabin?1.6:2.4,distance)
  uniforms.presence.value=presence
  uniforms.macro.value=1-smooth(.43,.69,distance)
  if(presence===0)return
  camera.position.copy(world)
  const yaw=Math.atan2(local.z,Math.max(.001,local.x))
  camera.up.set(0,1,0)
  target.set(-8,2.23,-.66-Math.sin(yaw)*1.8)
  tray.localToWorld(target)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  uniforms.eye.value.set(.055*Math.sin(yaw),.047*(local.y-surface)/distance)
  const saved=renderer.getRenderTarget(),cast=renderer.shadowMap.autoUpdate
  const mask=ferry.visible
  ferry.visible=false
  renderer.shadowMap.autoUpdate=false
  renderer.setRenderTarget(mirror);renderer.render(scene,camera)
  ferry.visible=mask
  if(uniforms.macro.value>0){
   const {width,height}=renderer.domElement
   uniforms.pixels.value.set(width,height)
   backdrop.setSize(Math.round(width*.84),Math.round(height*.84))
   glass.visible=false
   renderer.setRenderTarget(backdrop);renderer.render(scene,eye)
   glass.visible=true
  }
  renderer.setRenderTarget(saved)
  renderer.shadowMap.autoUpdate=cast
 }
 return {tray,focus,update,uniforms,mirror,bowl}
}
