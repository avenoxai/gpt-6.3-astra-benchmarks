import * as T from 'three';
const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function finish(gl,w,h,film){
 const scene=new T.Scene(),cam=new T.Camera(),pass=new T.Mesh(new T.PlaneGeometry(2,2));scene.add(pass);pass.frustumCulled=false;
 const target=(w,h,depthBuffer=false)=>new T.WebGLRenderTarget(Math.ceil(w),Math.ceil(h),{type:T.HalfFloatType,depthBuffer});
 const hdr=target(w,h,true);hdr.samples=film?4:2;
 function shader(code,opts){
 const m=new T.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 v; '+code,uniforms:Object.fromEntries(Object.entries(opts).map(([k,value])=>[k,{value}]))});
 return m
 }
 const result=target(w,h);
 const sum=shader(`uniform sampler2D source;uniform float weight;void main(){gl_FragColor=vec4(texture2D(source,v).rgb*weight,1.);}`,{source:hdr.texture,weight:1});
 sum.transparent=true;sum.depthTest=false;sum.depthWrite=false;sum.blending=T.AdditiveBlending;
 const a=target(w/3,h/3),b=target(w/3,h/3),c=target(w/9,h/9),d=target(w/9,h/9);
 const filter=shader(`uniform sampler2D image;uniform vec2 stepSize;uniform float threshold;
 vec3 fetch(vec2 q){
  vec3 s=texture2D(image,q).rgb;
  return s*mix(1.,smoothstep(.71,2.32,max(max(s.r,s.g),s.b)),threshold);
 }
 void main(){
  vec3 col=vec3(0.);float total=0.;
  for(int i=-6;i<=6;i++){float weight=exp(-float(i*i)*.067);total+=weight;col+=fetch(v+float(i)*stepSize)*weight;}
  gl_FragColor=vec4(col/total,1.);
 }`,{image:null,stepSize:new T.Vector2(),threshold:0});
 const final=shader(`
 uniform sampler2D frame,bloom,halo;uniform float time;
 vec3 tonemap(vec3 x){
  return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
 }
 void main(){
  vec2 q=v-.5;float f=dot(q,q);
  vec3 color=texture2D(frame,v).rgb;
  color+=texture2D(bloom,v).rgb*.097+texture2D(halo,v).rgb*.101;
  color*=.917-1.138*f;
  color=tonemap(color*.864);
  color=mix(vec3(dot(color,vec3(.21,.7,.09))),color,1.066);
  color+=vec3(.002,.006,.010)*(1.-color.g)*(1.-color.g);
  color=pow(max(color,vec3(0)),vec3(.458));
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy+time,vec2(.06711056,.00583715))));
  gl_FragColor=vec4(color+(grain-.5)*.015,1.);
 }`,{frame:hdr.texture,bloom:b.texture,halo:d.texture,time:0});
 function blur(input,out,sx,sy,cut=0){
  let u=filter.uniforms;u.image.value=input.texture;u.stepSize.value.set(sx/out.width,sy/out.height);u.threshold.value=cut;
  pass.material=filter;gl.setRenderTarget(out);gl.render(scene,cam)
 }
 return {
  hdr,
  integrate(i,n){
    gl.setRenderTarget(result);sum.uniforms.weight.value=1/n;
    pass.material=sum;gl.autoClear=(i===0);gl.render(scene,cam);gl.autoClear=true;
  },
  done(t,integrated=false){
  final.uniforms.frame.value=(integrated?result:hdr).texture;
  blur(integrated?result:hdr,a,.81,0,1);blur(a,b,0,.81);blur(b,c,1.5,0);blur(c,d,0,1.5);
  final.uniforms.time.value=t*31;
  pass.material=final;gl.setRenderTarget(null);gl.render(scene,cam);
  },
  dispose(){for(const t of [sum,result,hdr,a,b,c,d,filter,final,pass.geometry])t.dispose()}
 }
}
