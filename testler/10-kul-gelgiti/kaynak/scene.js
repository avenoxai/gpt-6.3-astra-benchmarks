import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=(...a)=>new T.Vector3(...a), PI=Math.PI,TAU=PI*2,{cos,sin,sqrt,pow,abs,max,min,atan2,floor,exp}=Math,
 clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t,S=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)},pulse=(a,b,c,d,x)=>S(a,b,x)-S(c,d,x),
 vec=(a,b,t)=>a.clone().lerp(b,t),plus=(v,x=0,y=0,z=0)=>v.clone().add(V(x,y,z)),
 unit=(v)=>v.clone().normalize(),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
let seed=78534;function R(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return mix(a,b,seed/4294967296)}
function spline(A,x){
 let j=max(0,min(A.length-2,floor(x))),t=clamp(x-j),a=A[max(j-1,0)],b=A[j],c=A[j+1],d=A[min(j+2,A.length-1)]
 return b+0.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
function curve(A,x){return V(...['x','y','z'].map(k=>spline(A.map(v=>v[k]),x)))}
function tex(data,size){let t=new T.DataTexture(data,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=t.needsUpdate=true;return t}
function maps(){
 let N=512,data=new Uint8Array(N*N*4),skin=data.slice(),h=new Float32Array(N*N)
 for(let i=0;i<N*N;i++){
 let x=i%N,y=floor(i/N),u=x/32,v=y/40,d0=99,d1=99,jitter=0;
 for(let j=0;j<4;j++)data[i*4+j]=R(0,256)
 for(let a=floor(v)-1;a<=floor(v)+1;a++)for(let b=floor(u)-1;b<=floor(u)+1;b++){
 let k=(((a+13)%13)*43+((b+16)%16))*17.362, dx=u-b-.44*(a&1)-.13*sin(k),dy=v-a-.11*cos(k*7);
 let d=dx*dx+dy*dy*.78;
 if(d<d0){d1=d0;d0=d;jitter=.5+.5*sin(k*2)}else if(d<d1)d1=d
 }
 let margin=S(.0,.18,d1-d0)
 h[i]=margin*(1-d0*.65)*(.73+.27*jitter)+R(-.045,.045)
 skin[4*i+2]=255*clamp(.17+.6*margin+.14*jitter+.08*sin(7*d0))
 skin[4*i+3]=255*jitter
 }
 for(let i=0;i<h.length;i++){skin[4*i]=255*clamp(.5+1.15*(h[i]-h[(i+1)%h.length]));skin[4*i+1]=255*clamp(.5+1.15*(h[i]-h[(i+N)%h.length]))}
 return [tex(data,N),tex(skin,N)]
}
const filming=location.hash==='#capture', scene=new T.Scene(),cam=new T.PerspectiveCamera(40,16/9,.19,2400),
 renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:filming,powerPreference:'high-performance',alpha:false});
document.body.prepend(renderer.domElement)
function group(p=scene){let g=new T.Group;p.add(g);return g}
function mesh(parent,geometry,material){let m=new T.Mesh(geometry,material);parent.add(m);return m}
const [noiseMap,scaleMap]=maps(),sun=unit(V(-.668,.234,.708)),smCam=new T.OrthographicCamera(-90,90,90,-90,1,400)
function rt(w,h,samples=0){let r=new T.WebGLRenderTarget(w,h,{samples});r.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);return r}
let shadow=rt(filming?2048:1536,filming?2048:1536),buf=rt(2,2,filming?4:0)
const un={tm:{value:0},sun:{value:sun},noiseT:{value:noiseMap},scaleT:{value:scaleMap},shade:{value:shadow.depthTexture},sunM:{value:new T.Matrix4},focus:{value:70},aperture:{value:0},dims:{value:new T.Vector2(1920,1080)},wind:{value:0},origin:{value:V()},birdEye:{value:V()},shadeDelta:{value:1/shadow.width}}
function resize(w,h){renderer.setSize(w,h,false);buf.setSize(w,h);un.dims.value.set(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
function grid(w,h,func,dyn=false,fu=1,fv=1){
 let g=new T.BufferGeometry(),v=new Float32Array(3*(w+1)*(h+1)),uv=new Float32Array(2*(w+1)*(h+1)),f=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
 let k=(w+1)*j+i
 uv[2*k]=fu*i/w;uv[2*k+1]=fv*j/h;
 if(i<w&&j<h)f.push(k,k+1,k+w+1,k+1,k+w+2,k+w+1)
 }
 g.setIndex(f);g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('position',new T.BufferAttribute(v,3))
 g.update=fn=>{
 for(let j=0,k=0;j<=h;j++)for(let i=0;i<=w;i++,k+=3){let p=fn(i/w,j/h,i,j);v[k]=p.x;v[k+1]=p.y;v[k+2]=p.z}
 g.attributes.position.needsUpdate=true;g.computeVertexNormals()}
 if(func)g.update(func);if(dyn)g.attributes.position.setUsage(T.DynamicDrawUsage)
 return g
}
function patch(p,m,w,h,f,fu=1,fv=1){let o=mesh(p,grid(w,h,f,!f,fu,fv),m);if(!f)o.frustumCulled=false;return o}
let globe=new T.SphereGeometry(1,24,16),boxG=new T.BoxGeometry()
function orb(p,m,pos,a,b,c,rot=0,g=globe){let o=mesh(p,g,m);o.position.copy(pos);o.scale.set(a,b,c);o.rotation.x=rot;return o}
function dendrite(g,points,radii,axis,noise=0,flat=1){
 let N=points.length-1,ctr,rx,ry,w,ryF;
 g.update((v,u,i,j)=>{
 if(!i){
 let e=N*u,delta=curve(points,e+.015).sub(curve(points,e-.015)).normalize()
 ctr=curve(points,e);rx=unit(axis.clone().cross(delta));ry=unit(delta.clone().cross(rx));w=spline(radii,e)
 ryF=Array.isArray(flat)?spline(flat,e):flat
 }
 let a=v*TAU,r=w*(1+noise*(.36*sin(7*a+u*4)+.2*sin(a*13)+.43*cos(a*5-u*7)+.27*sin(u*39)))
 return ctr.clone().addScaledVector(rx,cos(a)*r).addScaledVector(ry,sin(a)*r*ryF)
 })
}
function horn(p,m,points,radii,axis=Y,noise=.075,flat=1,n=16,k=20,us=1,vs=1){
 let o=patch(p,m,n,k,null,us,vs);dendrite(o.geometry,points,radii,axis,noise,flat);o.frustumCulled=true;return o
}
function bake(p){
 let groups=new Map
 for(let o of [...p.children])if(o.isMesh && o.frustumCulled && !o.isInstancedMesh){
 let a=groups.get(o.material)||[];o.updateMatrix();a.push(o.geometry.clone().applyMatrix4(o.matrix));groups.set(o.material,a);p.remove(o)
 }
 for(let [m,a] of groups)mesh(p,mergeGeometries(a),m)
}
function instances(p,g,m,n){let o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;p.add(o);return o}
let D=new T.Object3D();
function inst(o,i,pos,x,y,z,a=0,b=0,c=0){D.position.copy(pos);D.scale.set(x,y,z);D.rotation.set(a,b,c);D.updateMatrix();o.setMatrixAt(i,D.matrix)}
function layer(o,chan){o.layers.set(chan);return o}

const common=`
uniform float tm, wind, shadeDelta;
uniform vec3 sun,origin,birdEye;
uniform sampler2D noiseT,scaleT,shade;
uniform mat4 sunM;
varying vec3 P,N,L;
varying vec2 U;
float sat(float a){return clamp(a,0.,1.);}
float ss(float a,float b,float x){return smoothstep(0.,1.,sat((x-a)/(b-a)));}
float n(vec2 p){return texture2D(noiseT,p/512.).r;}
float fb(vec2 p){return .52*n(p)+.25*n(p*2.13)+.13*n(p*4.51)+.067*n(p*9.3)+.033*n(p*19.6);}
float stone(vec3 p){vec2 b=p.xz+p.y*vec2(.46,-.77);return .64*fb(b)+.36*fb(p.yx-.71*p.z);}
vec3 bump(vec3 nrm, float h) {
 vec3 a=dFdx(P),b=dFdy(P),x=cross(b,nrm),y=cross(nrm,a);float det=dot(a,x);
 vec3 grad=(dFdx(h)*x+dFdy(h)*y)*sign(det);
 return normalize(max(.00000001,abs(det))*nrm-grad);
}
float passage(vec3 p){
 float quayside=ss(21.,15.,p.y)*ss(-22.,8.,p.x)*ss(102.,69.,length(p.xz));
 float shade=ss(0.,15.,(tm-6.49)*25.-p.x+.29*p.z)*ss(25.7,23.5,tm);
 return quayside*shade;
}
float aoMap(vec3 p,vec3 nor){
 vec4 q=sunM*vec4(p+.072*nor+.048*sun,1.);vec3 a=.5+.5*q.xyz;
 float border=ss(.5,.46,max(abs(a.x-.5),abs(a.y-.5)));
 if(border<=0.)return 1.;
 float k=0.;
 for(int i=0;i<9;i++){
 vec2 d=vec2(float(i%3)-1.,float(i/3)-1.);
 k+=ss(-.00022,.00013,texture2D(shade,a.xy+shadeDelta*(d*1.05)).x-a.z);
 }
 return mix(1.,k/9.,border);
}
vec3 air(vec3 d){float s=max(dot(d,sun),0.);
 return mix(vec3(.468,.579,.648),vec3(.948,.736,.542),pow(s,5.)*.82)+vec3(.057,.041,.022)*pow(s,14.);
}
float haze(vec3 p,float dist){
 float l=exp(-max(0.,(cameraPosition.y+p.y)*.5-3.)*.033);
 float coast=ss(142.,515.,dist);
 float dawn=ss(6.8,1.0,tm)*ss(28.,58.,dist);
 return 1.-exp(-dist*(.00152+l*.0037+.00435*coast+dawn*.013)*(.86+.29*fb(p.xz*.032+tm*.134)));
}
`;
const vert=`
varying vec3 P,N,L;varying vec2 U;
void main(){
 vec4 pos=vec4(position,1.);vec3 norm=normal;
 #ifdef USE_INSTANCING
 pos=instanceMatrix*pos;
 mat3 im=mat3(instanceMatrix);
 norm=im*(norm/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
 #endif
 P=(modelMatrix*pos).xyz;N=normalize((vec4(normalMatrix*norm,0.)*viewMatrix).xyz);
 L=position;U=uv;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
`
function shader(fragmentShader,extras={},vertexShader=vert){return new T.ShaderMaterial({side:T.DoubleSide,vertexShader,fragmentShader:common+fragmentShader,uniforms:{...un,...extras}})}
const solid=`
uniform vec3 base;
void main(){
 vec3 V=normalize(cameraPosition-P),H=normalize(V+sun),A=normalize(N),C=base;
 if(dot(A,V)<0.)A=-A;
 float dist=length(cameraPosition-P),spec=.13,smoothness=24.,occ=1.,trans=0.,emission=0.;
 vec3 nn=A;
 #if KIND == 1 || KIND == 2
 vec4 sc=texture2D(scaleT,U);
 vec2 st=U*vec2(22.,18.);
 float fleck=fb(st*4.);
 float marble=fb(st*.54+vec2(.87*fleck));
 float chink=ss(.33,.8,sc.z);
 float h=.042*sc.z+.096*marble+.011*fleck;
 #if KIND == 2
 h=h*.34+.043*fb(vec2(st.x,st.y*.23)*1.8);
 #endif
 nn=bump(A,h);
 C=mix(C*.71,C*1.23+vec3(.01,.033,.036),ss(.25,.77,marble));
 C*=.57+.51*sc.z+.21*sc.w;
 occ=.58+.42*chink;
 C+=vec3(.23,.158,.093)*ss(.64,.84,fleck)*ss(.4,.8,marble);
 spec=.12+.31*marble;smoothness=53.;
 #elif KIND == 3
 vec2 st=U*vec2(76.,5.);float v=fb(st+fb(U*8.)*2.),r=fb(st.yx*vec2(11.,.23));
 nn=bump(A,.039*v+.023*r);
 C*=.42+.64*v+.18*r;
 C=mix(C*.39,C,ss(-.1,.64,U.y));
 spec=.19;
 #elif KIND == 4
 vec2 a=U*vec2(5.,11.);float f=fb(a*3.);
 float g=fb(vec2(a.x*4.,a.y*.58)+f*1.7),vein=ss(.072,0.,abs(g-.53));
 nn=bump(A,.11*f+.047*g);
 C*=.59+.76*f+.17*g-.24*vein;
 float edge=ss(.96,1.,U.y);
 C*=1.-.54*edge;
 trans=(.37+.49*f-.26*vein)*(1.-.69*edge);
 spec=.115;
 #elif KIND == 5
 vec3 q=L;float moss=stone(q*.23),m=stone(q*1.38),f=stone(q*7.2);
 nn=bump(A,.88*m+.14*f);
 C*=.23+.88*m+.42*f+.38*moss;
 C=mix(C,vec3(.25,.275,.17)*(.49+.91*m),ss(.64,.79,moss)*ss(.15,.9,A.y));
 C*=.56+.44*ss(-.2,2.,P.y+.2*f);spec=.08+.09*ss(3.,0.,P.y);
 #elif KIND == 6
 vec2 q=U*28.;float a=fb(q*vec2(1.,.26));C*=.62+.66*a;nn=bump(A,.085*a);spec=.052;
 #elif KIND == 7
 emission=1.;
 #elif KIND == 8
 vec2 q=U*22.;float a=fb(q);nn=bump(A,.023*a);C*=.66+.7*a;spec=.26;
 #elif KIND == 9
 vec2 q=U*vec2(97.,2.);float a=fb(q+fb(U*13.)*1.3);C*=.63+.65*a;nn=bump(A,.034*a);spec=.17;
 #endif
 float d=dot(nn,sun),lit=aoMap(P,A);
 float rim=pow(1.-sat(dot(nn,V)),3.);
 float skylight=sat(.51*nn.y+.5);
 vec3 light=vec3(.235,.295,.34)+vec3(.395,.48,.58)*skylight;
 light*=mix(.76,1.,lit);
 float eclipsed=passage(P);
 light*=1.-.55*eclipsed;lit*=1.-.94*eclipsed;
 #if KIND == 1 || KIND == 2 || KIND == 3 || KIND == 8
 light+=vec3(.246,.219,.179)*sat(dot(nn,normalize(vec3(.65,.61,.36))));
 #endif
 vec3 color=C*light*occ;
 color+=C*vec3(1.45,1.12,.75)*sat(.055+.945*d)*lit;
 float glossy=pow(sat(dot(nn,H)),smoothness)*lit;
 float sheen=pow(sat(dot(nn,normalize(V+vec3(-.1,.94,-.3)))),15.);
 color+=spec*occ*(vec3(1.,.89,.71)*glossy+vec3(.52,.74,.89)*(.45*sheen+rim*skylight*.86));
 color+=vec3(.92,.64,.37)*rim*lit*sat(.5+d)*.42;
 #if KIND == 1 || KIND == 2
 color+=vec3(.021,.093,.096)*occ*(1.-sat(dot(nn,V)))*(.5+.5*sin(U.y*24.+nn.x*4.));
 #elif KIND == 4
 color+=vec3(.55,.282,.18)*trans*lit*pow(sat(.15-dot(V,sun)),1.45);
 #endif
 #if KIND == 3
 color+=C*.195;
 #endif
 #if KIND == 1 || KIND == 2 || KIND == 4
 color+=vec3(.28,.189,.109)*pow(1.-sat(dot(A,V)),2.1)*sat(dot(A,sun)+.4)*occ;
 #endif
 color=mix(color,C,emission);
 float vapor=haze(P,dist);
 #if KIND == 5
 vapor=max(vapor,.959*ss(108.,423.,dist));
 #elif KIND == 1 || KIND == 2 || KIND == 3 || KIND == 4 || KIND == 8 || KIND == 9
 float silhouette=ss(30.,36.,tm)*ss(.59,1.,dot(-V,sun));
 color*=1.-.47*silhouette;vapor*=1.-.77*silhouette;
 #endif
 gl_FragColor=vec4(mix(color,air(-V),vapor),1.);
}
`
function mat(hex,k=0){let m=shader(solid,{base:{value:new T.Color(hex).convertLinearToSRGB()}});m.defines={KIND:k};return m}
let skyMat=shader(`
void main(){vec3 d=normalize(P-cameraPosition);float y=max(d.y,.0001),s=sat(dot(sun,d));
 vec2 p=vec2(d.x,d.z)*3.8/(.07+y)+tm*.031;
 float a=fb(p+1.7*fb(p*1.9)),b=fb(p*2.6+a*4.),h=a*.72+.28*b;
 float windowL=ss(.68,.993,s);
 float cloud=ss(.32,.61,h+.11-.29*windowL);
 vec3 sky=mix(vec3(.48,.614,.695),vec3(.14,.225,.32),ss(0.,.88,y));
 sky+=vec3(.42,.245,.106)*pow(s,7.);
 vec3 col=mix(vec3(.47,.549,.622),vec3(.118,.173,.24),ss(.15,.9,h+.1*y));
 col+=vec3(.72,.504,.314)*pow(s,6.)*ss(.76,.38,h);
 vec3 c=mix(sky,col,cloud);
 c+=vec3(1.,.78,.52)*(.28*pow(s,29.)+.54*pow(s,322.)+.78*ss(.99987,.99994,s));
 c=mix(air(d),c,ss(.008,.214,d.y));
 c+=vec3(.144,.114,.067)*pow(s,38.);
 c*=.998;
 gl_FragColor=vec4(c,1.);
}`)
let sky=layer(mesh(scene,new T.SphereGeometry(1600,40,20),skyMat),1);skyMat.depthWrite=false;sky.renderOrder=-4;
let seaShader=shader(`
void main(){
 vec3 V=normalize(cameraPosition-P),H=normalize(V+sun);float dist=length(cameraPosition-P);
 vec2 p=P.xz;float u=tm*.44,r=length(p-vec2(10.,24.));
 float swell=fb(p*vec2(.24,.52)-u*.36);
 float wave=fb(p*vec2(.77,2.86)+vec2(u*.61,swell-u));
 float small=fb(p*vec2(3.,11.)-vec2(0.,u*2.));
 float storm=ss(21.,.1,abs(r-(tm-24.7)*20.))*wind;
 float h=.42*swell+.062*wave+.014*small+.21*sin(.98*r-u*8.)*storm;
 vec3 norm=bump(vec3(0.,1.,0.),h);
 norm=normalize(mix(norm,vec3(0.,1.,0.),.78*ss(148.,572.,dist)));
 float f=pow(1.-sat(dot(V,norm)),3.);float lighting=aoMap(P,vec3(0.,1.,0.))*(1.-.9*passage(P));
 vec3 c=mix(vec3(.04,.126,.154),vec3(.127,.292,.325),swell)*(.51+.49*lighting);
 vec3 ref=reflect(-V,norm);
 c=mix(c,air(ref)*(.79+.21*lighting),f*.83);
 c+=vec3(1.,.786,.52)*lighting*pow(sat(dot(norm,H)),230.)*1.12;
 float wash=ss(31.,15.,length(p*vec2(1.,.73))+swell*8.)+storm*1.22;
 float foam=ss(.695,.9,wave*.48+.52*small+.17*wash);
 c*=1.-.48*passage(P);c=mix(c,vec3(.72,.84,.88),foam*(.56+.44*lighting));
 c=mix(c,air(-V),max(.68*haze(P,dist),ss(475.,930.,dist)));
 gl_FragColor=vec4(c,1.);
}`,{},vert.replace('P=(modelMatrix*pos).xyz;',`P=(modelMatrix*pos).xyz;
 float r=length(P.xz-vec2(10.,24.));
 P.y+=.14*sin(P.x*.57+P.z*.79-tm*1.57)+.092*sin(P.x*.79-P.z*1.3+tm*1.5)+.55*wind*sin(r*.87-tm*15.)*smoothstep(0.,1.,1.-abs(r-(tm-24.7)*20.)/18.);
`).replace('void main()', 'uniform float tm,wind;void main()'))
let ocean=layer(patch(scene,seaShader,326,356,(a,b)=>{a=a*2-1;b=b*2-1;return V(106*a+1290*a**9,0,74+175*b+1390*b**9)}),1)
cam.layers.enable(1)
const depthM=new T.MeshDepthMaterial({side:T.DoubleSide}), screen=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,0,2)
const post=shader(`
uniform vec2 dims;
uniform sampler2D img,zMap;
uniform float focus,aperture;
float depth(vec2 x){return .19/(1.-texture2D(zMap,x).x*(1.-.19/2400.));}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
 vec2 uv=U,px=1./dims,q=uv-.5;
 float z=depth(uv),blur=clamp(abs(1.-focus/z)*aperture,0.,11.);
 vec3 c=texture2D(img,uv).rgb;vec3 bloom=vec3(0.);
 float ao=0.,sum=1.;
 vec2 ray=vec2(.83,.56);float r=clamp(1150./z,4.,38.);
 for(int i=1;i<=12;i++){
 float u=float(i)/12.;vec2 d=ray*sqrt(u);
 float b=depth(uv+px*d*r);
 float dz=(z-b)/min(2.,.029*z);
 ao+=ss(.04*u,.39,dz)*ss(2.3,.58,dz);
 vec2 bUV=uv+px*d*max(.67,blur);
 float w=blur<.8? .21 : ss(.78,.99,depth(bUV)/z);
 c+=texture2D(img,bUV).rgb*w;sum+=w;
 vec3 a=texture2D(img,uv+px*ray*41.*u*u).rgb;
 bloom+=max(a-.725,0.);
 ray=mat2(-.737,.675,-.675,-.737)*ray;
 }
 c/=sum;c*=1.-.76*ao/12.*ss(222.,74.,z);c+=bloom*.056;
 c=(c-.37)*1.092+.37;
 c=pow(max(vec3(.0),c),vec3(.987,1.,1.011));
 c+=vec3(.017,.023,.032)*ss(.26,.0,c.g);
 c*=1.-.86*dot(q,q)*(.38+dot(q,q));
 c+=(hash(gl_FragCoord.xy+fract(tm*.73)*1197.)-.5)*.016;
 gl_FragColor=vec4(c,1.);
}`,{img:{value:buf.texture},zMap:{value:buf.depthTexture}},`varying vec3 P,N,L; varying vec2 U;void main(){U=uv;P=N=L=position;gl_Position=vec4(position.xy,0.,1.);}`)
mesh(screen,new T.PlaneGeometry(2,2),post)
function draw(){
 sky.position.copy(cam.position)
 let center=un.origin.value;
 smCam.position.copy(center).addScaledVector(sun,200);smCam.lookAt(center);smCam.updateMatrixWorld();
 un.sunM.value.multiplyMatrices(smCam.projectionMatrix,smCam.matrixWorldInverse)
 scene.overrideMaterial=depthM;renderer.setRenderTarget(shadow);renderer.render(scene,smCam);scene.overrideMaterial=null
 renderer.setRenderTarget(buf);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(screen,flatCam)
}

const dragon=group(),head=group(dragon),jaw=group(head),anatomy=[];
let skin=mat(0x3b494f,1),throat=mat(0x787064,1),armor=mat(0x374349,2),edgeM=mat(0x596065,2),browM=mat(0x414e53,2),crest=mat(0xffe3b3,3),dark=mat(0x12171b,8),gums=mat(0x47262a,8),lip=mat(0x292227,8),tongue=mat(0x783b38,8),claw=mat(0xd4b892,3),wing=mat(0x62727f,4),wingTendon=mat(0x494643,1),veinM=mat(0x483e39,9)
const scaleBlade=grid(8,9,(u,v)=>{
 let a=u*TAU,w=(.56+.56*sin(PI*(.05+.95*v)))*(1-.82*v**4),
 y=.19*sin(v*2.6)+w*(.3*sin(a)+.125*max(0,sin(a))**12)
 return V(w*cos(a),y,.68-1.78*v)
})
function blade(p,m,pos,w,h,l,rx=0,ry=0,rz=0){let o=orb(p,m,pos,w,h,l,rx,scaleBlade);o.rotation.set(rx,ry,rz,'YXZ');return o}
const iris=shader(`
void main(){
 vec3 E=normalize(cameraPosition-P),A=normalize(N);
 vec2 a=vec2(L.z,L.y),p=a-birdEye.xy;
 float r=length(p),ang=atan(p.y,p.x);
 vec2 q=vec2(ang*36.+sin(ang*13.)*.8+r*1.72,r*7.);
 float fibres=fb(q+1.97*fb(q*.29)),crack=fb(q*vec2(2.,3.)+3.*fibres);
 vec3 c=mix(vec3(.215,.084,.021),vec3(1.02,.639,.17),ss(.28,.76,fibres+.17*crack-.16*r));
 c+=vec3(.19,.28,.15)*ss(.48,.73,r);
 c*=.72+.39*ss(.4,-.6,a.y);
 float pupil=abs(p.x)*4.9+pow(abs(p.y)*1.45,1.81);
 c+=vec3(.28,.19,.04)*ss(.17,.0,abs(pupil-.71));
 c=mix(vec3(.017,.023,.02),c,ss(.60,.65,pupil)*ss(.83,.64,r));
 c*=.37+.63*ss(.68,.034,a.y); c*=.81+.27*fb(a*48.);
 vec3 re=reflect(-E,A);float fres=pow(1.-sat(dot(A,E)),2.);
 vec3 spec=vec3(.61,.78,.94)*ss(.26,.74,re.y+.16*fb(re.xz*13.));
 spec+=vec3(1.,.93,.77)*ss(.105,.036,length(a-vec2(.218,.277)));
 c+=spec*(.33+.75*fres)+vec3(.78,.59,.31)*ss(.031,.018,length(a-vec2(.09,.218)));
 c+=vec3(.25,.34,.37)*fres;
 gl_FragColor=vec4(mix(c,air(-E),haze(P,length(cameraPosition-P))),1.);
}`)
let EYE=V(3.065,.73,2.05)
function mask(p,m,Zs,W,hi,lo,res=68){
 let n=Zs.length-1
 return patch(p,m,64,res,(u,v)=>{
 let t=v*n,a=u*TAU,b=sin(a),x=cos(a),flow=1+.023*sin(a*7+t*2)+.009*sin(a*13+t*.7);
 return V(Math.sign(x)*pow(abs(x),.77)*spline(W,t)*flow,mix(spline(lo,t),spline(hi,t),.5+.5*Math.sign(b)*pow(abs(b),.78))*flow,spline(Zs,t)+.055*sin(11*a+t*1.7))
 },3,2.25)
}
mask(head,skin,[-4.6,-3,-1,.7,2,3.2,4.45,6,7.52,8.52,8.93],[.08,2.55,3.44,3.59,3.05,2.82,2.42,2.1,2.18,1.54,.04],[.12,2.39,2.94,2.62,2.28,1.74,1.27,1.13,1.45,.96,.14],[-.11,-1.46,-1.81,-1.47,-1.01,-.87,-.96,-.64,-.68,-.91,-.68])
mask(jaw,skin,[-2.44,-1,1,3,5.4,7.5,8.41,8.65],[.1,2.44,2.95,2.54,2.04,1.95,1.15,.015],[-1.1,-1.01,-1.11,-.99,-.96,-.94,-.83,-1.12],[-1.2,-2.32,-2.72,-2.34,-1.99,-1.95,-1.82,-1.3],42)
orb(jaw,gums,V(0,-1.07,3.55),2.42,.39,4.97,-.008)
orb(jaw,tongue,V(0,-.87,3.67),1.52,.37,4.11,.012)
orb(head,lip,V(0,-.76,3.68),2.35,.37,4.71,-.01)
orb(head,dark,V(0,-1.77,.28),2.68,1.47,1.74)
for(let s of [-1,1]){
 let G=group(head),J=group(jaw);G.scale.x=J.scale.x=s
 let eye=orb(G,iris,EYE,.78,.89,.94,0,new T.SphereGeometry(1,72,48))
 eye.frustumCulled=false;let lids=[-1,1].map(d=>patch(G,skin,52,12,null,1,.35))
 let tears=[-1,1].map(d=>patch(G,lip,8,52,null,1,1))
 function lidpoint(u,d,b,w){
 let a=(u-.5)*PI, z=sin(a),j=cos(a),angle=mix(-.041+.68*d*b*(.93+.11*z)-.19*z,d*1.91,w)
 return plus(EYE,.835*j*cos(angle),.94*j*sin(angle)-.12*z,1.045*z)
 }
 anatomy.push(t=>{
 let b=(.51+.47*S(11.32,12.5,t))*(1-pulse(13.95,14.106,14.13,14.51,t)-pulse(22.47,22.78,23.12,23.68,t))
 for(let [i,d] of [-1,1].entries()){
 lids[i].geometry.update((u,v)=>lidpoint(u,d,b,v))
 dendrite(tears[i].geometry,Array.from({length:22},(_,j)=>lidpoint(j/21,d,b,0)),Array(22).fill(.049),X,.11)
 }
 un.birdEye.value.set(-.208+.38*S(12.52,14.09,t)-.18*S(15.04,15.29,t),.033+.068*sin(t*1.6)-.137*S(15.08,15.34,t),0)
 })
 horn(G,browM,[V(2.21,1.14,4.53),V(2.99,1.41,3.12),V(3.49,1.94,1.61),V(3.23,2.32,.11),V(3.68,2.22,-1.92),V(4.08,2.45,-3.65)],[.13,.4,.62,.83,.56,.015],Y,.14,.84,32,43,1,1.75)
 horn(G,armor,[V(2.58,.37,3.63),V(3.28,-.06,2.26),V(3.67,.18,.88),V(3.94,.55,-.47),V(4.6,1.11,-2.68)],[.07,.27,.49,.62,.015],Y,.135,1,24,38)
 for(let j=0;j<3;j++){
 let y=.01-.74*j,z=.06+.49*j
 horn(G,j===2?claw:edgeM,[V(2.26,y,z+2.62),V(3.23,y,z+.33),V(3.84,y-.16,z-1.67),V(4.96,y-.15+.22*j,z-4.9+j*.49)],[.12,.73,.63,.012],Y,.136,.86,20,30)
 }
 let major=[V(1.62,1.92,1.38),V(2.32,2.76,-.35),V(2.92,3.82,-2.41),V(3.81,4.36,-5.72),V(4.63,4.78,-8.37),V(4.95,5.46,-10.41),V(4.72,6.064,-11.51)]
 horn(G,crest,major,[.58,1.16,1.03,.71,.421,.176,.009],Y,.084,[1,1.28,1.32,1.37,1.19,1,.85],42,100)
 for(let j=0;j<8;j++){
 let t=1.1+.246*j,r=1.14-.082*j
 horn(G,j<3?armor:claw,[curve(major,t-.31),curve(major,t),curve(major,t+.13)],[r,.087+r,r*.82],Y,.136,1.34,22,6)
 }
 horn(G,crest,[V(2.81,1.64,-.75),V(3.88,2.07,-2.08),V(5.12,2.28,-4.25),V(5.89,2.65,-6.9)],[.62,.71,.4,.017],Y,.126,.75,20,32)
 horn(G,edgeM,[V(.74,.81,7.32),V(1.32,1.5,6.65),V(1.29,1.44,4.91),V(1.21,2.13,2.3),V(1.59,2.77,.32),V(1.38,3.76,-1.91)],[.075,.28,.32,.51,.75,.02],Y,.18,1.1,24,36)
 let vent=orb(G,dark,V(1.97,.77,7.23),.193,.372,.71,.37);vent.rotation.z=.49
 horn(G,armor,[V(1.56,.89,8.2),V(1.95,1.2,7.63),V(1.86,1.22,6.92),V(1.91,.57,6.28),V(1.86,.37,5.93)],[.04,.21,.28,.19,.01],X,.12)
 for(let i=0;i<22;i++){
 let q=i/21,z=.63+q*7.68,x=spline([2.94,2.83,2.37,2.06,1.91,1.33],q*5)
 let h=R(.32,.76)+(i==5||i==18?.76:0)
 horn(G,crest,[V(x-.17,-.54,z),V(x,-.88,z),V(x-.13,-.82-h,z-.12)],[.196,.155,.006],Z,.06,1,9,7)
 if(i%2===0)horn(J,claw,[V(x-.125,-1.37,z+.17),V(x-.13,-.95,z+.17),V(x-.2,-.57,z+.13)],[.138,.141,.008],Z,.05,1,8,6)
 }
 for(let i=0;i<18;i++){
 let z=2.91+i*.276,a=(z-2.91)/4.72,x=spline([2.76,2.51,2.2,2.07,2.14],4*a)
 for(let j=0;j<3;j++)blade(G,j%2?skin:browM,V(x-.15*j,.05+.32*j-.32*a,z+R(-.08,.08)),.23,.44,R(.24,.48),-.18,-.19,-1.38+.22*j)
 }
 for(let i=0;i<13;i++){
 let z=-1+i*.65,a=i/12,x=spline([2.25,2.8,2.52,2.24,1.87],4*a)
 blade(J,i%3===0?edgeM:armor,V(x,-1.63+.16*a,z),.59,.74,.88-.36*a,-.23,-.17,-1.86)
 }
 for(let i=0;i<24;i++){
 let a=TAU*i/24,y=.66+1.17*sin(a),z=2.06+1.45*cos(a)
 blade(G,armor,V(3.22-.38*cos(a),y,z),.27,.35,.46,.5*sin(a),-.11,-1.53+.42*sin(a))
 }
 bake(G);bake(J)
}
for(let i=0;i<9;i++)blade(head,armor,V(0,spline([2.85,2.66,1.48,1.12,1.37],i/2),-.79+i*1.03),1.33-.078*i,.83,1.37,-.14)
bake(head);bake(jaw)

const cap=26,spine=patch(dragon,skin,56,160,null,6,14),dewlap=patch(dragon,throat,24,92,null,2.2,8)
let ridges=instances(dragon,scaleBlade,armor,1800),edges=instances(dragon,scaleBlade,edgeM,1000)
let sailG=grid(12,15,(u,v)=>V(.26*cos(TAU*u)*(1-v),v*(1.43-.49*v)+sin(TAU*u)*.045,-1.83*v+sin(TAU*u)*.66*(1-v)**.73))
let spines=instances(dragon,sailG,claw,100)
let orients=new T.Matrix4(),stripeSeeds=[];
for(let i=0;i<2000;i++)stripeSeeds.push(R(.85,1.15))
function travel(t){
 let a=max(0,t-23.66),b=max(0,a-2.12),z=4.68*min(a,2.12)**2+b*19.84+4.9*(b-2+2*exp(-b*.5))
 let x=-.74*max(0,t-27)**2
 let y=cap+11.45*S(23.89,26.07,t)+b*2.15+9*S(27.6,33,t)+1.48*sin(b*1.72)*S(0,2,b)
 return V(x,y,z)
}
function phase(t){let dt=t-24.3;return dt*1.78-.018*dt*dt}
function pose(t){
 let wake=S(2,7.48,t),lift=S(4.4,11,t),roar=pulse(15.34,17.33,18.75,20.37,t),crouch=pulse(20,23.48,23.55,24.54,t),spring=pulse(23.6,24.89,25.06,26.91,t),flying=S(24.03,26.9,t),
 breath=.32*sin(t*1.36-.8)+.78*pulse(1.2,3.68,4.05,5.78,t)+.77*pulse(14.85,16.52,16.67,17.76,t),inflation=.42*breath+.84*roar,
 up=.95*wake+lift*1.54-2.48*crouch+spring*2.25+1.56*flying+.48*breath,
 bank=-.18*S(26,29,t)+.49*S(29,33.4,t)-.29*S(34.1,39,t),
 hipY=8.47+up*.67,shoulderY=8.15+up,headY=4.62+1.34*breath+10.97*lift+4.25*roar-7.1*crouch+3.54*spring-3.66*flying+.24*sin(t*2.5),
 headX=4.56*(1-lift)+1.4*sin(t*.53+.7)+1.9*pulse(10,12,14.61,17,t),
 headZ=21.4+1.36*crouch-2.14*roar+2.61*flying,
 lunge=-1.34*crouch+2.05*spring,shrug=.44*breath+1.09*S(5.35,9,t)+1.51*crouch+.69*cos(phase(t))*flying;
 let origin=travel(t);dragon.position.copy(origin);un.origin.value.copy(plus(origin,0,8,0))
 dragon.rotation.set(-.106*spring+.047*sin(phase(t))*flying,-.077*max(0,t-27)*.71,bank,'YXZ')
 let A=[]
 for(let i=0;i<=8;i++){
 let f=1-i/8,tau=t-1.79*f,g=S(24.12,26.27,tau)
 A.push(V(f*(12.7*sin(f*5.49+.43*tau)*(1-g)+g*(6.4*sin(tau*1.41)+28*bank)),mix(hipY,1.92+.85*sin(f*4+tau),f**.62)+f*g*(4.4+3.33*sin(phase(tau)))+f*(travel(tau).y-origin.y)*.64,-9-52*f+f*4.59*(1-g)))
 }
 A.push(V(-.39*sin(.85*t),9.1+up*.76,-2.8+lunge*.3),V(.19*cos(t),shoulderY,3.69+lunge*.72),V(.23*sin(t*.69),shoulderY+.86+shrug*.5,8+lunge),
 V(headX*.33,mix(shoulderY,headY,.49)+1.94+roar*1.64,12+lunge),V(headX*.75,headY+.39+1.12*roar,16.9+lunge),
 V(headX,headY,headZ+lunge))
 let widths=[.062,.78,1.15,1.4,1.62,1.98,2.42,3.5,4.89,5.67,6.44+.57*breath,5.37+.33*breath,3.76+.17*inflation,3.02,2.6],
 heights=[.093,.84,1.29,1.66,1.93,2.12,2.63,3.89,5.29,6.28,7.04+inflation,6.14+inflation,4.23+inflation,3.73+inflation,2.24]
 function vertebra(e){
 let o=curve(A,e),z=unit(curve(A,e+.025).sub(curve(A,e-.025))),x=unit(Y.clone().cross(z)),y=unit(z.clone().cross(x))
 return {o,x,y,z,w:spline(widths,e),h:spline(heights,e)}
 }
 function point(B,a,extra=0){
 let {o,x,y,z,w,h}=B,c=cos(a),s=sin(a),b=1+.018*cos(a*8+o.z*.98)+.017*sin(a*13-o.z*.66)+.032*c*sin(t*1.37-o.z*.22)
 return o.clone().addScaledVector(x,(w*b+extra)*s).addScaledVector(y,(h*b+extra)*c)
 }
 let B
 spine.geometry.update((u,v,i,j)=>{if(!i)B=vertebra(v*14);return point(B,u*TAU)})
 dewlap.geometry.update((u,v,i,j)=>{if(!i)B=vertebra(6+7.94*v);return point(B,PI+(u-.5)*1.66,.046+.136*sin(v*196)+inflation*v**3*.95)})
 let n=0,m=0,k=0
 for(let i=0;i<73;i++){
 let f=i/73,e=.32+13.52*f,B=vertebra(e),r=.58+.52*S(.04,.59,f),b=1-.26*S(.76,1,f)
 let count=Math.ceil(3.45*B.w**.74)
 for(let j=-count;j<=count;j++){
 let a=(j+(i%2)*.5)*2.18/count,cs=cos(a),sn=sin(a),normal=unit(B.y.clone().multiplyScalar(cs).addScaledVector(B.x,sn)),
 x=unit(normal.clone().cross(B.z)),l=stripeSeeds[n+m],p=point(B,a,-.077)
 D.position.copy(p);D.quaternion.setFromRotationMatrix(orients.makeBasis(x,normal,B.z))
 D.rotateX(.027+.11*l+.051*sin(i*9+j*8));D.rotateY(-.31*sn+.43*(l-1))
 D.scale.set(1.63*B.w/count*l,.73*r*l*b,(1.17-.32*S(.7,.97,f))*l)
 D.updateMatrix()
 if((i*5+j*2)%7<2 && m<999)edges.setMatrixAt(m++,D.matrix);else ridges.setMatrixAt(n++,D.matrix)
 }
 if(i%2===1||i>44){
 D.position.copy(point(B,0,-.32));D.quaternion.setFromRotationMatrix(orients.makeBasis(B.x,B.y,B.z));D.rotateX(-.085+.24*sin(i*5));
 D.scale.set(1.59*r,r*(1+1.56*S(.36,.84,f)+.22*sin(i*19)),1.29*r);D.updateMatrix();spines.setMatrixAt(k++,D.matrix)
 }
 }
 ridges.count=n;edges.count=m;spines.count=k;for(let g of [ridges,edges,spines])g.instanceMatrix.needsUpdate=true
 head.position.copy(A[14]);head.rotation.set(.139+.235*(1-wake)+.059*sin(t*1.05)-.36*roar-.23*spring-.095*flying,.62*(1-lift)-.145*sin(t*.83)+.085*S(12,14,t),-.11+.123*lift+.083*sin(t*1.56),'YXZ')
 jaw.rotation.x=.026+.022*breath+.443*roar+.018*sin(t*22)*roar+.072*spring
 let state={t,wake,lift,roar,crouch,spring,flying,breath,inflation,up,bank,hipY,shoulderY,lunge,shrug,origin,A,vertebra,point}
 for(let f of anatomy)f(t,state)
 return state
}
for(let s of [-1,1]){
 let keel=patch(dragon,wing,14,44,null,1,1),barb=patch(dragon,claw,12,40)
 anatomy.push((t,{vertebra})=>{
 let samples=[]
 keel.geometry.update((u,v,i,j)=>{
 if(i===0){let B=vertebra(v*2.07),w=sin(v*PI)**.65
 samples[j]=[B, B.o.clone().addScaledVector(B.x,s*(B.w+9.44*w*(1-v))).addScaledVector(B.y,w*(.26+s*.51+sin(t-v*3))).addScaledVector(B.z,-14.82*w*(1-v)**1.46)]
 }
 let [B,Q]=samples[j];return vec(B.o,Q,u).addScaledVector(B.y,.31*sin(PI*u))
 })
 dendrite(barb.geometry,samples.map(a=>a[1]),samples.map((a,i)=>.037+.22*sin(PI*i/44)),Y,.089)
 })
}

const paws=[]
for(let s of [-1,1])for(let front of [true,false]){
 let limb=patch(dragon,skin,30,54,null,2,3.4),sinew=patch(dragon,browM,14,35),pad=group(dragon),toes=[]
 let haunch=orb(dragon,skin,V(),1,1,1),fore=front?1:-1
 orb(pad,skin,V(0,.86,0),1.99,1.04,2.03)
 for(let j=0;j<7;j++)blade(pad,armor,V(1.68*sin(j*.8),1.23,1.23*cos(j*.8)),.64,.68,1.14,-.46,j*.8,.1)
 bake(pad)
 for(let i=-1;i<=2;i++){
 let d=i-.5,finger=group(pad),reach=1-.16*abs(d)
 finger.position.set(d*1.05,.7,.94-.32*abs(d));finger.scale.set(.89,.88,reach)
 finger.rotation.y=d*.293+s*.039
 horn(finger,skin,[V(0,.19,-.68),V(0,.19,.65),V(0,.37,1.5),V(0,-.028,2.47),V(0,.05,2.88)],[.37,.77,.69,.64,.26],Y,.093,1.12)
 horn(finger,claw,[V(0,-.073,2.07),V(0,.29,2.72),V(.024,.08,3.51),V(-.132,-.76,4.14)],[.49,.57,.4,.018],Y,.129,1.12)
 for(let j=0;j<4;j++)blade(finger,armor,V(0,.71+.18*sin(j*1.42),.21+.64*j),.61,.68,.62,.39-.22*j)
 bake(finger);toes.push(finger)
 }
 if(front&&s===1)paws.push(pad)
 anatomy.push((t,{up,crouch,spring,flying,shoulderY,hipY,lunge,breath})=>{
 let y=front?shoulderY:hipY,k=front?1:.82,z=front?9:-7,step=front?.0:.45,release=S(23.95+step,25.32+step,t),fly=S(24.2+step,27.59+step,t)
 let grip=pulse(20.24+.13*s,22.72,24.07+step,24.86+step,t)
 let ankle=V(s*(6.38+(.26*sin(t*1.06)+.59)*fly),-.08+release*(2.82+fly*(y-5.72)),z+1.11*s+mix(-4.68*max(0,min(t-23.66,.48+step))**2,-8.36-1.09*sin(phase(t-.63)),fly))
 pad.position.copy(ankle);pad.rotation.x=release*(1.18+1.21*fly)
 pad.rotation.y=.16*s
 toes.forEach((toe,i)=>{toe.rotation.x=-.036+.11*grip+.46*release+.029*sin(t*3.79+i)*grip;toe.rotation.y=(i-1.5)*(.31-.12*grip-.079*release)+.05*s})
 let root=V(s*3.76,y+.95,z-2*fore+lunge),
 elbow=V(s*(7.17+1.16*crouch-1.55*fly),y*.73+.35+fly*1.71,z-fore*(3.33+1.98*crouch)+lunge-3.73*fly),
 joint=plus(ankle,0,2.23+fly,fore*(-1.85+fly*1.6)+fly*2.44)
 if(!front)elbow.z-=2.02
 haunch.position.copy(vec(root,elbow,.46));haunch.scale.set(3.05-.31*k+.46*crouch,4.37+.24*breath,3.45+.21*crouch);haunch.rotation.x=.44*fore+.66*fly
 let a=[root,vec(root,elbow,.62),elbow,vec(elbow,joint,.39),joint,plus(ankle,0,1.12,0),plus(ankle,0,.85,0)]
 dendrite(limb.geometry,a,[2.05,3.25+.34*crouch,2.22,2.07,1.32,1.56,.56],X,.088,[1,1.04,1.06,.82,1,1,1])
 dendrite(sinew.geometry,a.map((p,i)=>plus(p,s*[1.8,2.58,2.01,1.58,1.23,.88,.45][i],0,-.36*fore)),[.23,.94,.75,.57,.28,.22,.02],X,.07,.59)
 })
}
const numF=6
for(let s of [-1,1]){
 let arm=patch(dragon,skin,32,60,null,2,6),knuckle=patch(dragon,crest,19,19),flex=patch(dragon,browM,16,39),webs=[],fingers=[],lines=[]
 for(let k=0;k<numF;k++){
 webs.push(patch(dragon,wing,21,37))
 fingers.push(patch(dragon,k===0?armor:wingTendon,14,36,null,1,4))
 let a=[];for(let j=0;j<3;j++)a.push(patch(dragon,veinM,5,30))
 lines.push(a)
 }
 let armWeb=patch(dragon,wing,24,48)
 anatomy.push((t,{up,lunge,crouch,shoulderY,shrug,flying,breath,spring})=>{
 let u=t-(s<0?.47:0),open=S(4.63,10.69,u),spread=S(6.07,11.51,u),first=S(23.11,24.31,u+.25*(1-s)),
 amp=1-.74*S(33.21,36.8,t),roll=.047*s*sin(t*1.09)
 function wave(delay){
 let a=t-delay-.054*s
 return mix(.23+.107*sin(t*1.1+delay+s*.25)+.65*S(20.61+delay,23.97+delay,u),.728*cos(phase(a))*amp+.086, S(23.86,24.88,a))+roll
 }
 let root=V(3.42*s,shoulderY+2.69+shrug,4.89+lunge),
 elbow=plus(root,s*(3.13+10.98*open),3.14+11.86*sin(wave(.013))*open+1.96*crouch,-12.37+5.51*open),
 wrist=plus(elbow,s*(.46+17.89*cos(wave(.21))*open),5.03+13.87*sin(wave(.24))*open+3.94*sin(open*PI),11.72+2.8*open-3.48*flying),
 hip=V(3.12*s,8.9+up*.68,-8.45),
 peak=plus(wrist,s*1.83,2.01,2.97)
 let path=[root,vec(root,elbow,.37),elbow,vec(elbow,wrist,.31),vec(elbow,wrist,.76),wrist,plus(wrist,s*.78,.13,.23)]
 dendrite(arm.geometry,path,[3.26,3.12+.42*crouch,1.97,1.66,1.13,1.29,.49],Y,.067,[1,1.17,1.13,.94,.92,.78,.81])
 dendrite(knuckle.geometry,[wrist,vec(wrist,peak,.56),peak,plus(peak,0,-.24,.67)],[.94,.53,.17,.014],X,.081)
 dendrite(flex.geometry,path.map((p,i)=>plus(p,.1*s,[1.2,2.93,1.81,1.27,.76,.81,0][i],-.12)),[1.2,1.34,.86,.71,.51,.34,.11],Z,.083,.47)
 let sheets=[]
 for(let k=0;k<numF;k++){
 let a=[.23,-.21,-.632,-1.063,-1.51,-1.94][k],len=[43,40.5,38.4,36.1,34.74,33.56][k]
 let f=S(.08*k,.61+.076*k,spread),pts=[]
 for(let i=0;i<=37;i++){
 let l=i/37,waveY=wave(.29+.46*l+.047*k),theta=mix(-1.42-.059*k,a-.28*l+.07*sin(l*PI),f)
 let angle=waveY-.112-.241*l+.104*cos(k*.81+t*.65)-.048*k-.15*spring
 let pt=plus(wrist,s*len*l*cos(theta)*mix(.77,cos(angle),f),len*l*mix(-.283-.017*k+.062*sin(5*l),sin(angle)*(.99-.067*k),f)+sin(l*PI)*mix(-.83,2.84,f),len*l*sin(theta)*mix(.96,.932,f)-l*l*1.67)
 let floorY=1.62+1.21*sin(l*PI)-(dragon.position.y-cap)*.69-8*S(25,26.21,t)
 pt.y+=Math.log1p(exp(floorY-pt.y))*(1-S(25,26.54,t))
 pts.push(pt)
 }
 sheets.push(pts)
 dendrite(fingers[k].geometry,pts,pts.map((p,i)=>(k===0?1.26:.84)*(1-.89*(i/37))*(.83+.26*pow(abs(cos(i/37*PI*3)),12))),Y,.127,.87)
 }
 sheets.push(sheets[5].map((p,i)=>vec(wrist,hip,i/37)))
 for(let k=0;k<numF;k++){
 let tendons=[[],[],[]],A=sheets[k],B=sheets[k+1]
 webs[k].geometry.update((a,v,i,j)=>{
 let p=vec(A[j],B[j],a),loft=sin(PI*a)*v
 p.lerp(wrist,loft*(.047+.136*spread)*v**5);p.z+=loft*(1.26+2.19*spread)*v**4
 p.y+=loft*((.42+1.54*spread)*sin(v*PI+.31)+.63*spread*(1-v)+.56*cos(phase(t-.65)-v*1.47)*v)+.146*sin(PI*a*6)*sin(v*5.74+tmWave(t,k))*(1.21-.71*spread)*v
 if(i===4||i===10||i===17)tendons[i===4?0:i===10?1:2].push(p)
 return p
 })
 tendons.forEach((pts,j)=>dendrite(lines[k][j].geometry,pts,pts.map((p,i)=>.078-.068*i/37),Y,.05))
 }
 armWeb.geometry.update((a,v)=>{let p=curve([root,elbow,wrist],a*2),b=vec(hip,wrist,a)
 return plus(vec(p,b,v),0,1.21*sin(PI*v)*sin(a*PI),0)})
 })
}
function tmWave(t,k){return t*2.8+k*1.934}

const land=group(),town=group(),rock=mat(0x444951,5),rockB=mat(0x373d43,5),barren=mat(0x645b4f,5),sand=mat(0x897765,5),wood=mat(0x634638,6),beam=mat(0x423736,6),lime=mat(0xb7a794,5),roof=mat(0x59443d,6),amber=mat(0xffbd61,7),red=mat(0x984733,6),sail=mat(0xc8b79b,6),rail=mat(0x302929,6),stoneM=mat(0x695f54,5)
const cube=(p,m,x,y,z,w,h,d,ax=0,ay=0,az=0)=>{let o=orb(p,m,V(x,y,z),w,h,d,ax,boxG);o.rotation.set(ax,ay,az);return o}
function beamBetween(p,m,a,b,w){
 let o=orb(p,m,vec(a,b,.5),w,a.distanceTo(b),w,0,boxG)
 o.quaternion.setFromUnitVectors(Y,unit(b.clone().sub(a)));return o
}
function cliff(x,y,z,w,d,rough=.18,m=rock,segments=15,h=11,capRadius=.65){
 let r=R(0,80),lut=[],dx=R(-.17,.17),dz=R(-.2,.2)
 for(let i=0;i<segments;i++)lut.push(R(1-rough,1+rough))
 patch(land,m,segments,h,(u,v,i,j)=>{
 let a=u*TAU,k=lut[i%segments],l=.039*cos(j*1.7+r+a*5)+.058*sin(a*8+v*6+r)+.06*sin(a*5+v*2+r),e=pow(v,3.8),f=(1.13-.29*v+l+rough*.29*sin(i%segments+j*8.1+r))*k*mix(1,capRadius,S(.77,.99,v))
 if(j==h)f=0
 let yy=j===h?y:-6+(y+6)*min(1,v*1.05)+y*rough*.74*sin(a*3+v*3+r)+.047*y*sin(v*5+a*5+r)
 return V(x+w*(f*cos(a)+dx*(1-v)),yy,z+d*(f*sin(a)+dz*(1-v)))
 })
}
cliff(0,25.93,-4,15.95,25.62,.084,rock,44,19,.91)
cliff(-5,23.1,-33,17,38,.18,rockB,28,13,.8)
for(let j=0;j<98;j++){
 let a=j*2.4,r=R(.79,1.14),z=R(-64,12)
 if(j<48)cliff(13*cos(a)*r,R(12,26)-4*r,18*sin(a)*r-2,R(2,6),R(2,6),.17,j%4?rock:rockB,9,10,.73)
 else cliff((j%2?1:-1)*R(10,19),R(6,23),z-12,R(2,6),R(2,6),.24,j%2?rock:rockB,9,9)
}
patch(land,barren,84,112,(u,v)=>{
 let a=u*TAU,f=v**.7,x=14*f*cos(a),z=-4+22*f*sin(a),y=cap-.22+.096*sin(1.68*x+z*2.11)+.07*sin(z*3.6)+.15*cos(x-.71*z)+R(-.058,.058)-2.27*S(.887,1,f)
 return V(x,y,z)
})
for(let i=0;i<265;i++){
 let q=R(-2.4,2.4),r=R(23,38)
 cliff(cos(q)*r,R(.24,6.06),sin(q)*r*1.28-13,R(1.1,6),R(1.2,6),.25,i%4?rock:rockB,7,5)
}

// Wind-eroded headlands behind the cove
function ridgeNoise(a,r){
 return .38*sin(a*3+.7*r)+.21*sin(a*7+1.1*r)+.127*cos(a*13+.51*r)+.1*sin(a*24+r)+.059*sin(a*48+1.143*r)+.046*cos(a*79+.36*r)+.033*sin(a*132+.56*r)
}
for(let i=0;i<2;i++){
 patch(land,rockB,640,24,(u,v,j,k)=>{
 let a=-PI*1.02+u*PI*1.32,r=451+158*i+66*sin(5*a+i)+89*v+47*ridgeNoise(a*2,7*v+33*i)
 let y=(26+23*i+31*ridgeNoise(2*a,1.55*i)+16*ridgeNoise(7*a,i*6))*S(0,.13,u)*S(1,.84,u)
 return V(cos(a)*r, -4+v*y+R(-2,2)*v,sin(a)*r)
 })
}
function stack(x,z,h,w){
 let r=R(0,7),skew=R(-.5,.5)
 patch(land,rockB,46,29,(u,v,i,j)=>{
 let a=u*TAU,rs=ridgeNoise(a,r+v*1.9),rw=1.06-.45*v-.48*S(.58,1,v),cap=S(.91,1,v)
 let f=(rw+.27*rs+.049*sin(a*19+3*v+r)+.03*sin(a*8+29*v)+.038*R(-1,1))*(1-cap)
 let y=-3+(h+3)*v+(1-cap)*(2.4*ridgeNoise(3*a,r+v*6)+3*rs)
 return V(x+w*(f*cos(a)+skew*v),y,z+w*(.84*f*sin(a)-.23*v))
 })
}
for(let [x,z,h,r] of [[-204,52,45,24],[-255,94,22,17],[155,-140,45,24],[184,272,31,13],[-399,347,26,10],[-526,471,92,38],[109,544,63,26]]){
 stack(x,z,h,r)
 for(let i=0;i<6;i++)stack(x+R(-1.2,1.2)*r,z+R(-r,r),h*R(.14,.79),r*R(.18,.78))
}
bake(land)
let chips=instances(scene,new T.IcosahedronGeometry(1,0),rockB,1400)
for(let i=0;i<1400;i++){let a=R(0,TAU),r=sqrt(R()),w=R(.04,.69)*r;inst(chips,i,V(13*r*cos(a),cap-.212+R(-.12,.18)-2*S(.89,1,r),-4+21*r*sin(a)),w,.37*w,w*.87,R(-.26,.26),R(0,6),R(-.41,.41))}
let quay=group(town)
for(let i=0;i<3;i++){
 let x=25+i*9
 for(let j=-6;j<100;j++){
 let z=j*.48
 cube(quay,wood,x,1.34+R(-.024,.024),z,R(3.22,3.36),.19,.45,0,R(-.013,.013))
 if(j%7===0)for(let s of [-1,1])cube(quay,beam,x+1.61*s,.16,z,.24,R(3.26,4.3),.26,0,.13,.036*s)
 }
}
cube(quay,beam,34,1,10,28,.85,5)
cube(quay,beam,34,1,34,28,.85,3)
for(let i=0;i<16;i++){
 let x=22+(i%4)*6,z=-17+floor(i/4)*6.38
 let h=R(3.28,5.13),w=R(3.64,5.17)
 cube(quay,beam,x,.63,z,5.66,2.06,6.42)
 cube(quay,i%3?stoneM:lime,x,1.47+h/2,z,w,h,5.33)
 for(let s of [-1,1]){
 cube(quay,roof,x+s*w*.25,2.09+h,z,w*.67,.29,5.9,0,0,-s*.56)
 cube(quay,wood,x+s*w*.44,1.5+h/2,z+2.715,.21,h,.2)
 for(let j=0;j<2;j++)cube(quay,(i+j)%3===1?amber:dark,x+s*w*.23,2.43+h*.43*j,z+2.679,.58,.81,.09)
 }
 cube(quay,stoneM,x+1,3+h,z-.43,.78,2.3,.68)
}
bake(quay)
function cyl(p,m,x,y,z,r,R,h,n=18){
 return patch(p,m,n,3,(u,v)=>V(x+mix(r,R,v)*sin(u*TAU),y+v*h,z+mix(r,R,v)*cos(u*TAU)))
}
function beacon(x,z,size){
 let b=group(town);b.position.set(x,0,z);b.scale.setScalar(size)
 cyl(b,rockB,0,-2,0,5.8,4,5,12);cyl(b,stoneM,0,3,0,3.49,2.26,14,20)
 for(let y of [3,4,8,12,16,16.47]){let r=3.98-y*.093;cyl(b,beam,0,y,0,r,r+.1,.37,20)}
 cyl(b,beam,0,16.87,0,3.39,3.4,.47)
 cyl(b,amber,0,17.5,0,1.46,1.46,2.17)
 cyl(b,roof,0,19.76,0,2.8,.055,3.06)
 for(let i=0;i<16;i++){
 let a=i*PI/8
 cube(b,rail,3.27*cos(a),17.86,3.27*sin(a),.105,1.32,.1)
 if(i%2===0)cube(b,beam,1.49*cos(a),18.62,1.49*sin(a),.26,2.89,.27)
 if(i%4===0)cube(b,dark,2.69*cos(a),11.6,2.69*sin(a),.59,1.74,.52)
 }
 cyl(b,beam,0,18.47,0,3.38,3.38,.12)
 cube(b,rail,0,22,0,.15,6,.15)
 bake(b);flag(b,V(0,24.9,0),3.82,1.13,red)
}
const cloth=[],boats=[]
function flag(parent,p,w,h,m,rot=0){
 let g=patch(parent,m,22,7);g.position.copy(p);g.rotation.y=rot;cloth.push([g,w,h])
}
beacon(30.4,20.4,.82);
for(let i=0;i<13;i++){
 let boat=group(town),h=R(5.58,9.09),x=[29.4,38.4,47.32,52.68][i%4],z=11.41+floor(i/4)*12.15+R(-2,2)
 if(i===4)continue
 boat.position.set(x,0,z);boat.rotation.y=R(-.29,.31)
 patch(boat,i%3?wood:beam,24,10,(u,v)=>{let a=u*TAU;return V(sin(a)*(.37+.89*v),-.63+v*1.65+.45*cos(a)**4,cos(a)*(2.71+1.48*v))})
 cube(boat,beam,0,h*.5,0,.141,h,.177)
 cube(boat,wood,0,.71,0,1.55,.13,5.92)
 cube(boat,beam,0,h-.67,0,4,.12,.11,0,.2,.22)
 for(let s of [-1,1])beamBetween(boat,rail,V(0,h-.12,0),V(0,1,s*3.87),.044)
 if(i%3===2)patch(boat,i%2?red:sail,12,14,(u,v)=>V((u-.5)*3.93,1.56+v*(h-2.21)+.94*(u-.5),.88*sin(PI*u)-u*.56+.24*sin(v*PI)))
 bake(boat);flag(boat,V(0,h,0),1.74,.45,i%2?red:sail)
 boats.push([boat,h,x,z])
}
function seabird(){
 let b=group(),w=[]
 orb(b,sail,V(),.112,.13,.44);orb(b,sail,V(0,.077,.345),.106,.12,.139);orb(b,claw,V(0,.057,.49),.039,.032,.143)
 for(let s of [-1,1]){
 let g=patch(b,sail,16,5);w.push([s,g])
 }
 bake(b)
 return [b,w]
}
let gulls=Array.from({length:23},seabird)
function harbor(t,state){
 let wind=un.wind.value=pulse(24.63,25.68,26.7,28.39,t)
 for(let [g,w,h] of cloth)g.geometry.update((u,v)=>V(w*u,-h*(v+.15*u+.079*sin(7*u-t*5)+.13*sin(8*t)*wind*u),w*u*(.128+.113*wind)*sin(8*u-6*t-13*wind+.64*v)))
 for(let [b,h,x,z] of boats){b.position.y=.095*sin(t*1.56+x*.13-z*.4)+.38*wind*sin(z+t*4);b.rotation.z=.087*sin(t*1.84+h)-wind*.21;b.rotation.x=.044*sin(t*1.2+x)-wind*.054}
 gulls.forEach((item,i)=>{
 let [g,w]=item;let v=t*1.9+i*.14
 if(i===0) {
 let a=t-13.465
 g.position.copy(head.localToWorld(plus(EYE,3.22+.44*a,.35-.86*a,-.13+6.37*a)));g.rotation.set(0,head.rotation.y,.24)
 g.visible=t>11.6&&t<15.9
 }else{
 let a=t*.17+18.54*i,r=37+i*.77
 g.position.set(r*cos(a)+4,10+i*.97+2.6*sin(a*3)+15*S(24,28,t),18+sin(a)*r+37*S(24,32,t))
 g.rotation.y=-a;g.rotation.z=.44*cos(a)
 }
 for(let [s,o] of w)o.geometry.update((u,v)=>V(s*u*1.02,.32*sin(PI*u)+.44*u**1.3*sin(v*.2+t*10.91+i*73)*(.54+.45*cos(i+t*1.42)),(.51-v)*(.39-.32*u**3)-.24*u**4+.09*sin(PI*u)))
 })
}

const vaporM=shader(`
varying float opacity;varying vec3 tint;
void main(){
 vec2 p=U-.5;float q=sat(1.-4.*dot(p,p));
 float d=fb(U*6.+vec2(tm*.19,tm*.1)+P.xy*.09);
 gl_FragColor=vec4(tint,opacity*pow(q,2.)*ss(.18,.76,d));
}`,{},`
attribute vec3 tintA;attribute float alpha;
varying vec3 P,N,L,tint;varying vec2 U;varying float opacity;
void main(){vec4 a=instanceMatrix[3];P=a.xyz;
 vec4 v=viewMatrix*a;v.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
 U=uv;opacity=alpha*smoothstep(2.,19.,-v.z);tint=tintA;gl_Position=projectionMatrix*v;}`)
vaporM.depthWrite=false;vaporM.transparent=true;vaporM.forceSinglePass=true
let mist=layer(instances(scene,new T.PlaneGeometry(1,1),vaporM,245),1)
let alpha=new T.InstancedBufferAttribute(new Float32Array(245),1),tints=new T.InstancedBufferAttribute(new Float32Array(245*3),3)
mist.geometry.setAttribute("alpha",alpha);mist.geometry.setAttribute("tintA",tints)
let ash=layer(instances(scene,new T.IcosahedronGeometry(1,0),rockB,390),1),drops=layer(instances(scene,new T.TetrahedronGeometry(.79),mat(0xb0ced3,7),1980),1)
const scud=Array.from({length:2100},()=>Array.from({length:8},()=>R()))
function particles(t,state){
 let k=0;
 function puff(p,a,b,d,r=.68,g=.749,h=.79){
 if(d<=.001)return
 inst(mist,k,p,a,b,1);alpha.setX(k,d);tints.setXYZ(k,r,g,h);k++
 }
 for(let i=0;i<77;i++){let [a,b,c,d,e]=scud[i],pos=V(a*392-202+t*1.35,b*14,c*263-127)
 puff(pos,44+72*d,8+e*18,.17+.18*d)}
 for(let i=0;i<43;i++){
 let [a,b,c,d,e]=scud[i+100],p=V(850*a-546+t*1.37,3+b*15,1050*c-376)
 if(abs(p.x)>72||p.z< -72||p.z>440)puff(p,232+136*e,31+23*d,.39,.64,.71,.766)
 }
 for(let i=0;i<23;i++){
 let [a,b,c,d,e]=scud[i],v=(a+t*.47)%1
 let p=head.localToWorld(V((i%2?1:-1)*(2.05+3*v+d),.73-v*2.58+v*b*4,7.77+v*11))
 puff(p,1+7*v,1+5*v,sin(PI*v)*.137*(pulse(1.05,2.6,4.45,5.72,t)+pulse(15.1,16.3,19.63,20.49,t)))
 }
 for(let i=0;i<127;i++){
 let [a,b,c,d,e,f,g]=scud[230+i],u=t-23.76-b*1.35-(i>59?1:0),v=clamp(u/3.32),z=TAU*a,r=6+u*(4+8*c)
 if(i<60)puff(V(r*cos(z),26+v*9*e,5+r*sin(z)+14*v),6+v*24,4+v*16,sin(PI*v)*.63,.51,.477,.446)
 else puff(V((r+21)*cos(z)+4,v*13*e,17+(r+21)*sin(z)),7+v*31,6+v*24,sin(PI*v)*.76,.76,.83,.84)
 }
 mist.count=k;mist.instanceMatrix.needsUpdate=alpha.needsUpdate=tints.needsUpdate=true
 ash.visible=t>21.4&&t<28.31;drops.visible=t>24.79&&t<30
 for(let g of [ash,drops])if(g.visible){
 let spray=g===drops
 for(let i=0;i<g.count;i++){
 let [a,b,c,d,e,f,h,j]=scud[i],grip=i<64&&!spray,u=max(0,t-(spray?24.81:grip?21.58:23.78)-1.49*b),angle=a*TAU,r=(spray?22:grip?1.7:4)+c*(grip?1.48:9)+u*(spray?18:grip?1:4)*(e+.29)
 let p=V(r*cos(angle)+(grip?6.2:0),(spray?0:25.91)+u*((grip?2:spray?16:11)*d-4.9*u),r*sin(angle)+(grip?11:9)+u*f*4),w=u>0&&u<3.3?(spray?.09:grip?.088:.26)*(.21+j):.0001
 inst(g,i,p,w,w*(spray?2.7:.467),w*1.06,u*a*4.24,h*6,u*3.75*d)
 }
 g.instanceMatrix.needsUpdate=true
 }
}
const cuts=[0,5.75,11.75,15.75,20,23.75,29,34.25,40]
function cinematography(t,state){
 let j=cuts.findIndex(v=>v>t)-1;if(j<0)j=7
 let u=clamp((t-cuts[j])/(cuts[j+1]-cuts[j])),s=S(0,1,u),e=.51*u+.49*s,O=state.origin,H=head.getWorldPosition(V()),eye=head.localToWorld(EYE.clone()),C=plus(O,0,11,3),p,q,f,bl,roll=0
 switch(j){
 case 0:
 p=vec(V(47.33,1.91,59.96),V(44.9,4.51,46.81),u)
 q=vec(V(21,5.48,15),V(5.1,30.75,12.11),e)
 f=43-1*u;bl=1.87;break
 case 1:
 p=vec(V(60,7,79),V(35,9.9,129),u)
 q=vec(V(8,29,8),V(1,34,4),e)
 f=40+2*u;bl=1.09;break
 case 2:
 p=head.localToWorld(plus(EYE,9.8-3.81*u,.02+.67*u,3.59-2.93*u))
 q=head.localToWorld(plus(EYE,.26,.18,.44-.78*e))
 f=26-3*u;bl=6.4;roll=.045;break
 case 3:
 p=vec(V(25,34.69,52.39),V(32.75,31.02,43.27),u)
 q=vec(H,C,.124);f=34+1.63*e;bl=2.68;break
 case 4:
 p=vec(V(13.06,27.62,21.6),V(17.12,28.06,22.49),u)
 q=vec(V(6,27.13,11.47),V(4,32.64,8.24),e)
 f=33+13*e;bl=3.07;break
 case 5:
 p=vec(V(27,8,122),V(114,14,143),e)
 q=vec(plus(C,0,8,1),plus(C,0,3,1),e)
 f=49+1.36*u;bl=1.43;break
 case 6:
 p=plus(C,106+3*u,-11+33*u,66-111*u)
 q=vec(C,H,.32)
 f=41+3.25*e;bl=.96;break
 case 7:
 p=plus(C,77+51*u,22-37*u,-99-92*u)
 q=plus(C,-8,-2+17*u,6)
 f=41.53-11.31*u;bl=.86;break
 }
 let shake=.00108+.0026*state.roar+.0051*pulse(24.63,25.44,25.63,27.11,t)
 let d=p.distanceTo(q)
 p.x+=d*shake*(sin(2.34*t)+.21*sin(17.64*t))
 p.y+=d*shake*(.84*sin(1.79*t)+.21*sin(25.16*t))
 cam.position.copy(p);cam.lookAt(q);cam.rotateZ(roll+.0015*sin(t*2.78));cam.fov=f;cam.updateProjectionMatrix()
 un.focus.value=j===2?p.distanceTo(eye)-.69:d;un.aperture.value=bl
}
let prev,orbit=false,controls=filming?null:new OrbitControls(cam,renderer.domElement)
let focusMode=0
function focusPoint(state){
 return focusMode===1?head.getWorldPosition(V()):focusMode===2?paws[0].getWorldPosition(V()):plus(state.origin,0,10,1)
}
function frame(t){
 un.tm.value=t;let state=pose(t);dragon.updateMatrixWorld(true);harbor(t,state);particles(t,state)
 if(orbit){
 let target=focusPoint(state),delta=target.clone().sub(prev||target);cam.position.add(delta);controls.target.add(delta);controls.update()
 un.focus.value=cam.position.distanceTo(controls.target);un.aperture.value=0
 }else cinematography(t,state)
 prev=focusPoint(state)
 draw();return state
}

if(filming){
 window.make=async(i,mode,w=1920,h=1080)=>{
 if(buf.width!==w||buf.height!==h)resize(w,h)
 frame(i/60)
 if(mode==='test')return renderer.domElement.toDataURL('image/jpeg',.947).split(',')[1]
 if(!window.pixels||window.pixels.length!==4*w*h)window.pixels=new Uint8Array(w*h*4)
 const gl=renderer.getContext()
 gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,window.pixels)
 if(gl.isContextLost())throw Error('WebGL context lost')
 let r=await fetch('/frame',{method:'POST',body:window.pixels});if(!r.ok)throw Error('Frame rejected')
 }
 window.engine=()=>{let gl=renderer.getContext();return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
}else startViewer()

function startViewer(){
 const $=id=>document.getElementById(id),ui=document.body,slider=$('time'),snd=$('audio'),buttons=[...$('focus').children]
 const chapters=['Gelgit','Kanadın gölgesi','Bakış','Çağrı','Taşa tutunma','Kalkış','Açıkta','Ufuk']
 let running=false,now=0,epoch=0,last=0,timer,dirty=true
 controls.enabled=false;controls.minDistance=1.7;controls.maxDistance=293;controls.addEventListener('change',()=>dirty=true)
 for(let t of cuts.slice(1,-1)){let e=document.createElement('span');e.className='mark';e.style.left=t*2.5+'%';$('track').append(e)}
 function size(){let w=16*Math.ceil(Math.min(innerWidth,innerHeight*16/9)*devicePixelRatio/16);w=min(1600,w);resize(w,w*9/16);dirty=true}
 addEventListener('resize',size);size()
 function appear(){ui.classList.remove('hidden');clearTimeout(timer);if(running&&!orbit)timer=setTimeout(()=>ui.classList.add('hidden'),2450)}
 for(let evt of ['pointermove','pointerdown','keydown','focusin'])addEventListener(evt,appear)
 function icon(k,d,name){$(k).innerHTML='<svg viewBox="0 0 24 24">'+d+'</svg>';$(k).title=name;$(k).setAttribute('aria-label',name)}
 function icons(){
 icon('play',running?'<path stroke-width="3.5" d="M8 5v14M16 5v14"/>':'<path fill="currentColor" d="M7 4v16l13-8Z"/>',running?'Duraklat':'Oynat')
 icon('sound','<path d="M3 9h4l5-5v16l-5-5H3z"/>'+(snd.muted?'<path d="m16 10 5 5m0-5-5 5"/>':'<path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>'),snd.muted?'Sesi aç':'Sesi kapat')
 }
 function seek(t){now=min(2399/60,max(0,t));epoch=performance.now()*.001-now;snd.currentTime=now;dirty=true}
 function toggle(){
 if(!running&&now>=2399/60)seek(0)
 running=!running
 if(running){seek(now);snd.play().catch(()=>{})}else snd.pause()
 icons();appear()
 }
 function mode(i){
 orbit=i>=0;focusMode=max(0,i);controls.enabled=orbit
 $('film').setAttribute('aria-pressed',!orbit);$('free').setAttribute('aria-pressed',orbit)
 $('help').hidden=!orbit;$('cue').hidden=orbit
 buttons.forEach((b,j)=>{b.hidden=!orbit;b.setAttribute('aria-pressed',i===j)})
 if(orbit){
 let state=pose(now);dragon.updateMatrixWorld(true);prev=focusPoint(state);controls.target.copy(prev)
 cam.position.copy(prev).add([V(67,27,74),V(13.6,1.75,8.7),V(6.4,3.9,8.51)][i]);cam.fov=42;cam.updateProjectionMatrix();controls.update()
 }
 dirty=true;appear()
 }
 buttons.forEach((b,i)=>b.onclick=()=>mode(i))
 $('free').onclick=()=>mode(0);$('film').onclick=()=>mode(-1);$('play').onclick=toggle
 $('sound').onclick=()=>{snd.muted=!snd.muted;icons()}
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 slider.oninput=()=>seek(+slider.value/60)
 renderer.domElement.ondblclick=()=>mode(orbit?-1:0)
 renderer.domElement.onclick=()=>{if(!orbit)toggle()}
 addEventListener('keydown',e=>{
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(e.code==='KeyO')mode(orbit?-1:0)
 if(e.code==='KeyM')$('sound').click()
 if(e.code==='KeyF')$('full').click()
 if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();if(running)toggle();seek(now+(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?1:1/60))}
 })
 function tick(ms){
 requestAnimationFrame(tick)
 if(running){
 now=snd.readyState>=2&&!snd.paused?snd.currentTime:ms*.001-epoch
 if(now>=39.994||snd.ended){now=2399/60;toggle()}
 dirty=true
 }
 if(dirty){
 let frameID=min(2399,Math.round(now*60));frame(frameID/60)
 slider.value=frameID;slider.style.setProperty('--pos',100*frameID/2399+'%')
 $('clock').textContent='00:'+String(floor(frameID/60)).padStart(2,'0')+'.'+String(frameID%60).padStart(2,'0')
 $('cue').textContent=chapters[cuts.findIndex(t=>t>frameID/60)-1];dirty=false
 $('load').hidden=true
 }
 }
 icons();requestAnimationFrame(tick)
}
