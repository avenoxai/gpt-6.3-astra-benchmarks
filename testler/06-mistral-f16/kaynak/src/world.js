import * as T from './three.module.js'
import {HDRLoader} from './HDRLoader.js'
import {PI,V} from './form.js'
import {carrier} from './ship.js'
import {falcon} from './planes.js'
import {sea,light,azimuth} from './ocean.js'
import {wisps} from './vapor.js'
import {pose} from './motion.js'

function finish(renderer,film){
 let width=1,height=1
 let full=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:film?4:2})
 full.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 let small=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
 let a=small(),b=small(),c=small()
 let cam=new T.OrthographicCamera(-1,1,1,-1,0,2),quad=new T.Mesh(new T.PlaneGeometry(2,2))
 quad.frustumCulled=false
 let sh=(uniforms,fragmentShader)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 q;'+fragmentShader})
 let blur=sh({tex:{value:null},scale:{value:new T.Vector2()},first:{value:false}},`
 uniform vec2 scale;uniform sampler2D tex;uniform bool first;
 void main(){vec3 col=vec3(0.);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 vec3 z=texture2D(tex,q+scale*vec2(float(i),float(j))).rgb;
 if(first)z=max(vec3(0.),min(z,vec3(15.))-.83);col+=z;}
 gl_FragColor=vec4(col/9.,1.);}`)
 let resolve=sh({dmap:{value:full.depthTexture},pixel:{value:new T.Vector2()},focus:{value:21.},src:{value:full.texture},a:{value:a.texture},b:{value:b.texture},c:{value:c.texture},tm:{value:0}},`
 uniform sampler2D src,a,b,c,dmap;uniform float tm,focus;uniform vec2 pixel;
 float Z(vec2 uv){return .23/(1.-texture2D(dmap,uv).r*(1.-.23/11100.));}
 vec3 lens(vec2 uv){
 float z=Z(uv);vec3 center=texture2D(src,uv).rgb;
 float radius=min(3.2,abs(focus/z-1.)*1.16)*smoothstep(0.,.5,abs(focus/z-1.));
 vec3 sum=center;float weight=1.;
 vec2 o=vec2(1.,0.);
 float occ=0.;
 for(int i=0;i<12;i++){
 o=mat2(-.73737,.67549,-.67549,-.73737)*o;
 float f=(float(i)+.5)/12.;
 vec2 delta=o*pixel*sqrt(f);
 vec2 sampleUV=uv+delta*radius;
 float d=Z(sampleUV);
 float w=smoothstep(-.29,-.04,d/z-1.);
 weight+=w;sum+=w*texture2D(src,sampleUV).rgb;
 float spread=clamp(432./z,3.,24.);
 vec2 radial=delta*spread;
 float da=z-Z(uv+radial),db=z-Z(uv-radial);
 occ+=clamp((da+db)*3./(z*.003+.38*f)-.07,0.,1.)*(1.-smoothstep(.64,1.7,max(abs(da),abs(db))));
 }
 return sum/weight*(1.-.041*occ*(1.-smoothstep(46.,148.,z)));
 }
 vec3 grade(vec3 v){
 v=max(vec3(0.),v-.006);
 vec3 l=(v*(2.51*v+.03))/(v*(2.43*v+.59)+.14);
 return mix(l,vec3(dot(l,vec3(.214,.711,.075))),.069);
 }
 void main(){
 vec3 col=lens(q);
 col+=.092*texture2D(a,q).rgb+.133*texture2D(b,q).rgb+.15*texture2D(c,q).rgb;
 vec2 p=q-.5;
 col*=.746*(1.05-.74*dot(p,p));
 col=grade(col*vec3(1.062,1.015,.991));
 col=pow(col,vec3(.464));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy+tm,vec2(.06711056,.00583715))))-.5;
 col+=.012*grain;gl_FragColor=vec4(col,1.);
 }`)
 function pass(to,from,factor){
 quad.material=blur;let u=blur.uniforms;u.tex.value=from.texture;u.first.value=from===full
 u.scale.value.set(factor/from.width,factor/from.height)
 renderer.setRenderTarget(to);renderer.render(quad,cam)}
 return {
 size(w,h){width=w;height=h;renderer.setSize(w,h,false)
 resolve.uniforms.pixel.value.set(1/w,1/h);full.setSize(w,h);a.setSize(w>>2,h>>2);b.setSize(w>>4,h>>4);c.setSize(w>>5,h>>5)},
 draw(s,cam,t,focus){
 resolve.uniforms.focus.value=focus
 renderer.setRenderTarget(full);renderer.render(s,cam)
 pass(a,full,1.26);pass(b,a,1.37);pass(c,b,1.215)
 quad.material=resolve;resolve.uniforms.tm.value=t*14
 renderer.setRenderTarget(null);renderer.render(quad,new T.OrthographicCamera(-1,1,1,-1,0,2))}
 }
}
function environment(hdr){
 let w=1024,h=512,src=hdr.image,buf=new Uint16Array(w*h*4)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 let k=(j*w+i)*4,x=Math.floor(((i/w+azimuth+1.5)%1)*src.width),y=Math.floor(j/h*src.height)
 if(j<h*.502)buf.set(src.data.subarray((y*src.width+x)*4,(y*src.width+x)*4+4),k)
 else{buf[k]=10169;buf[k+1]=11544;buf[k+2]=12212;buf[k+3]=15360}
 }
 let cube=new T.DataTexture(buf,w,h,T.RGBAFormat,T.HalfFloatType);cube.flipY=true;cube.mapping=T.EquirectangularReflectionMapping;cube.magFilter=cube.minFilter=T.LinearFilter;cube.needsUpdate=true;return cube
}
export async function setup(canvas,film,w,h){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:film})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.info.autoReset=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,w/h,.23,11100)
 let post=finish(renderer,film);post.size(w,h)
 let ready=new HDRLoader().loadAsync('./assets/sky.hdr')
 let hero=falcon(),ship=carrier();scene.add(hero,ship)
 let hdr=await ready;hdr.wrapS=T.RepeatWrapping;hdr.minFilter=T.LinearMipmapLinearFilter;hdr.generateMipmaps=true;hdr.needsUpdate=true
 scene.environment=environment(hdr);scene.environmentIntensity=.925
 scene.fog=new T.FogExp2(0xb8d1da,.0017)
 let sun=new T.DirectionalLight(0xffdaa6,5.085)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(film?4096:2048)
 Object.assign(sun.shadow.camera,{left:-168,right:168,top:135,bottom:-135,near:1,far:716})
 sun.shadow.normalBias=.062;sun.shadow.bias=-.000074;sun.shadow.camera.updateProjectionMatrix()
 scene.add(sun,sun.target,new T.HemisphereLight(0xd1ebff,0x81bccc,.69))
 let water=sea(scene,hdr,film),trail=wisps(scene)
 function frame(t,play=null,orbit=null){
 renderer.info.reset()
 pose(t,ship,hero,camera,play)
 if(orbit){
 let aim=orbit.deck?ship.position.clone().add(V(0,23,0)):hero.position.clone()
 let {a,e,r}=orbit
 camera.position.copy(aim).add(V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(r))
 camera.position.y=Math.max(camera.position.y,3.45);camera.lookAt(aim);camera.fov=38;camera.updateProjectionMatrix()
 }
 if(!film&&camera.aspect<1.72){
 camera.fov=360/Math.PI*Math.atan(Math.tan(camera.fov*Math.PI/360)*1.72/camera.aspect)
 camera.updateProjectionMatrix()}
 sun.target.position.copy(ship.position).y=16;sun.position.copy(sun.target.position).addScaledVector(light,360)
 scene.fog.density=.00171-.00117*T.MathUtils.smoothstep(t,22,34)
 water(t,ship,hero);trail(t,camera,play)
 let focus=Math.min(420,camera.position.distanceTo(hero.position))
 if(!play&&!orbit&&t>=18.6&&t<26.8){
 let g=40-20*T.MathUtils.smoothstep(t,19.5,21.6)
 focus=T.MathUtils.lerp(focus,g,T.MathUtils.smootherstep(t,18.6,19.8))}
 post.draw(scene,camera,t,orbit?.deck?orbit.r:focus)
 }
 frame(0);await renderer.compileAsync(scene,camera);frame(22);frame(0);renderer.getContext().finish()
 function resize(w,h){camera.aspect=w/h;camera.updateProjectionMatrix();post.size(w,h)}
 return {frame,renderer,camera,ship,hero,resize}
}
