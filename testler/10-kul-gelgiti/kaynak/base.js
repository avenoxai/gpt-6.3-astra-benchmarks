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

