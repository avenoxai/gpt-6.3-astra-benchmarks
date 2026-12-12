import * as T from 'three'
import {smooth} from '../route'
import {time,type State} from '../sim'
import {physique} from './spine'
import {adult,omen} from './motion'

// Back faces store the exit depth along the light ray. R is coverage, G is
// coverage-weighted depth. Mip levels soften edges without darkening the animal.
export const passage=`
 uniform mat4 fromEye;
 uniform sampler2D trace;
 uniform vec2 eclipse;
 uniform vec4 upY;
 vec3 cover(vec3 col,float z){
   if(eclipse.x<=.0)return col;
   vec3 viewPoint=vec3((2.*co-1.)*invScale,-1.)*z;
   // A ray through a tear still passes across a thin layer of mist below the hull.
   float endY=dot(upY,vec4(viewPoint,1.));
   if(endY< -3.){
     float contact=(upY.w+3.)/(upY.w-endY);
     viewPoint*=contact;
     z*=contact;
   }
   if(z>460.)return col;
   vec3 q=(fromEye*vec4(viewPoint,1.)).xyz*.5+.5;
   if(any(lessThan(q,vec3(.0)))||any(greaterThan(q,vec3(1.))))return col;
   vec2 hit=textureLod(trace,q.xy,eclipse.y).rg;
   float relative=q.z-hit.y/max(.0001,hit.r);
   float blocked=smoothstep(.004,.036,relative);
   float fade=1.-smoothstep(.39,.5,max(abs(q.x-.5),abs(q.y-.5)));
   float yWorld=dot(upY,vec4(viewPoint,1.));
   float mist=mix(1.,.71,smoothstep(8.,28.,-endY));
   float shadow=mist*(1.-smoothstep(11.,19.,yWorld))*hit.r*blocked*fade*eclipse.x*(1.-smoothstep(200.,459.,z));
   float luminous=smoothstep(.25,1.03,max(col.r,max(col.g,col.b)));
   return mix(col,col*vec3(.194,.272,.427)+vec3(.001,.002,.004),shadow*(1.-luminous*.93));
 }`
export function shadow(renderer:T.WebGLRenderer,geo:T.BufferGeometry,camera:T.Camera){
 const map=new T.WebGLRenderTarget(512,512,{minFilter:T.LinearMipMapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true})
 const sky=new T.Scene(),light=new T.OrthographicCamera(-88,88,88,-88,1,560)
 const whale=physique(geo,`void main(){gl_FragColor=vec4(1.,gl_FragCoord.z,0.,1.);}`,{})
 whale.skin.material.side=T.BackSide
 light.up.set(0,0,-1)
 sky.add(whale.skin)
 sky.background=new T.Color(0)
 const power=new T.Vector2(0,2.86),transform=new T.Matrix4(),point=new T.Vector3(),offset=new T.Vector3()
 const uniforms={upY:{value:new T.Vector4()},fromEye:{value:transform},eclipse:{value:power},trace:{value:map.texture}}
 const disabled=location.search.includes('noeclipse')
 function draw(g:State){
  const t=time(g),a=t-g.mother
  const intro=t<0
  power.x=intro?smooth(-3.25,-2.6,t)*(1-smooth(-.48,-.06,t)):g.mother<0?0:smooth(3.1,4.96,a)*(1-smooth(8.96,11.2,a))
  if(disabled)power.x=0
  if(!power.x)return
  power.y=intro?2.88:2.59
  whale.move(intro?omen(t):adult(g))
  const r=intro?71:118
  light.left=light.bottom=-r;light.right=light.top=r;light.updateProjectionMatrix()
  point.set(g.x,4,-g.s)
  if(intro)offset.set(.141,1,-.144)
  else offset.set(.24,1,-3.21)
  light.position.copy(point).addScaledVector(offset.normalize(),260)
  light.lookAt(point)
  const prev=renderer.getRenderTarget()
  renderer.setRenderTarget(map);renderer.render(sky,light);renderer.setRenderTarget(prev)
  camera.updateMatrixWorld()
  const e=camera.matrixWorld.elements
  uniforms.upY.value.set(e[1],e[5],e[9],e[13])
  transform.copy(light.projectionMatrix).multiply(light.matrixWorldInverse).multiply(camera.matrixWorld)
 }
 return {uniforms,draw}
}
