import * as T from 'three'

// Heat from the ship lifts mist locally. The densest fog keeps its original
// range on the channel marks, obstructions, and distant shore.
export function warmHull(root:T.Object3D,amount:number){
 const visited=new Set<T.Material>()
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const group=Array.isArray(o.material)?o.material:[o.material]
  for(const m of group as T.Material[]){
   if(visited.has(m)||m instanceof T.ShaderMaterial)continue
   visited.add(m)
   const base=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+' sea mist '+amount
   m.onBeforeCompile=function(program,renderer){
    base.call(this,program,renderer)
    const source=T.ShaderChunk.fog_fragment.replaceAll('fogDensity','localDensity')
    program.fragmentShader=program.fragmentShader.replace('#include <fog_fragment>',`
     #if defined(USE_FOG) && defined(FOG_EXP2)
      float hullHeat=smoothstep(.006,.033,fogDensity)*(1.-smoothstep(45.,86.,vFogDepth));
      float localDensity=fogDensity*(1.-hullHeat*${amount.toFixed(3)});
     #endif
     ${source}
    `)
   }
  }
 })
}

// Sample moving bands at three depths in world space. The luma variation
// follows the camera ray and the surface wind, so it survives a mouse pan.
export const banks=`
 uniform sampler2D mistTile;
 uniform vec2 invScale;
 varying vec2 co;
 uniform mat4 mistEye;
 uniform vec4 mistFlow;
 uniform vec3 mistLight;
 void main(){
  vec3 ro=mistEye[3].xyz;
  vec3 viewDir=vec3((co*2.-1.)*invScale,-1.);
  vec3 ray=normalize(mat3(mistEye)*viewDir);
  vec3 layers=vec3(0.);
  for(int j=0;j<3;j++){
   float k=float(j);
   float r=13.5+k*(10.+k*3.25);
   vec3 p=ro+ray*r;
   float phase=fract(.163*mistFlow.z+k*.37);
   float blend=.5-.5*cos(phase*6.283185);
   vec2 wind=mistFlow.xy*(2.17+.35*k);
   vec2 origin=p.xz+vec2(1.14-k*.85,1.19+k*.72)*p.y;
   vec2 folds=textureLod(mistTile,(p.xz+vec2(-p.y*2.27,p.y*1.61)
               +vec2(.32,1.84)*mistFlow.z)/108.,.52).rg-.5;
   origin+=folds*2.2;
   vec2 u=origin/119.+vec2(.1,.13)*k;
   vec2 drift=(wind+vec2(.31,-.29))/119.;
   vec4 a=textureLod(mistTile,u-drift*(phase-.5),.4);
   vec4 b=textureLod(mistTile,u-drift*(fract(phase+.5)-.5)+vec2(.326,.184),.4);
   vec4 q=mix(b,a,blend);
   float soft=.63*q.r+.37*q.g+.13*folds.r;
   float layer=1.-smoothstep(3.,18.,abs(p.y-6.-k*1.4+(q.b-.5)*12.));
   layers[j]=(soft-.43)*(.11+.52*layer);
  }
  float back=pow(max(dot(ray,mistLight),0.),6.);
  gl_FragColor=vec4(layers,back);
 }
`
// Preserve the full-resolution depth edge. Only the smooth air density
// along the three intervals is interpolated between the cheaper samples.
export const bank=`
 uniform sampler2D mistLayers;
 vec3 mistBank(vec3 rgb,float stop){
  float amount=smoothstep(.006,.038,haze)*1.25;
  if(amount<.001||stop<6.)return rgb;
  float d=stop*length(vec3((co*2.-1.)*invScale,-1.));
  vec4 air=texture2D(mistLayers,co);
  float back=air.a;
  vec3 ground=smoothstep(vec3(-6.),vec3(10.),vec3(d)-vec3(13.5,26.75,46.5));
  float bias=dot(ground,air.rgb);
  float depth=smoothstep(27.,59.,d);
  vec3 cool=vec3(.108,.155,.19);
  vec3 sun=vec3(.21,.123,.06)*back;
  float extinction=clamp(bias*amount,-.26,.40)*(.255+.745*depth);
  vec3 f=rgb+(cool+sun)*extinction+vec3(.021,.004,-.011)*back*amount*depth;
  return max(f,vec3(.0));
 }
`
