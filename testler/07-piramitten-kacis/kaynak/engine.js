import * as T from 'three'
import {clamp,mix,smooth} from './sim.mjs'
export {T,clamp,mix,smooth}
export const PI=Math.PI,TAU=PI*2,{sin,cos,abs,sqrt,pow}=Math, vec=(...x)=>new T.Vector3(...x)
let seed=37107
export const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), rr=(a,b)=>mix(a,b,rand())
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,16/9,.042,3800)
export const gl=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
document.body.appendChild(gl.domElement)
gl.autoClear=true
const target=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:true})
const film=target(1920,1080),half=target(960,540),low=target(480,270),broad=target(240,135),haze=target(120,68)
film.samples=4;
const shadow=new T.WebGLRenderTarget(2048,2048,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
shadow.depthTexture=new T.DepthTexture(2048,2048,T.UnsignedIntType)
const sun=new T.OrthographicCamera(-22,22,22,-22,.1,135),flat=new T.MeshBasicMaterial({side:T.DoubleSide})
export function size(w,h,high){
 gl.setSize(w,h,false);film.samples=high?4:0;film.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();
 for(let [i,b] of [half,low,broad,haze].entries())b.setSize(w>>(i+1),h>>(i+1))
}
function grain(){
 const n=1024,a=new Uint8Array(n*n*4),field=new Float32Array(n*n);
 for(let i=0;i<field.length;i++)field[i]=rand()
 function noise(x,y,m){let a=x|0,b=y|0,u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);let c=(a+1)%m,d=((b+1)%m)*n;b*=n;
 return mix(mix(field[a+b],field[c+b],u),mix(field[a+d],field[c+d],u),v)-.5}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 let k=(j*n+i)*4,q=0,f=0,v=0;
 for(let m=4;m<=1024;m*=2){let u=noise(i*m/n,j*m/n,m);q+=u/(m**.36);if(m>=64)f+=u*.36; v+=noise(j*m/n,(i*m/n*.125),m)*.22}
 a[k]=clamp(.5+q)*255;a[k+1]=clamp(.5+f)*255;a[k+2]=clamp(.5+v)*255;a[k+3]=rand()*255
 }
 const t=new T.DataTexture(a,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.anisotropy=4;return t
}
export const u={time:{value:0},outdoor:{value:0},grainMap:{value:grain()},sm:{value:shadow.depthTexture},matrixSun:{value:new T.Matrix4()},light:{value:vec()},hero:{value:vec()},flash:{value:0},sandY:{value:0},sunDir:{value:vec(-.48,.208,-.85).normalize()},spark:{value:0}}
const common=`
uniform float time,outdoor,sandY,flash,spark;
uniform vec3 light,hero,sunDir;
uniform sampler2D grainMap, sm;uniform mat4 matrixSun;
float sat(float x){return clamp(x,0.,1.);}
float square(float x){return x*x;}
vec3 sky(vec3 r){
 float h=max(0.,r.y),ang=distance(sunDir,r);
 vec3 c=mix(vec3(1.22,.79,.514),vec3(.034,.345,.627),1.-exp(-h*4.5));
 c=mix(c,vec3(.033,.141,.32),smoothstep(.2,1.,h)*.68);
 vec2 uv=r.xz/max(.01,h+.015)*.071;
 float clouds=texture2D(grainMap,uv+time*.00033).x*.68+texture2D(grainMap,uv*3.).z*.32;
 c+=smoothstep(.52,.79,clouds)*vec3(.53,.39,.29)*smoothstep(.012,.16,h);
 c+=vec3(1.,.57,.215)*(.054/(ang+.045)+.6*exp(-ang*7.)+3.1*(1.-smoothstep(.043,.045,ang)));
 return c;
}
vec3 fog(vec3 c,vec3 p,float d){
 vec3 r=normalize(p-cameraPosition);
 vec3 cool=mix(vec3(.022,.067,.115),vec3(.17,.34,.42),sat(.48+r.y*.55+p.y*.005));
 float at=pow(sat(dot(r,light)),4.);
 cool+=vec3(.96,.59,.24)*at;
 cool+=vec3(.79,.48,.16)*smoothstep(26.,84.,p.y)*.65;
 float f=1.-exp(-d*.021);
 float beam=0.;
 if(outdoor<1.){
 float rayLen=min(36.,d);
 vec3 stepRay=r*rayLen/13.;
 vec3 q=cameraPosition+stepRay*.5;
 for(int i=0;i<13;i++){
 float curve=(q.z*.398+q.x*.31+q.y*.263)+sin(q.z*.163)*.71+time*.052;
 float shaft=pow(max(0.,sin(curve)),12.);
 beam+=shaft*exp(-abs(q.x)*.094)*(.39+.61*sat(q.y*.062+.29));
 q+=stepRay;
 }
 beam=beam*rayLen*.0037;
 }
 vec3 inside=mix(c,cool,f)+vec3(1.24,.704,.275)*beam;
 vec3 outside=mix(c,mix(vec3(.84,.643,.522),sky(r),.33),1.-exp(-d*(.00059+.0013*smoothstep(740.,1350.,d))));
 return mix(inside,outside,outdoor);
}
`
export const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:`
 attribute vec4 tint;
 varying vec3 w,n,localPos;varying vec4 col;
 void main(){
 col=tint; localPos=position;
 vec4 wp=modelMatrix*vec4(position,1.);
 w=wp.xyz;n=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 gl_Position=projectionMatrix*viewMatrix*wp;
 }`,fragmentShader:common+`
 varying vec3 w,n,localPos;varying vec4 col;
 float visibility(vec3 p,vec3 N){
 vec3 sc=(matrixSun*vec4(p+N*(.026+smoothstep(223.,346.,-hero.z)*1.58),1.)).xyz*.5+.5;
 vec2 edge=abs(sc.xy-.5);
 float fade=smoothstep(.39,.5,max(edge.x,edge.y));
 if(fade>=1.)return 1.;
 float r=0.;
 for(int i=0;i<8;i++){
 float a=float(i)*2.4;
 r+=step(sc.z-.00023,texture2D(sm,sc.xy+vec2(cos(a),sin(a))*(sqrt(float(i)+.05)*.00034)).x);
 }
 return mix(r*.125,1.,fade);
 }
 void main(){
 vec3 N=normalize(n);vec3 v=cameraPosition-w;float d=length(v);v/=d;
 if(dot(v,N)<-.001)N=-N;
 float kind=col.w;vec3 base=col.xyz;
 float stone=1.-step(.5,kind),gold=step(.5,kind)*(1.-step(1.5,kind)),cloth=step(1.5,kind)*(1.-step(2.5,kind));
 float sand=step(3.5,kind)*(1.-step(4.5,kind)),body=step(4.5,kind);
 vec3 p=localPos*.153;
 vec3 b=N*N;b*=b;b/=max(.0001,b.x+b.y+b.z);
 vec4 f=texture2D(grainMap,p.zy)*b.x+texture2D(grainMap,p.xz)*b.y+texture2D(grainMap,p.xy)*b.z;
 vec4 g=texture2D(grainMap,p.xz*.262+p.y*.112);
 float rock=(f.r-.5)*.33+(f.b-.5)*.23+(g.r-.5)*.32+(f.g-.5)*.36+(f.a-.5)*.13;
 rock-=.22*smoothstep(.76,.91,f.g+f.r*.17);
 base*=max(.36,1.+rock*(stone+.42*gold+.46*cloth+.28*body+.42*sand));
 if(sand>.5){
 float ridges=sin(p.x*62.+g.r*26.+p.y*12.+p.z*18.+f.r*1.7);
 base*=1.+ridges*.034*(1.-smoothstep(18.,55.,d))+pow(f.a,13.)*.6;
 }
 float lam=max(dot(N,light),0.);
 float lit=visibility(w,N);
 float shaft=.5+.5*sin(w.z*.398+w.x*.31+w.y*.263+sin(w.z*.163)*.71+time*.052);
 float patches=smoothstep(.34,.89,shaft)*.94+.065;
 float halo=exp(-abs(w.x)*.26-abs(w.z+182.)*.094);
 patches=mix(max(patches,halo),1.,outdoor);
 float bright=mix(.40+lit*.6,lit,outdoor)*patches;
 vec3 env=mix(vec3(.115,.144,.213),vec3(.32,.52,.67),N.y*.5+.5);
 env+=vec3(.17,.061,.023)*max(0.,-N.y)+vec3(.032,.094,.10)*max(0.,N.z);
 env*=mix(.73,1.14,outdoor);
 vec3 sunColor=vec3(1.16,.77,.406);
 vec3 c=base*(env+sunColor*(.065+bright*1.19)*lam);
 float rim=pow(1.-sat(dot(v,N)),3.);
 vec3 H=normalize(v+light);
 c+=pow(max(0.,dot(N,H)),18.+gold*45.)*bright*sunColor*(.056+gold*.91+cloth*.09);
 c+=rim*max(0.,dot(-v,light)+.37)*vec3(.81,.49,.19)*(.15+cloth*.46+gold*.58+body*.38);
 if(gold>.5){
 vec3 r=reflect(-v,N);
 c+=base*(.19+.43*smoothstep(.25,.64,sin(r.y*9.+r.x*2.+f.g*.4))+.49*rim);
 }
 if(cloth+body>.5)c+=base*.235+vec3(.048,.023,.016);
 if(kind>2.5&&kind<3.5)c=base*(1.55+.08*sin(time*3.))+base*base*.36;
 float bounce=1./(1.+dot(w-hero-vec3(0.,1.,0.),w-hero-vec3(0.,1.,0.))*3.);
 c+=vec3(.89,.38,.061)*bounce*(.26+spark);
 float contact=exp(-dot(w.xz-hero.xz,w.xz-hero.xz)*3.45-abs(w.y-hero.y)*2.7);
 if(w.y<hero.y+.11)c*=1.-.82*contact;
 if(sand>.5&&outdoor<.1&&w.y>-22.)c+=vec3(.43,.225,.061)*(.66+.6*f.r);
 if(outdoor>.1&&w.y<-50.&&sand>.1)c*=.89;
 if(kind>5.5)c+=vec3(1.85,.76,.143)*(1.-smoothstep(0.,9.,hero.z-w.z+2.));
 if(outdoor>.0&&abs(w.y+110.04)<.2&&base.b>base.r*1.6){c=vec3(.045,.53,.61)+vec3(.04,.08,.08)*sin(f.r*14.)+pow(sat(dot(N,H)),7.)*.34;}
 c+=vec3(1.,.415,.11)*halo*.41;
 c=fog(c,w,d);
 gl_FragColor=vec4(c,1.);
 }`})
export const skyMat=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:common+`
 varying vec3 dir;void main(){vec3 r=normalize(dir);gl_FragColor=vec4(mix(vec3(.027,.062,.086)+vec3(.44,.32,.15)*max(0.,r.y),sky(r),smoothstep(18.,24.,time)),1.);}`})
const skydome=new T.Mesh(new T.SphereGeometry(2400,48,24),skyMat);skydome.layers.set(1);scene.add(skydome);cam.layers.enable(1);
const quad=new T.Mesh(new T.PlaneGeometry(2,2)),screen=new T.OrthographicCamera(-1,1,1,-1,0,2)
const pass=(src,extras={})=>new T.ShaderMaterial({uniforms:{...u,...extras},depthTest:false,depthWrite:false,vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:common+'varying vec2 coord;'+src})
const blur=pass(`uniform sampler2D src; uniform vec2 texel;uniform float threshold;
 void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 vec3 a=texture2D(src,coord+vec2(float(i),float(j))*texel*1.35).rgb;
 c+=max(a-threshold,vec3(0.));}gl_FragColor=vec4(c/9.,1.);}`,{src:{value:null},texel:{value:new T.Vector2()},threshold:{value:0}})
const grade=pass(`uniform sampler2D src,a,b,c;void main(){
 vec2 dv=coord-.5;
 vec3 col=texture2D(src,coord).rgb;
 vec3 bloom=texture2D(a,coord).rgb*.20+texture2D(b,coord).rgb*.33+texture2D(c,coord).rgb*.53;
 col+=bloom*vec3(1.1,.96,.8);
 col*=1.-dot(dv,dv)*.68;
 col*=1.15+flash;
 col=max(vec3(0.),col-.017);
 col=pow(col,vec3(1.12,1.11,1.085));
 col=col/(.78+col*.60);
 float l=dot(col,vec3(.2126,.7152,.0722));
 col=mix(vec3(l),col,1.102);
 col+=vec3(.009,.019,.03)*(1.-smoothstep(.0,.36,l));
 col+=(fract(52.982*fract(dot(gl_FragCoord.xy+time,vec2(.06711056,.00583715))))-.5)*.018;
 gl_FragColor=vec4(col,1.);
 }`,{src:{value:film.texture},a:{value:low.texture},b:{value:broad.texture},c:{value:haze.texture}})
function screenPass(material,to){quad.material=material;gl.setRenderTarget(to);gl.render(quad,screen)}
export function render(){
 let p=u.hero.value,t=u.time.value,o=u.outdoor.value;
 let L=u.light.value.set(-.37,1,-.24).lerp(vec(.94,.59,.069),o).normalize()
 skydome.position.copy(cam.position)
 u.sunDir.value.set(-.38,.15,-.92).lerp(vec(.878,.18,.438),smooth(31.55,35.74,t)).normalize();let focus=vec(p.x,p.y,p.z-4)
 let wide=smooth(223,346,-p.z);
 let spread=22+wide*710;
 sun.left=sun.bottom=-spread;sun.right=sun.top=spread;sun.far=135+wide*2300;sun.updateProjectionMatrix()
 focus.lerp(vec(0,-18,-166),wide);
 sun.position.copy(focus).addScaledVector(L,65+wide*1010);sun.lookAt(focus);sun.updateMatrixWorld();
 u.matrixSun.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
 scene.overrideMaterial=flat;gl.setRenderTarget(shadow);gl.render(scene,sun);scene.overrideMaterial=null
 gl.setRenderTarget(film);gl.render(scene,cam)
 let src=film;for(let to of [half,low,broad,haze]){
 blur.uniforms.src.value=src.texture;blur.uniforms.texel.value.set(1/src.width,1/src.height);blur.uniforms.threshold.value=src===film?.76:0;
 screenPass(blur,to);src=to
 }screenPass(grade,null)
}
