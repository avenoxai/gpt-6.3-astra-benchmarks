uniform vec2 resolution,shift;
uniform mat3 basis;
uniform float ss,vf,clockSec,dist;
uniform sampler2D orbitTex,flowTex,skyTex,isleTex;
const float PI=3.14159265359, TAU=2.*PI, BC=5.1961524227;
const float RK=9.3;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float diskRadius(float x,float phi,float total) {
  float a=total<0.?phi:min(phi,total-phi);
  float u=textureLod(orbitTex,vec2(x,(sat(a*.1)*1023.+.5)/1024.),0.).r;
  return a<0.?500.:1./max(.002,u);
}
float phaseAt(float r){return .524*pow(RK/r,1.5);}
float angleDist(float a){return mod(a+PI,TAU)-PI;}
// Local circulation in a differentially rotating sheet.
void vortex(inout vec2 q,float r0,float a0,float size,float spin,float t){
  vec2 d=vec2(angleDist(q.x-a0-phaseAt(r0)*t)*r0,q.y-r0);
  vec2 stretch=vec2(.54,1.);
  float fall=exp(-dot(d*stretch,d*stretch)/(size*size));
  vec2 dis=(rot(fall*spin)*(d*stretch)/stretch-d);
  q+=vec2(dis.x/r0,dis.y);
}
vec3 plasma(float a,float r,float lod,float t){
  vec2 p=vec2(a,r);
  vortex(p,RK,-2.415,1.08,2.8+.5*sin(1.3*t),t);
  vortex(p,7.2,1.02,.73,3.5+sin(t*1.2),t);
  vortex(p,12.0,-1.7,1.43,-3.+.7*cos(t),t);
  vortex(p,8.4,-.05,.86,3.9+.7*cos(t*1.2),t);
  vortex(p,10.55,2.3,.87,-3.2+.65*sin(.8*t),t);
  vortex(p,15.0,.08,1.47,3.7+.7*cos(t),t);
  vortex(p,6.45,-1.95,.45,3.4+.6*sin(1.6*t),t);
  float l=log(p.y/RK), w=phaseAt(max(p.y,4.));
  float f=fract(t/5.);
  // Two crossfading advection windows keep the shear finite at all times.
  vec2 uv=vec2((p.x-t*.43-.46*l)/TAU,.59*l+.47);
  vec2 dv=vec2((w-.43)/TAU,-.00068);
  vec3 n1=textureLod(flowTex,uv-dv*(5.*(f-.5))+vec2(.37,.06),lod).rgb;
  vec3 n2=textureLod(flowTex,uv-dv*(5.*(fract(f+.5)-.5)),lod).rgb;
  vec3 n=mix(n1,n2,.5+.5*cos(TAU*f));
  vec2 uv2=vec2((p.x-t*.41-.9*l)/TAU,1.11*l+.12);
  vec3 m=textureLod(flowTex,uv2+vec2(n.b*.014,n.r*.013),lod+.7).rgb;
  float str=sin(103.*l+5.*n.b+1.4*m.g+sin(3.*p.x-t*1.21)*1.9);
  float strands=pow(.5+.5*str,6.);
  float vol=3.85*(n.r-.5)+1.4*(m.r-.5)+1.7*(n.b-.5)+.72*(n.g-.5)+.72*strands;
  return vec3(vol,n.g,m.g);
}
vec4 matter(float a,float r,float lambda,float lod,float order,float layer){
  if(r<4.8 || r>29.) return vec4(0.);
  float t=clockSec;
  float dr=r-RK;
  float da=angleDist(a-(-2.415+.524*t));
  vec3 n=plasma(a+.008*layer,r+.028*layer,lod,t);
  float dens=exp(n.r*1.135);
  float ramp=smoothstep(5.08,6.5,r+n.g*.46)*(1.-smoothstep(14.,28.,r));
  float heat=pow(7.4/r,2.82);
  float shape=ramp*(.75+.25*smoothstep(5.,7.5,r))*(.46+1.3*exp(-sq((r-7.5)*.36))+.38*exp(-sq((r-12.2)*.49)));
  float grav=sqrt(1.-3./max(6.,r))/sqrt(1.-2./dist);
  float g=grav/(1.-lambda/pow(max(6.,r),1.5));
  float temp=pow(7.65/r,.69)*pow(g, .79)*pow(dens,.09);
  vec3 gas=mix(vec3(.72,.074,.022),vec3(1.,.294,.062),smoothstep(.24,.88,temp));
  gas=mix(gas,vec3(1.,.776,.534),smoothstep(.78,1.63,temp));
  gas=mix(gas,vec3(.8,.91,1.),smoothstep(1.48,2.,temp));
  float beaming=pow(g,2.73);
  float energy=shape*heat*beaming*(.027+.264*dens);
  // The same compact luminous eddy is evaluated at every geodesic crossing.
  vec2 k=vec2(da*RK,dr+.11*sin(da*9.));
  vec2 p=rot(-.19)*k;
  float core=exp(-dot(p*p,vec2(4.3,18.)));
  float veil=exp(-dot(p*p,vec2(.44,2.06)));
  float wake=exp(-sq((dr+.15*sin(da*15.)-.55*da)/.29)-sq((da+.14)*4.9));
  float fire=(.27+.8*n.g+.42*n.b)*(.92+.08*sin(t*3.));
  float knot=(core*5.6+pow(fire,2.)*(veil*.53+wake*.49))*(.7+.46*beaming);
  vec3 color=gas*energy+vec3(.215,1.28,2.5)*knot;
  float alpha=sat(ramp*(.48+.55*sat(.42*dens)+.09*heat)+veil*.45);
  color*=1.-order*.22;
  return vec4(color,alpha);
}
vec3 sky(vec3 v){
  float u=atan(v.x,-v.z),lat=asin(clamp(v.y,-1.,1.));
  vec2 st=vec2(.5+u/TAU,.5+lat/PI);
  vec2 du=dFdx(st),dv=dFdy(st);du.x-=round(du.x);dv.x-=round(dv.x);
  vec3 s=textureGrad(skyTex,st,du*.75,dv*.75).rgb;
  vec3 island=normalize(vec3(.085,-.057,-1.));
  vec3 ix=normalize(cross(island,vec3(0.,1.,0.)));
  vec3 iy=cross(ix,island);
  vec2 uv=rot(.5)*vec2(dot(v,ix),dot(v,iy))/.222+.5;
  vec3 gal=texture2D(isleTex,uv).rgb*smoothstep(.88,.99,dot(v,island));
  return s*s*.85+gal*gal*vec3(1.27,1.75,2.16);
}
void main(){
  vec2 xy=(2.*gl_FragCoord.xy-resolution)/resolution.y;
  vec2 slope=xy*vf+shift;
  vec3 R=normalize(cameraPosition);
  float sd=length(slope)/sqrt(1.+dot(slope,slope));
  float b=max(.00002,dist*sd/sqrt(1.-2./dist));
  vec3 T=normalize(basis*vec3(slope,0.));
  float x=b<BC?.25*(1.-pow(1.-b/BC,1./3.)):.25+.75*pow((b-BC)/90.,1./3.);
  x=(x*1535.+.5)/1536.;
  float total=textureLod(orbitTex,vec2(x,.00048),0.).g;
  // Angular offset from infinity to the finite observer. Four-point quadrature.
  float j=b/dist;
  vec4 h=j*vec4(.06943184,.33000948,.66999052,.93056816);
  float start=j*dot(vec4(.17392742,.32607258,.32607258,.17392742),inversesqrt(1.-h*h*(1.-2.*h/b)));
  float esc=total-start;
  vec3 remote=R*cos(esc)+T*sin(esc);
  vec3 space=sky(remote);
  if(b<BC) space=vec3(0.);
  float alpha=atan(R.y,-T.y);
  vec3 hit=cos(alpha)*R+sin(alpha)*T;
  float a=atan(hit.x,hit.z);
  float lambda=-b*cross(R,T).y;
  float footprint=length(vec2(dFdx(b),dFdy(b)));
  float ring=abs(b-BC)/ss/max(footprint,.00001);
  float thetaPixel=length(vec2(length(dFdx(hit)),length(dFdy(hit))));
  float angleShift=.009/max(.052,length(vec2(R.y,T.y)));
  vec4 sum=vec4(0.);
  for(int m=0;m<3;m++){
    float ang=alpha+float(m)*PI;
    float rad=diskRadius(x,ang+start,total);
    float spread=max(length(vec2(dFdx(rad),dFdy(rad)))/rad,thetaPixel);
    float lod=clamp(log2(max(.32,spread*337.)),0.,6.);
    if(m==0){
      vec4 fore=vec4(0.);
      for(int k=-1;k<=1;k++){
        float rr=diskRadius(x,ang+float(k)*angleShift+start,total);
        float wt=(k==0)?.78:.11;
        vec4 c=matter(a,rr,lambda,lod+abs(float(k))*.83,0.,float(k));
        fore+=wt*c;
      }
      sum=fore;
    }else{
      vec4 c=matter(a+float(m)*PI,rad,lambda,lod,float(m),0.);
      // A third intersection usually covers a subpixel. Compress its
      // unresolved radiance to keep it subordinate to the critical line.
      if(m==2){
       c.rgb=.60*c.rgb/(1.+3.2*c.rgb);
       c.a*=.21;
      }
      sum.rgb+=(1.-sum.a)*c.rgb;
      sum.a+=(1.-sum.a)*c.a;
    }
  }
  float line=exp(-sq(ring/.71))*.67+exp(-ring*.58)*.071+exp(-abs(b-BC)*3.6)*.021;
  vec3 photon=vec3(1.,.55,.266)*line*(1.23+.13*lambda);
  vec3 radiance=sum.rgb+(1.-sum.a)*(space*(1.-sum.a)+photon);
  gl_FragColor=vec4(min(radiance,vec3(16.)),b>BC?sq(1.-sum.a):0.);
}
