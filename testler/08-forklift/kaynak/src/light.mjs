import {T,M,A,mat,basic,rand,rng,pick,group,V,set,mesh,box,cy,tor,rod,hose,batch,pi,sign,canvas,shade,plane} from './craft.mjs'
function floorMap(){
 return canvas(4096,4096,(c,w,h)=>{
   c.translate(w/2,h/2);c.scale(w/52,h/52)
   c.lineCap='butt'
   function line(col,width,...pts){
     c.strokeStyle=col;c.lineWidth=width;c.beginPath()
     for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
     c.stroke()
   }
   for(let j=-5;j<=5;j++){
    let p=j*4.5+.7
    for(let k of [0,1]){
     c.save();c.rotate(pi/2*k)
     line('#201d19a0',.023,p,-26,p,26)
     line('#f2eadd6f',.013,p+.019,-26,p+.019,26)
     for(let n=0;n<70;n++){
      let z=rng(-24,24)
      line('#28242377',rng(.006,.041),p,z,p+rng(-.02,.02),z+rand()*.16)
     }
     c.restore()
    }
   }
   for(let j=0;j<288;j++){
    c.save();c.translate(rng(-15,15),rng(-18,19));c.rotate(rand()*pi)
    let r=rng(1.2,5),ar=rng(.4,2.8)
    for(let k=0;k<6;k++){
     let size=r+rng(-.1,.1)
     c.strokeStyle='rgba(23,20,17,'+rng(.013,.062)+')';c.lineWidth=rng(.017,.105)
     c.beginPath();c.arc(0,0,size,0,ar*rand());c.stroke()
    }
    c.restore()
   }
   for(let j=0;j<74;j++){
    let x=rng(-6,7),z=rng(-12,18)
    for(let k=0;k<11;k++){
     let o=rng(-.08,.08)
     line('#1e1b1511',rng(.01,.058),x+o,z,x+rng(-.05,.05)+o,z+rng(.4,3.7))
    }
   }
   const yellow='#e4a829e3',white='#ede8d4ad'
   for(let x of [-18,-11.1,-7.69,-2.27,4.88,8.56,11.51,15.218])line(yellow,.083,x,-7.14,x,8.95)
   for(let z of [9,14.4,18.9])for(let x of [-10,-5.3,4.1,8.7])line(white,.092,x-1.99,z,x+1.99,z)
   for(let x of [-1.03,1.03])line(yellow,.084,x,10.69,x,12.65)
   line(yellow,.082,-1.04,10.69,1.04,10.69)
   for(let x=-16;x<17;x+=2.94){
    line(yellow,.092,x,-10.81,x+2.76,-10.81)
    line(yellow,.092,x,-10.81,x,-10.35)
   }
   for(let x of [-3.6,5.7,-10.18,13.28])for(let z of [9.2,-7.5]){
    for(let n=-4;n<=4;n++)line(yellow,.139,x+n*.24-.22,z+.3,x+n*.24+.22,z-.3)
   }
   for(let [x,z,txt] of [[0,10.18,'04'],[2.8,-9.97,'B 07'],[.7,5.5,'↑'],[-.13,-3,'↑'],[7.2,12.8,'05']]){
    c.fillStyle=white;c.font='900 .91px Arial';c.textAlign='center';c.fillText(txt,x,z)
   }
   c.globalCompositeOperation='destination-out'
   for(let i=0;i<94000;i++)c.fillRect(rng(-19,19),rng(-18,21),rng(.008,.06),rng(.008,.062))
 })
}
function surface(scene,reflection){
 const {diff,norm,rough}=A
 for(let tex of [diff,norm,rough])tex.repeat.set(8.3,8.3)
 const marks=floorMap()
 const concrete=mat(0xbecddd,.64,.04,{map:diff,roughnessMap:rough,normalMap:norm,normalScale:new T.Vector2(.34,.34)})
 concrete.onBeforeCompile=sh=>{
  sh.uniforms.markings={value:marks};sh.uniforms.reflection={value:reflection.texture}
  sh.vertexShader='varying vec2 groundUV; varying vec4 clipPos; varying vec2 worldXZ;\n'+sh.vertexShader.replace('#include <worldpos_vertex>',`
   #include <worldpos_vertex>
   groundUV=uv;clipPos=gl_Position;worldXZ=worldPosition.xz;
   `)
  sh.fragmentShader='varying vec2 groundUV; varying vec4 clipPos; varying vec2 worldXZ; uniform sampler2D markings,reflection;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec4 paint=texture2D(markings,groundUV);
   vec3 base=mix(diffuseColor.rgb,vec3(.192,.211,.217),.43);
   diffuseColor.rgb=mix(base,paint.rgb*(.77+base*.5),paint.a*.92);
   `).replace('#include <opaque_fragment>',`
   vec2 coord=clipPos.xy/clipPos.w*.5+.5;
   coord.y=1.-coord.y;
   float fres=pow(max(1.-abs(dot(normal,normalize(vViewPosition))),.0),3.);
   vec2 distortion=texture2D(normalMap,vNormalMapUv).xy-.5;
   vec3 reflected=textureLod(reflection,coord+distortion*.036,2.8+roughnessFactor*1.1).rgb;
   vec2 lamp=abs(mod(worldXZ+vec2(2.5,2.8),vec2(5.,5.6))-vec2(2.5,2.8));
   float sky=smoothstep(12.,23.,worldXZ.y);
   float spots= .65+.28*exp(-.27*dot(lamp,lamp))+.43*sky;
   outgoingLight=outgoingLight*spots + min(reflected,vec3(3.))*mix(.073,.31,fres)*(.72+distortion.x);
   #include <opaque_fragment>`)
 }
 return plane(scene,concrete,0,0,0,52,52,0,-pi/2)
}
const pass=`
 varying vec2 uv0;
 uniform sampler2D rgb,depth;
 uniform vec2 size;
 uniform float seed,focus,iris,exposure;
 uniform vec4 lens;
 float linearZ(vec2 u){
  return lens.x*lens.y/(lens.y-texture2D(depth,u).x*(lens.y-lens.x));
 }
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 view(vec2 uv){
  return vec3((2.*uv-1.)*lens.zw,-1.)*linearZ(uv);
 }
 vec3 shade(vec2 uv){
   vec3 center=view(uv);
   float z=-center.z,scale=size.y/(z*lens.w*2.);
   vec3 normal=normalize(cross(dFdx(center),dFdy(center)));
   float radius=clamp(scale*.42,5.,95.);
   float ang=hash(floor(uv*size))*6.28318;
   vec2 dir=vec2(cos(ang),sin(ang));
   vec3 original=texture2D(rgb,uv).rgb;
   float obscured=0.,amount=0.,blur=clamp(abs(1./z-1./focus)*iris,0.,6.);
   vec3 glow=vec3(0.),outcol=original;
   float total=1.;
   for(int i=0;i<20;i++){
     float a=(float(i)+.5)*.05;
     vec2 u=uv+dir*(1.5+radius*a*a)/size;
     vec3 d=view(u)-center;float l=length(d);
     float fall=1.-smoothstep(.01,.5,l);
     obscured+=max(0.,dot(normal,d)/(l+.0008)-.106)*fall;
     vec2 k=uv+dir*sqrt(a)*blur/size;
     float w=smoothstep(.13,1.1,blur)*smoothstep(-.23,.0,linearZ(k)-z);
     outcol+=texture2D(rgb,k).rgb*w;total+=w;
     vec3 tap=texture2D(rgb,uv+dir*(.001+.028*a*a)*vec2(.5625,1.)).rgb;
     glow+=max(tap-.96,vec3(0.));
     dir=mat2(-.737368,.67549,-.67549,-.737368)*dir;
   }
   outcol=outcol/total*max(.26,exp(-.31*obscured));
   return outcol+min(glow*.006,vec3(.64));
 }
 void main(){
   vec2 u=uv0-.5;
   vec3 col=shade(uv0);
   float l=dot(col,vec3(.22,.69,.09));
   col=mix(vec3(l),col,.927);
   col*=exposure*(1.0-dot(u,u)*.79);
   col=max(vec3(.0),col*vec3(1.015,1.018,.998));
   col=clamp(col*(2.36*col+.038)/(col*(2.19*col+.58)+.165),.0,1.);
   col=pow(col,vec3(.466));
   col=col*1.018-.012+vec3(.00,.009,.015)*(1.-col);
   col+=vec3((hash(gl_FragCoord.xy+seed*59.23)-.5)*.017);
   gl_FragColor=vec4(col,1.);
 }`
export function rig(scene,canvas,w,h,production){
 T.ShaderChunk.common+= '\n#ifdef STANDARD\nvarying vec3 whPos;\n#endif\n'
 T.ShaderChunk.worldpos_vertex+='\n#ifdef STANDARD\nwhPos=worldPosition.xyz;\n#endif\n'
 T.ShaderChunk.opaque_fragment=`
 #ifdef STANDARD
 vec2 cell=abs(mod(whPos.xz+vec2(2.50,2.8),vec2(5.,5.6))-vec2(2.5,2.8));
 float pool=exp(-.24*dot(cell,cell));
 float window=smoothstep(9.,21.,whPos.z);
 float section=1.-smoothstep(0.,1.6,abs(whPos.x-1.25)*.5-1.65);
 float warehouse=.52+.32*pool+.12*section+.28*window;
 float rack=max(1.-smoothstep(.4,1.12,abs(whPos.z+12.65)),1.-smoothstep(.4,1.15,abs(whPos.x-6.65)));
 rack=max(rack,1.-smoothstep(.38,1.3,abs(whPos.x+4.2)));
 float slot=mod(max(whPos.y,.0),1.91);
 float recess=(1.-.52*smoothstep(1.06,1.88,slot))*(.76+.24*smoothstep(0.,.46,slot));
 float inBay=(1.-smoothstep(7.63,7.9,whPos.y))*max(smoothstep(10.88,11.91,-whPos.z),max(smoothstep(3.63,4.6,abs(whPos.x-1.28))*(1.-smoothstep(8.,9.,whPos.z)),smoothstep(8.7,9.65,abs(whPos.x))));
 warehouse*=mix(1.,recess*.82,inBay);warehouse+=.24*exp(-.45*distance(whPos,vec3(2.8,2.4,-11.6)));warehouse+=3.8*smoothstep(22.,29.,whPos.z);
 float liftLight=smoothstep(7.8,10.,whPos.y);
 outgoingLight*=mix(warehouse,.71,liftLight)*mix(vec3(.89,.975,1.064),vec3(1.,.97,.916),pool*.45+window*.38);
 #endif
 `+T.ShaderChunk.opaque_fragment
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,preserveDrawingBuffer:production})
 renderer.setSize(w,h,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.localClippingEnabled=true
 const camera=new T.PerspectiveCamera(46,w/h,.034,86)
 const hemi=new T.HemisphereLight(0xe1edff,0xc6b18f,.59)
 scene.add(hemi)
 scene.background=new T.Color(0xbac9d0);scene.fog=new T.FogExp2(0x83989f,.0212)
 const sunlight=new T.DirectionalLight(0xffefdf,1.33)
 set(sunlight,-12,22,11);scene.add(sunlight,sunlight.target)
 sunlight.castShadow=true;sunlight.shadow.mapSize.setScalar(production?4096:2048)
 Object.assign(sunlight.shadow.camera,{left:-18,right:18,bottom:-20,top:20,near:.3,far:58})
 sunlight.shadow.normalBias=.012;sunlight.shadow.bias=-.00015
 const over=new T.DirectionalLight(0xcde7fc,.46);set(over,3,6,-5);scene.add(over)
 for(let [x,y,z,i] of [[-2.5,5,19.7,116],[2.6,6,-8,43],[1.86,3.41,-10.19,8.42],[-1,7,4,59]]){
  let light=new T.PointLight(0xe4f3ff,i,14,2);set(light,x,y,z);scene.add(light)
 }
 const flat=new T.WebGLRenderTarget(Math.ceil(w/3),Math.ceil(h/3),{type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 const target=new T.WebGLRenderTarget(w,h,{samples:production?4:2,type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h)})
 const floor=surface(scene,flat)
 const final=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const uniforms={rgb:{value:target.texture},depth:{value:target.depthTexture},size:{value:new T.Vector2(w,h)},seed:{value:0},lens:{value:new T.Vector4()},exposure:{value:1.08},focus:{value:4},iris:{value:0}}
 const m=new T.ShaderMaterial({vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:pass,uniforms,depthTest:false,depthWrite:false})
 final.add(new T.Mesh(new T.PlaneGeometry(2,2),m))
 const flip=new T.PerspectiveCamera()
 function resize(x,y){
  w=x;h=y;camera.aspect=w/h;renderer.setSize(w,h,false);uniforms.size.value.set(w,h)
  target.setSize(w,h);flat.setSize(Math.ceil(w/3),Math.ceil(h/3))
 }
 function render(frame,focus=3,iris=0){
  renderer.info.autoReset=false;renderer.info.reset()
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  flip.copy(camera)
  flip.position.y*=-1
  const dir=camera.getWorldDirection(V());dir.y*=-1
  flip.up.set(0,1,0).applyQuaternion(camera.quaternion);flip.up.x*=-1;flip.up.z*=-1
  flip.lookAt(dir.add(flip.position))
  floor.visible=false
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
  renderer.setRenderTarget(flat);renderer.render(scene,flip)
  floor.visible=true
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  const f=Math.tan(camera.fov*pi/360)
  uniforms.lens.value.set(camera.near,camera.far,f*camera.aspect,f);uniforms.seed.value=frame
  uniforms.exposure.value=production&&camera.fov===76?1.45:1.08;uniforms.focus.value=focus;uniforms.iris.value=production?iris*1.55*h/1080:0
  renderer.setRenderTarget(null);renderer.render(final,ortho)
 }
 return {camera,renderer,render,resize,async warm(){
   await renderer.compileAsync(scene,camera)
   await renderer.compileAsync(final,ortho)
   render(0);renderer.getContext().finish()
 }}
}
