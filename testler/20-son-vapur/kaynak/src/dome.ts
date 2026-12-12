import {afterlight} from './air/afterlight'
import {smooth} from './route'
import {turbulence} from './turbulence'
import {cloudLight} from './skyline-light'
import {clouds} from './cloud'
import * as T from 'three'
import type {lighting} from './light'
import {time,type State} from './sim'
export const worldVertex=`
varying vec3 p;
void main(){vec4 q=modelMatrix*vec4(position,1.); p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`
export const noise=`
float hash(vec2 v){vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n(vec2 p){vec2 i=floor(p);vec2 a=fract(p);a=a*a*(3.-2.*a);return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);}
float f(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=n(p)*a;p=mat2(1.64,1.1,-1.1,1.64)*p+12.5;a*=.5;}return r;}`
export const pars=`
 uniform sampler2D highField;uniform vec2 passage;uniform float skyDepth;uniform float u,density,night,fogAmount;uniform vec3 fogC,zenith,horizon,band,sunDir,disc,seaLow,seaHigh,h;`
export const output=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
export const skyColour=pars+noise+cloudLight+afterlight+`
 vec3 skyRadiance(vec3 dir){
 float k=max(dir.y,0.);
 float d=distance(dir,sunDir);
 vec3 col=mix(fogC,band,smoothstep(.0,.29,k));
 col=mix(col,zenith,smoothstep(.11,.83,k));
 float warm=exp(-3.1*d);
 float day=1.-.9*night;
 vec2 q=dir.xz/(.07+k)*1.8+vec2(.005,.009)*u+cameraPosition.xz*.00047;
 float warp=f(q*.42);
 float cloud=f(q*vec2(.67,1.24)+2.2*warp);
 float cirrus=smoothstep(.40,.71,cloud)*smoothstep(.01,.15,k);
 float edge=smoothstep(.4,.58,cloud)-smoothstep(.58,.67,cloud);
 vec3 shadow=mix(zenith,band,.65);
 col+=disc*day*(.57*warm+.84*exp(-10.*d));
 col=mix(col,shadow+disc*(warm+.09)*day*(edge*.66+.11),cirrus*.74);
 col=mix(col,crown(dir,col,d,day,k),skyDepth);
 col+=disc*(6.*(1.-smoothstep(.043,.0445,d))+.98*exp(-31.*d))*day*(1.-cirrus*.74);
 vec2 stars=vec2(atan(dir.z,dir.x),asin(dir.y))*260.;
 float rare=hash(floor(stars));
 float star=1.-smoothstep(.0,.16,length(fract(stars)-.5));
 col+=star*step(.993,rare)*smoothstep(.12,.64,k)*(.2+night)*(.75+.23*sin(u+rare*3000.));
 col=mix(col,seaLow,1.-smoothstep(-.43,-.02,dir.y));
 float waterline=1.-smoothstep(-.021,.076,dir.y);
 float haze=1.-smoothstep(-.008,.052,dir.y+.012*(warp-.5));
 float gold=.32*day*exp(-d*7.);
 col=mix(col,mix(fogC,fogC+disc*gold,.9),.89*haze);
 col=mix(col,fogC,smoothstep(.0,.99,fogAmount)*(.18*waterline+.11));
 vec3 upper=evening(col,dir,d,warp);
 float seam=1.-smoothstep(.033,.081,abs(dir.y+.024));
 return mix(upper,fogC,max(seam,fogAmount*.92));
 }`
export function atmosphere(scene:T.Scene,rig:ReturnType<typeof lighting>){
 const tune=new URLSearchParams(location.search).get("evening")
 const phase=new T.Vector2(0,tune==="blue"?1:0)
 const uniforms={...rig.uniforms,passage:{value:phase},highField:{value:turbulence()},skyDepth:{value:location.search.includes('clearsky')?0:1},u:{value:0},h:{value:new T.Vector3()}}
 const sky=new T.Mesh(new T.SphereGeometry(1240,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:worldVertex,uniforms,fragmentShader:skyColour+`
 varying vec3 p;
 void main(){
   gl_FragColor=vec4(skyRadiance(normalize(p-cameraPosition)),1.);
 `+output}))
 sky.renderOrder=-999;sky.material.depthTest=false;sky.frustumCulled=false
 scene.add(sky)
 const sea=clouds(scene,rig)
 return Object.assign((g:State,c:T.Camera,height:number)=>{
   phase.x=tune==="a"?0:smooth(1695,2025,g.s)
   sky.position.copy(c.position);sea(g,height)
   uniforms.u.value=time(g);uniforms.h.value.set(g.hx,time(g)-g.horn,-g.hs)
 },{uniforms})
}
