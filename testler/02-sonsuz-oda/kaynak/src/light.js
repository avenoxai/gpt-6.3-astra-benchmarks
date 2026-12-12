export const vertex=`
attribute vec3 tint, irradiance;
attribute float surface;
varying vec3 p, n, pigment, indirect;
varying vec2 st;
flat varying int kind;
void main(){
 p=position;n=normal;st=uv;indirect=irradiance;pigment=tint;kind=int(surface+.5);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
export const shadowV=`
attribute float surface;
flat varying int typeId;
void main(){typeId=int(surface+.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const shadowF=`
flat varying int typeId;
void main(){if(typeId==7)discard;gl_FragColor=vec4(1.);}`;
export const fragment=`
uniform sampler2D weave,dial,randomTex,sunDepth;
uniform mat4 sunMatrix;
uniform float nocturne,seconds;
uniform vec3 eye, sunDir;
varying vec3 p,n,pigment,indirect;
varying vec2 st;
flat varying int kind;
const vec3 amber=vec3(1.,.52,.185);
const vec3 blue=vec3(.46,.78,1.);
const float pi=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
float noise(vec2 st){return texture2D(randomTex,st).r;}
vec3 coord(vec3 point){return (sunMatrix*vec4(point,1.)).xyz*.5+.5;}
float shadow(vec3 q){
 vec3 uv=coord(q);float s=0.;
 float r=(q.x+5.)*.000156+.00036;
 for(int j=0;j<12;j++){
 float a=float(j)*2.39996;
 vec2 d=vec2(sin(a),cos(a))*r*sqrt((float(j)+.5)/12.);
 s+=smoothstep(-.00026,.00024,texture2D(sunDepth,uv.xy+d).x-uv.z+.00049);
 }
 return s/12.;
}
vec3 lamp(vec3 pos,float power,vec3 normal,vec3 view,float shine){
 vec3 L=pos-p;
 float d=dot(L,L)+.003;L=normalize(L);
 float diff=.105+.895*sat(dot(normal,L));
 float spec=pow(sat(dot(normal,normalize(view+L))),34.)*shine;
 float cone=.39+smoothstep(.32,.87,abs(L.y))*.82;
 return amber*(diff+spec)*power*cone/(.146+d*1.69);
}
float line(float v,float w){return 1.-smoothstep(w,w+fwidth(v)*.66,abs(v));}
vec3 shade(){
 vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
 vec3 v=normalize(eye-p), refl=reflect(-v,N);
 vec3 kd=pigment;
 vec2 flatUV=abs(N.y)>.68?p.xz:abs(N.x)>.68?p.zy:p.xy;
 vec2 grainUV=flatUV;
 vec3 nt=texture2D(randomTex,flatUV*.61).rgb;
 if(kind==7){
  if(!gl_FrontFacing)return vec3(.017,.041,.043);
  vec2 q=p.zy;
  float cloud=noise(q*vec2(.19,.36));
  return mix(vec3(3.,2.69,1.93),vec3(.56,1.96,3.05),smoothstep(1.49,5.1,p.y+.55*cloud))*(.95+.4*cloud);
 }
 if(kind==8){
  float flute=sin(st.x*301.593);
  return vec3(2.92,1.096,.195)*(.61+.42*sin(st.y*pi)+.125*flute)+.055;
 }
 if(kind==9)return vec3(6.1,3.32,.99);
 if(kind==1||kind==11||kind==13){
  if(kind==11){
   vec2 q=p.xz*vec2(2.42,.4);q.y+=floor(q.x)*.37;
   vec2 d=abs(fract(q)-.5);
   kd*=.76+.26*hash(floor(q));
   kd*=1.-.67*max(smoothstep(.485,.498,d.x),smoothstep(.495,.5,d.y));
   grainUV=p.zx;
  }
  if(kind==1&&abs(N.y)<.68)grainUV=flatUV.yx;
  vec2 g=grainUV*vec2(.38,3.12);g.y+=noise(grainUV*.59)*.2;
  float swirl=noise(g+.26*noise(g*vec2(.35,.76)));
  kd*=.7+swirl*.514+.168*noise(g*vec2(.621,6.));
  if(kind==13)kd*=.89+.11*sin(p.y*610.);
 }
 if(kind==4){
  vec2 q=flatUV*vec2(2.63,2.27);q.x+=floor(q.y)*.5;
  vec2 b=fract(q)-.5;
  float d=length(vec2(b.x,b.y+.46)),a=atan(b.x,b.y+.46);
  float l=line(d-.484,.015)+line(d-.423,.011)+line(sin(a*8.1),.046)*smoothstep(.42,.32,d);
  kd=mix(kd,vec3(.27,.26,.089),.42*sat(l));
 }
 if(kind==5)kd=texture2D(weave,st).rgb*(.78+.32*nt.g+.19*nt.r);
 if(kind==6){
  kd=texture2D(dial,st).rgb;
  float a=(1.-2.*nocturne)*seconds*.10472;
  vec2 hand=mat2(cos(a),sin(a),-sin(a),cos(a))*(st-.5);
  float metal=line(hand.x,.005)*step(-.1,hand.y)*step(hand.y,.398);
  kd=mix(kd,vec3(1.7,.204,.034),metal);
  kd+=vec3(1.4,.67,.29)*(1.-smoothstep(.012,.024,distance(hand,vec2(0.,.345))));
 }
 if(kind==2)kd*=.774+nt.r*.42;
 if(kind==3||kind==12)kd*=.8+.25*nt.g+.2*nt.r;
 float ao=clamp(indirect.x,.09,1.);
 vec3 hemi=mix(vec3(.303,.183,.135),vec3(.263,.426,.542),sat(N.y*.54+.46));
 vec3 sky=(blue*indirect.y*2.53+vec3(.67,.84,1.)*indirect.z*.72);
 vec3 illum=(hemi*.46+.051)*pow(ao,2.55)+sky*ao*.73;
 illum+=vec3(.23,.116,.056)*ao*smoothstep(4.,0.,p.y);
 float shine=kind==2?1.66:kind==10?.36:kind==1?.13:.014;
 vec3 glow=lamp(vec3(-2.375,2.449,-1.973),1.491,N,v,shine)+lamp(vec3(2.375,2.449,-1.973),1.491,N,v,shine)
 +lamp(vec3(3.381,2.485,1.632),1.936,N,v,shine)+lamp(vec3(-3.614,2.485,-.922),1.926,N,v,shine)
 +lamp(vec3(-2.661,4.161,.641),.661,N,v,shine)+lamp(vec3(3.01,3.767,1.974),.974,N,v,shine);
 illum+=glow*pow(ao,1.72)*.8;
 float sun=shadow(p+N*.016);
 float nl=sat(dot(N,sunDir));
 vec3 key=vec3(4.47,3.031,1.384)*sun;
 illum+=key*nl;
 if(kind==11||kind==5){
  float shadow=exp(-2.0*dot(p.xz-vec2(3.01,-.935),p.xz-vec2(3.01,-.935)))+exp(-1.8*dot(p.xz-vec2(-3.394,2.205),p.xz-vec2(-3.394,2.205)));
  shadow+=.85*exp(-dot(p.xz-vec2(0.,-2.33),vec2(.25,.68)*(p.xz-vec2(0.,-2.33))));
  illum*=1.-min(1.,shadow)*.884;
 }
 float fres=pow(1.-sat(dot(v,N)),3.);
 vec3 outCol=kd*illum;
 if(kind==3||kind==12)outCol+=kd*(fres*.67+sun*max(0.,-dot(N,sunDir))*.88);
 float spec=pow(sat(dot(N,normalize(v+sunDir))),kind==2?55.:31.);
 outCol+=spec*key*shine;
 if(kind==2||kind==10||kind==1||kind==11){
   float streak=pow(sat(abs(refl.x)),9.);
   float soft=pow(sat(abs(refl.y+.215)),12.);
   vec3 mirror=blue*.69*streak+amber*1.44*soft;
   if(kind==2){
    float band=pow(sat(cos(11.*refl.y+1.66*refl.z)),16.);
    outCol=outCol*.683+kd*(.247+mirror+band*1.2+1.62*fres)*ao;
   }else outCol+=mirror*(shine*.347+fres*.11)*ao;
 }
 if(kind==6)outCol+=kd*.648;
 float d=length(eye-p);
 // Integrate the illuminated air along the part of each ray inside this scale.
 vec3 inv=1./(abs(v)+.000001);
 vec3 extent=(vec3(5.,3.,4.)-sign(v)*(p-vec3(0.,3.,0.)))*inv;
 float dist=min(d,max(.0,min(extent.x,min(extent.y,extent.z))));
 vec3 light=coord(p);vec3 stepVec=mat3(sunMatrix)*v*(.5*dist/16.);
 float lit=0.;light+=stepVec*hash(gl_FragCoord.xy);
 for(int j=0;j<16;j++){lit+=step(light.z,texture2D(sunDepth,light.xy).r);light+=stepVec;}
 outCol=mix(outCol,vec3(.154,.271,.353),1.-exp(-.011*dist));
 outCol+=vec3(.869,.56,.243)*lit*(dist*.00124)*(.79+pow(sat(-dot(sunDir,v)),4.)*2.38);
 return outCol;
}
void main(){vec3 col=shade();
 if(nocturne>.5){
  float l=dot(col,vec3(.25,.6,.15));
  col=col*vec3(.083,.24,.42)+vec3(.004,.02,.047)+l*vec3(.009,.092,.22);
 }
 gl_FragColor=vec4(col,1.);}
`;
