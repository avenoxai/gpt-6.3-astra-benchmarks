#include <metal_stdlib>
using namespace metal;
constant float pi=3.14159265, twopi=6.28318531;
constant float2 wh=float2(1080,1920);
constant float2 corner[6]={{-1,-1},{1,-1},{1,1},{-1,-1},{1,1},{-1,1}};
struct V {float4 pos[[position]];float2 uv;float3 col;float2 data;};
uint hash(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
float rnd(uint x){return float(hash(x))*(1./4294967296.);}
float2 rot(float2 p,float a){float c=cos(a),s=sin(a);return float2(p.x*c-p.y*s,p.y*c+p.x*s);}
float noise(float2 p){int2 i=int2(floor(p)); float2 f=fract(p); f=f*f*(3.-2.*f);uint ix=uint(i.x)+uint(i.y)*7867u;return mix(mix(rnd(ix),rnd(ix+1),f.x),mix(rnd(ix+7867),rnd(ix+7868),f.x),f.y);}
float fbm(float2 p){float g=0,a=0.5;for(int i=0;i<6;i++){g+=a*noise(p);p=rot(p,0.54)*2.09+13.51;a*=0.52;}return g;}
constant float3 AU=float3(1.0,.30,.036), ICE=float3(.19,.355,.92);
float cam(float t){return 2.1+4.9*smoothstep(-.07,.39,t)+16.2*smoothstep(.48,1.075,t);}
float bank(float t){return -.53+1.06*t+.18*sin(9.*t+.6);}
float3 view(float3 p,float t){
 p.xz=rot(p.xz,-1.52*t+.39-1.3*smoothstep(.63,1.68,t));
 p.yz=rot(p.yz,.49-.7*t+.24*sin(6.*t));
 p.xy=rot(p.xy,bank(t));
 p.z+=cam(t);return p;
}
float4 proj(float3 p){return float4(p.xy*float2(2.12,1.1925),p.z-.22,p.z);}
vertex V full(uint id[[vertex_id]]){V v={};v.uv=corner[id];v.pos=float4(v.uv,1,1);return v;}
fragment float4 foundation(V v[[stage_in]],constant float &t[[buffer(0)]]) {
 float2 p=v.uv*wh*.5;
 float r=length(p);
 float2 pos=rot(p/(cam(t)*44.+175.),bank(t)-.74*log(1+r*.012));
 float a=fbm(pos*1.8+t*.6);
 float g=pow(saturate(fbm(pos*2.85-.62*a-.3*t)*1.3),4.);
 float blast=exp(-pow((t-.125)*13.,2.))+.64*exp(-pow((t-.765)*15.,2.));
 float3 c=float3(.0006,.0015,.005)+ICE*(.004+g*.123)*(.3+a);
 float core=clamp(790./cam(t),45.,138.);
 float radial=exp(-r/core);
 c+=AU*(.24+3.*g)*radial*1.15;
 c+=float3(1.,.73,.29)*(1.+blast)*exp(-r*4.5/core)*9.;
 float2 ray=rot(p,.12*sin(t*9.+1.3));
 c+=AU*exp(-abs(ray.y)*.064-abs(ray.x)*.002)*(.5+1.2*blast);
 c+=float3(1,.71,.36)*exp(-abs(ray.y)*.7-abs(ray.x)*.003)*6.;
 c+=ICE*exp(-abs(ray.y-4.)*.06-abs(ray.x)*.0016)*.14;
 float radius=(t+.025)*812.;
 float ring=abs(r-radius);
 float angular=atan2(p.y,p.x);
 float2 arcCoord=float2(cos(angular),sin(angular));
 float shockN=fbm(rot(arcCoord,.29*t)*14.+.0018*p+float2(r*.027,r*.0084));
 float edgeR=abs(r-radius+8.3+18.7*shockN);
 c+=AU*(.09+pow(shockN,4.f)*5.)*exp(-edgeR*.094)+float3(1.,.548,.16)*pow(shockN,5.f)*7.*exp(-edgeR*.43);
 c+=float3(1.,.68,.26)*exp(-ring*.75)*2.5*pow(shockN,1.2);
 c+=AU*.3*pow(1.-shockN,3.f)*exp(-abs(r-radius-36.)*.14);
 c+=AU*(.2+g)*exp(-ring*.042);
 c+=AU*(1.+g)*exp(-ring*.36);
 float flareR=length(p-float2(ring*.21,-45.));
 c+=float3(1,.55,.21)*exp(-abs(ray.y+2.)*.036-abs(ray.x)*.0016)*(.12+.76*smoothstep(.69,.97,t))+.6*AU*exp(-r*.006);
 return float4(c,1.);
}
struct P{float4 pos[[position]];float3 loc;float2 uv;float fac;float id;float t;};
vertex P sheet(uint vid[[vertex_id]],uint i[[instance_id]],constant float &t[[buffer(0)]]){
 uint tri=vid/6;float2 uv=(float2(tri%16,tri/16)+.5+.5*corner[vid%6])/float2(16,24);
 float2 q=(uv-.5)*float2(1.,1.35);float h=rnd(i+14);float k=rnd(i+71);
 float u=max(0.f,t-.012);
 float burst=.5+.5*t+2.22*(1.-exp(-u*6.9));
 float speed=.5+rnd(i+16)*.98;
 float a=twopi*h+speed*(1.98*t+.2)+.3*sin(t*4.+i);
 float r=(.84+pow(rnd(i+150),1.58)*4.99)*burst;
 float y=(rnd(i+3602)-.5)*(1.3+1.35*t)*r+.8*cos(a*2.+r*.42);
 float3 center=float3(cos(a)*r,y,sin(a)*r);
 float phase=6.28*k+t*(4.+6.*rnd(i+21));
 float size=(.33+1.03*pow(rnd(i+422),3.12))*(.09+.91*smoothstep(.018,.28,t))*min(1.,r*.39);
 float3 p=float3(q,.087*sin(q.y*4.55+phase)+.07*cos(q.x*4.12-phase*.46)+q.y*q.x*.195*sin(phase));
 float fly=(2.*rnd(i+20)-1.)*1.78;
 p.yz=rot(p.yz,phase*.63);p.xz=rot(p.xz,a+.65*cos(phase));p.xy=rot(p.xy,fly+t*2.);
 float3 spot=view(p*size+center,t);
 if(i>3){float nearFade=smoothstep(1.35,2.35,view(center,t).z)+smoothstep(.26,.48,t);spot=mix(view(center,t),spot,min(1.f,nearFade));}
 if(i<4){
  float s=t-.14;
  float3 hero=float3(q,.084*sin(4.74*q.y+1.58+t*5.)+.11*cos(q.x*4.3+.8+t)+.19*q.x*q.y);
  hero.yz=rot(hero.yz,-.38+1.14*s);hero.xz=rot(hero.xz,-.14+s*2.6);hero.xy=rot(hero.xy,.29-1.56*s);
  if(i==0)spot=hero*1.38+float3(-.19-8.64*s,-.42+6.14*s,1.052+3.5*s);
  if(i==1)spot=hero*1.16+float3(1.03+2.94*s,.92-3.85*s+.47*(1.-smoothstep(-.10,.0,t-.14)),1.64+2.3*s);
  if(i==2)spot=hero*1.37+float3(1.20+4.42*(t-.91),-.98-3.94*(t-.91),2.02+4.75*(t-.91));
  if(i==3)spot=hero*1.17+float3(-.82-4.46*(t-.87),1.22+4.42*(t-.87),2.7+4.78*(t-.87));
 }
 P o;o.pos=proj(spot);o.loc=spot;o.uv=float2(uv.x,1.-uv.y);o.fac=k;o.id=float(i);o.t=t;return o;
}
fragment float4 paper(P p[[stage_in]],texture2d<float> remark[[texture(1)]],texture2d<float> hist[[texture(2)]]){
 constexpr sampler sm(coord::normalized,address::clamp_to_edge,filter::linear,mip_filter::linear,max_anisotropy(4));
 float3 N=normalize(cross(dfdx(p.loc),dfdy(p.loc)));
 float3 V=-normalize(p.loc);
 if(dot(V,N)<0.) N=-N;
 float2 uv=p.uv;
 float3 local=p.loc-float3(0,0,cam(p.t));
 float3 L=-normalize(local);
 float d=length(local);
 float light=abs(dot(L,N));
 float dr=dot(L,N);
 float fres=pow(1.-max(.0,dot(N,V)),4.);
 float2 border=min(1.-uv,uv);
 float edge=min(border.x,border.y*1.3);
 float ink=remark.sample(sm,uv*float2(.805,.954)+float2(.092,.009)).r;
 if((int(p.id)%3)==1)ink=hist.sample(sm,uv).g;
 ink=smoothstep(.09,.975,ink);
 float3 color=float3(.014,.043,.101)*(.47+.82*p.fac);
 float key=max(dot(N,normalize(float3(-.32,.78,-.68))),.0);
 color+=float3(.42,.735,1.32)*pow(key,1.55)*(.22+p.fac*.67);
 float power=(.27+.91*light)*29./(19.+d*d);
 color+=mix(AU,float3(1,.81,.535),smoothstep(.04,.61,dr))*power;
 color+=ICE*fres*.67;
 if(int(p.id)==0)color=mix(color,float3(.87,.724,.499)*(.73+fres*.38+key*.82),.77);
 color*=.011+.87*pow(ink,1.13);
 color+=float3(1.,.45,.035)*pow(saturate(1.-edge/.012),2.)*(1.92+3.3*power);
 color+=AU*exp(-edge*22.)*.22*power;
 color+=float3(.3,.41,.65)*.024*pow(saturate(d*.042),2.);
 color*=.92+.08*noise(uv*float2(690.,900.));
 color*=1.-.68*smoothstep(cam(p.t),cam(p.t)+13.,p.loc.z);
 return float4(color,1.);
}
float3 ribbon(uint l,float u,float t){
 float a=twopi*(u+(.05+.21*rnd(l+30))*t+.01*sin(u*19.+l));
 float orbit=(1.28+1.04*rnd(l+59)+.53*sin(u*twopi*4.+l*.3))*(.5+1.55*(1.-exp(-t*6.5))+1.03*t);
 float3 p=float3(orbit*cos(a),.28*sin(a*5.+l*.52)+.74*sin(a*2.+.2*l)+.078*cos(a*7.+l),orbit*sin(a));
 p.xy=rot(p.xy,.36*sin(l*.85)+.38*cos(t*4.+.87));
 return view(p,t);
}
vertex V item(uint vid[[vertex_id]],uint iid[[instance_id]],constant float2& v[[buffer(0)]]){
 float t=v.x;int kind=int(v.y);uint i=iid+uint(kind)*4521u;V o={};float2 k=corner[vid%6];o.uv=k;o.data.x=float(kind);
 if(kind==0){
  uint s=iid%300,l=iid/300;
  float3 x=ribbon(l,float(s)/300.,t),y=ribbon(l,float(s+1)/300.,t);
  float2 p=x.xy/max(.2,x.z)*1144.,q=y.xy/max(.2,y.z)*1144.;
  float2 dir=normalize(q-p+.0001);
  float zz=mix(x.z,y.z,.5+.5*k.x);
  float width=.61+2.4*pow(rnd(l+507),5.);
  float2 at=mix(p,q,.5+.5*k.x)+float2(-dir.y,dir.x)*k.y*width;
  o.pos=float4(at*2./wh*zz,zz-.22,zz);
  if(min(x.z,y.z)<.5)o.pos=float4(-4,-4,2,1);
  float amp=.58+.4*cos(t*8.+6.283*s/300.*6.+l);
  o.col=(rnd(l+1)<.19?ICE:AU)*amp*(.35+4.6*pow(rnd(l+49),4.))*(.5+.4*exp(-t*7.));
 }else{
  float a=rnd(i+5)*twopi;float r=(.84+7.32*rnd(i+91))*(kind==1?(.5+2.3*(1.-exp(-t*4.1))):(.84+2.32*t));
  float3 pos=float3(cos(a)*r,(rnd(i+61)-.5)*r*1.77,sin(a)*r);
  pos.xz=rot(pos.xz,t*.74);
  float3 p=view(pos,t);float2 center=p.xy/max(.18,p.z)*1144;
  float2 dir=normalize(center+.0001);
  float spark=pow(rnd(i+54),8.4);
  float2 at;float power=.07+4.72*pow(rnd(i+99),3.);
  if(kind==1){
   float rad=(.49+spark*2.2)*clamp(7./p.z,.64,6.);
   float2 widths=float2(1.25+2.6*spark+length(center)*.003,1)*rad;
   at=center+(dir*widths.x*k.x+float2(-dir.y,dir.x)*widths.y*k.y)*1.67;
   o.col=(rnd(i+111)<.09?ICE:mix(AU,float3(1,.78,.41),spark))*(.13+2.1*power)*(.05+.95*smoothstep(.11,.45,t));
  }else{
   uint id=uint(rnd(i+46)*64.);float size=clamp(108./p.z,5.,72.);
   at=center+rot(k*size*float2(id<16?4.92:1.67,1)*.5,bank(t)+.63*(rnd(i+91)-.5));
   o.uv=(float2(id%8,id/8)+float2(k.x*(id<16?.5:.174)+.5,.5-.5*k.y))*.125;
   o.col=float3(1.,.61,.205)*power*(1.-smoothstep(.022,.27,t));
  }
  o.pos=float4(at*2./wh*p.z,p.z-.22,p.z);
 }
 return o;
}
fragment float4 emit(V v[[stage_in]],texture2d<float> atlas[[texture(0)]]){
 float z;
 if(v.data.x<.5){z=exp(-6.*v.uv.y*v.uv.y);}
 else if(v.data.x<1.5){float r2=dot(v.uv,v.uv);z=exp(-12.*r2)+.026*exp(-3.2*r2);}
 else{constexpr sampler sm(coord::normalized,address::clamp_to_edge,filter::linear,mip_filter::linear);z=atlas.sample(sm,v.uv).r;}
 return float4(v.col*z,0);
}
kernel void add(texture2d<float,access::read> raw[[texture(0)]],texture2d<float,access::read_write> acc[[texture(1)]],constant float2 &data[[buffer(0)]],uint2 gid[[thread_position_in_grid]]){
 float4 p=raw.read(gid)/data.y;if(data.x>0)p+=acc.read(gid);acc.write(p,gid);
}
kernel void finish(texture2d<float,access::read> raw[[texture(0)]],texture2d<float,access::read> g1[[texture(1)]],texture2d<float,access::read> g2[[texture(2)]],texture2d<float,access::write> out[[texture(3)]],uint2 gid[[thread_position_in_grid]]){
 if(gid.x>=1080||gid.y>=1920)return;
 float2 uv=(float2(gid)+.5)/wh-.5;
 float3 c=raw.read(gid).xyz+g1.read(gid).xyz*.16+g2.read(gid).xyz*.11;
 c*=.51*max(.2,1.1-1.63*dot(uv,uv));
 c=max(c-.00045,0.);
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 c=pow(clamp(c,0.,1.),float3(.454545));
 c+=(rnd(gid.x+48403*gid.y)-.5)*.016;
 out.write(float4(c,1),gid);
}
