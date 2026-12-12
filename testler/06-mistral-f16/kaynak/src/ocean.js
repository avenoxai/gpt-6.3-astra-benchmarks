import * as T from './three.module.js'
import {V,rand,geom,tau,group} from './form.js'
export const light=V(-.69,.248,-.685).normalize()
export const azimuth=.612-Math.atan2(light.z,light.x)/tau
// Periodic multiscale height field. The first two channels contain the short wave slopes.
function turbulence(){
 let n=1024,a=new Float32Array(n*n),b=new Float32Array(n*n)
 for(let k=4;k<=512;k*=2){
 let grid=Float32Array.from({length:k*k},()=>rand()-.5)
 for(let y=0;y<n;y++){
 let v=y*k/n,j=Math.floor(v);v-=j;v*=v*(3-2*v);let row=j*k,row2=((j+1)%k)*k
 for(let x=0;x<n;x++){
 let u=x*k/n,i=Math.floor(u),h=(i+1)%k;u-=i;u*=u*(3-2*u)
 let z=(grid[row+i]*(1-u)+u*grid[row+h])*(1-v)+(grid[row2+i]*(1-u)+u*grid[row2+h])*v
 a[y*n+x]+=z*Math.pow(k/4,-.565)
 b[y*n+x]+=z*Math.pow(k/4,-.89)
 }}}
 let dat=new Uint8ClampedArray(n*n*4)
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){
 let i=z*n+x;dat[4*i]=128+2750*(b[z*n+(x+1)%n]-b[z*n+(x+n-1)%n])
 dat[4*i+1]=128+2750*(b[(i+n)%(n*n)]-b[(i+n*n-n)%(n*n)])
 dat[4*i+2]=128+116*a[i];dat[4*i+3]=128+310*(a[i]-b[i])
 }
 let t=new T.DataTexture(new Uint8Array(dat.buffer),n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t
}
const air=`
uniform sampler2D env;
uniform vec3 sun;
uniform float offset;
vec3 clouds(vec3 d){
 float alt=asin(clamp(d.y,-1.,1.));
 return textureLod(env,vec2(atan(d.z,d.x)*.15915494+offset,.5+max(0.,alt*.71+.29*alt*alt*.64)*.31831),.45).rgb;
}
vec3 haze(vec3 d){
 float glow=pow(max(0.,dot(d,sun)),7.);
 return vec3(.645,.756,.828)+glow*vec3(1.3,.674,.197);
}
vec3 skyColor(vec3 d){
 float u=max(0.,dot(d,sun));float dist=length(d-sun);
 vec3 c=clouds(d)*vec3(.89,.975,1.104);
 c=mix(haze(d),c,smoothstep(-.012,.08,d.y));
 c+=vec3(1.,.587,.241)*(.4*pow(u,9.)+1.3*pow(u,122.)+3.1*pow(u,1960.)+26.*(1.-smoothstep(.006,.008,dist)));
 return c;
}
`
export function sea(scene,hdr,film){
 const noise=turbulence(),u={env:{value:hdr},sun:{value:light},offset:{value:azimuth},time:{value:0},boat:{value:V()},heading:{value:0},wind:{value:noise},jet:{value:V()}}
 let sky=new T.Mesh(new T.SphereGeometry(9100,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:u,
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:air+`varying vec3 ray;void main(){gl_FragColor=vec4(skyColor(normalize(ray)),1.);}`}))
 sky.frustumCulled=false;sky.renderOrder=8;scene.add(sky)
 let v=[],ix=[],m=film?564:384,n=film?269:201
 for(let k=0;k<=n;k++)for(let i=0;i<m;i++){
 let a=tau*i/m,r=1.1*k+1210*Math.pow(k/n,4)+6750*Math.pow(k/n,19)
 v.push(r*Math.cos(a),0,r*Math.sin(a))
 if(k){let b=(k-1)*m+i,c=(k-1)*m+(i+1)%m;ix.push(b,c,b+m,c,c+m,b+m)}}
 let mesh=new T.Mesh(geom(v,ix),new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
 vertexShader:`
 uniform float time,heading; uniform vec3 boat;
 varying vec3 pos;varying vec2 slope,local;varying float peak;
 void swell(vec2 dir,float k,float a,float speed){
 float f=k*dot(pos.xz,dir)+time*speed,cs=cos(f),sn=sin(f);
 pos.y+=a*sn;slope+=a*k*dir*cs;peak+=sn*a*k;
 }
 void main(){
 pos=position+vec3(cameraPosition.x,0.,cameraPosition.z);
 slope=vec2(0.);peak=0.;
 swell(vec2(.923,.384),.119,.691,1.06);
 swell(vec2(-.28,.96),.183,.44,1.34);
 swell(vec2(.636,.77),.244,.252,1.59);
 swell(vec2(.987,-.16),.447,.136,2.1);
 swell(vec2(-.5,.866),.56,.09,2.28);
 swell(vec2(.81,.59),.85,.055,2.775);
 swell(vec2(-.226,-.97),1.31,.032,-3.62);
 float c=cos(heading),s=sin(heading);local=mat2(c,s,-s,c)*(pos.xz-boat.xz);
 float q=local.y+157.,r=abs(local.x);
 pos.y+=smoothstep(0.,35.,q)*(1.-smoothstep(0.,410.,q))*1.64*exp(-.024*pow(abs(r-3.-.22*q),2.));
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`,
 fragmentShader:air+`
 varying vec3 pos;varying vec2 slope,local;varying float peak;
 uniform float time;uniform vec3 jet;uniform sampler2D wind;
 float falling(float a,float b,float x){return 1.-smoothstep(a,b,x);}
 void main(){
 vec3 D=pos-cameraPosition;float dist=length(D);D/=dist;
 float t=time;vec2 uv=pos.xz;
 mat2 spin=mat2(.8,.6,-.6,.8);
 vec4 flow=texture(wind,uv*.00112+t*.00061);uv+=flow.rg*2.12;
 vec4 a=texture(wind,uv*.026+vec2(.032,.016)*t);
 vec4 b=texture(wind,spin*uv*.057+vec2(-.034,.072)*t+.025*a.ab);
 vec4 c=texture(wind,uv*.217+vec2(.113,.086)*t+.006*b.ab);
 vec2 detail=(a.rg-.5)*.252+spin*(b.rg-.5)*.193+(c.rg-.5)*.178;
 float swell=peak+detail.x*.38;
 vec3 N=normalize(vec3(-slope.x+detail.x+(flow.r-.5)*.17,1.,-slope.y+detail.y+(flow.g-.5)*.13));
 vec3 R=reflect(D,N);R.y=abs(R.y);
 float nv=clamp(-dot(D,N),0.,1.);
 float fres=.025+.763*pow(1.-nv,4.7);
 vec3 refl=clouds(R)*vec3(.41,.596,.764);
 float bright=max(0.,dot(N,sun));
 float scatter=max(0.,pos.y*.38+.52+detail.y)*(.19+bright);
 vec3 water=vec3(.002,.021,.041)+vec3(.008,.102,.131)*scatter*(.68+.68*flow.b);
 float axial=max(dot(D,sun),0.);
 water+=vec3(.011,.155,.122)*pow(axial,5.)*max(0.,swell*2.);
 vec3 col=mix(water,refl,fres);
 float glint=max(0.,dot(R,sun));
 col+=vec3(1.,.704,.366)*(.36*pow(glint,35.)+3.*pow(glint,397.)+28.*pow(glint,4300.))*(.48+fres);
 // The foam field follows the swept path, with a crest thrown off either shoulder.
 float aft=local.y-142.,q=local.y+158.,d=max(0.,aft);
 vec2 tr=vec2(local.x-.00065*d*d,local.y);
 float xx=abs(tr.x);
 float noisy=(a.b-.5)*1.22+(b.b-.5)*.78+(c.a-.5)*.6;
 float rough=a.a*.44+b.a*.36+c.a*.2;
 float width=1.+18.8*smoothstep(-12.,143.,q)-4.1*smoothstep(248.,311.,q);
 float hull=abs(local.x)-width;
 float alongside=smoothstep(-4.,4.,q)*falling(0.,26.,aft);
 float contact=falling(-2.,26.,hull)*alongside;
 col*=1.-.72*contact;
 float froth=falling(.8,9.,hull+noisy*6.)*alongside;
 float curl=abs(xx-width-q*.113-.000059*d*d+noisy*(5.+q*.026));
 float bow=smoothstep(-4.,14.,q)*falling(31.,738.,q)*falling(.3,6.+max(q,0.)*.033,curl);
 float wash=falling(-10.,27.+.145*d,xx+noisy*(9.+.051*d))*smoothstep(-13.,26.,aft)*falling(0.,1230.,d);
 float line=abs(xx-14.-.058*d+noisy*(8.+d*.037));
 float race=falling(1.,12.+d*.023,line)*smoothstep(-28.,26.,aft)*falling(0.,1250.,d);
 float intensity=max(max(froth,bow),max(wash*.86,race));
 float breaker=smoothstep(.315,.449,swell+.14*noisy);
 float foam=smoothstep(.425,1.065,max(intensity,breaker)+1.04*(rough-.5)+.341*noisy);
 col=mix(col,vec3(.079,.375,.407),intensity*.87);
 col=mix(col,vec3(.91,1.,1.04)*(.55+.75*rough)*(.57+bright*.6),foam);
 vec2 sh=(pos.xz-jet.xz+jet.y*sun.xz/sun.y)/vec2(6.,8.);
 col*=1.-.41*falling(0.,2.,length(sh))*falling(20.,75.,jet.y);
 float fog=1.-exp(-mix(.00057,.000295,smoothstep(20.,32.,time))*dist);
 col=mix(col,haze(D),fog);
 gl_FragColor=vec4(col,1.);
 }`}))
 mesh.frustumCulled=false;scene.add(mesh)
 let count=film?3900:1900
 let data=new T.BufferGeometry()
 let pts=[]
 for(let i=0;i<count;i++)pts.push(rand(),rand(),rand())
 data.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 let spray=new T.Points(data,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
 vertexShader:`uniform float time;varying float alpha;
 void main(){
 float life=fract(time*(.38+position.z*.6)+position.x);
 float q=pow(position.y,2.)*283.+3.;
 float signX=position.z>.5?1.:-1.;
 float z=q-158.+life*14.;
 float x=signX*(1.+18.8*smoothstep(-12.,143.,q)+life*(2.+8.*position.x));
 float y=.2+4.*life*(1.-life)*(2.+position.x*4.)*(1.-.78*smoothstep(4.,100.,q));
 vec4 mv=modelViewMatrix*vec4(x,y,z,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp((1.+position.x*4.)*1500./-mv.z,1.,100.);
 alpha=.195*(1.-life)*smoothstep(0.,.21,life)*exp(.00081*mv.z);
 }`,fragmentShader:`varying float alpha;void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(.96,1.,1.,alpha*pow(max(0.,1.-4.*dot(p,p)),2.));}`}))
 spray.frustumCulled=false;scene.add(spray)
 return (t,ship,hero)=>{u.time.value=t;u.boat.value.copy(ship.position);u.heading.value=ship.rotation.y;u.jet.value.copy(hero.position);spray.position.copy(ship.position);spray.rotation.y=ship.rotation.y}
}
