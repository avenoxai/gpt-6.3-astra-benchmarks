import * as T from 'three'
import {turbulence} from '../turbulence'
import {smooth} from '../route'

// The small convex port looks out across the strait. Re-render its view only at arm's length.
export function lens(renderer:T.WebGLRenderer,scene:T.Scene,ferry:T.Group,params:URLSearchParams){
 const panel=ferry.getObjectByName('Lomboz camı') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 if(!panel||params.has('nomirror'))return ()=>{}
 const resolution=params.has('capture')?1280:640
 const mirror=new T.WebGLRenderTarget(resolution,resolution,{type:T.HalfFloatType,samples:2})
 const remote=new T.PerspectiveCamera(102,1,.08,8600)
 const locals={
  harbor:{value:mirror.texture},portView:{value:new T.Matrix4()},amount:{value:0},field:{value:turbulence()}
 }
 const material=panel.material
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,locals)
  shader.vertexShader='varying vec3 portPoint;varying vec3 portPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    portPoint=position;
    portPos=(modelMatrix*vec4(position,1.)).xyz;
  `)
  shader.fragmentShader=`
   varying vec3 portPoint;
   varying vec3 portPos;
   uniform sampler2D harbor;
   uniform sampler2D field;
   uniform mat4 portView;
   uniform float amount;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(amount>.001){
     float portal=floor((portPoint.z+1.89)/1.14);
     vec2 lp=vec2(portPoint.z+1.32-portal*1.14,portPoint.y-1.28)/.171;
     float r=length(lp);
     // Preserve the slight hand-ground curvature of the lens.
     vec2 smudge=texture2D(field,lp*.18+.38).ga-.5;
     vec3 normalW=normalize(vec3(vec4(normal,0.)*viewMatrix));
     vec3 ray=reflect(normalize(portPos-cameraPosition),normalW);
     vec4 proj=portView*vec4(ray,0.);
     vec2 st=proj.xy/max(.01,proj.w);
     st=st*1.39+smudge*.009;
     st.x+=.023*portal;
     vec3 col=texture2D(harbor,st*.5+.5).rgb;
     float visible=(1.-smoothstep(.86,1.,max(abs(st.x),abs(st.y))))*smoothstep(0.,.11,proj.w);
     vec3 base=vec3(.019,.035,.063);
     vec3 reflected=col*vec3(.73,.84,.97)*mix(1.,.69,smoothstep(.0,1.,abs(portal)))*visible;
     float rim=1.-smoothstep(.68,.97,r);
     float salt=pow(max(0.,smudge.x+.22),4.)*(.021+.17*(1.-rim));
     vec3 acc=vec3(.053,.041,.028)*exp(-66.*abs(lp.x+.35*lp.y+.68))+.4*salt;
     outgoingLight=mix(outgoingLight,base*(.5+.5*rim)+reflected*(.62+.38*rim)+.13*outgoingLight+acc,amount);
    }
    #include <opaque_fragment>
   `)
 }
 const here=new T.Vector3(),dir=new T.Vector3(),side=new T.Vector3()
 return (eye:T.PerspectiveCamera)=>{
  here.set(3.11,1.28,-1.32);ferry.localToWorld(here)
  side.set(1,0,0).applyQuaternion(ferry.quaternion)
  dir.subVectors(here,eye.position)
  locals.amount.value=(1-smooth(2.6,5,dir.length()))*smooth(.14,.52,-dir.normalize().dot(side))
  if(locals.amount.value<=.001)return
  dir.reflect(side)
  remote.position.copy(here)
  remote.up.set(0,1,0)
  remote.lookAt(here.add(dir));remote.updateMatrixWorld()
  locals.portView.value.multiplyMatrices(remote.projectionMatrix,remote.matrixWorldInverse)
  const saved=renderer.getRenderTarget(),cast=renderer.shadowMap.autoUpdate
  const mask=ferry.visible
  ferry.visible=false
  renderer.shadowMap.autoUpdate=false
  renderer.setRenderTarget(mirror);renderer.render(scene,remote)
  ferry.visible=mask
  renderer.setRenderTarget(saved);renderer.shadowMap.autoUpdate=cast
 }
}
