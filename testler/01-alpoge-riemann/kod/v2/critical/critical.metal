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
float ease(float t){return t*t*(3-2*t);}
float eyeZ(float t){return 22.3*(t*.56+.44*ease(t));}
float roll(float t){return -.54*cos(4.34*t)+0.16*sin(8.7*t)-.195*t;}
float2 lens(float t){return float2(0.78*cos(t*7.25+.7),.5*sin(t*8.35))*(1.0-.6*t);}
float3 screen(float3 p,float t){
 float z=eyeZ(t);float d=p.z-z;
 float2 xy=p.xy-lens(t)*((30.-p.z)/(30.-z));
 float2 v=rot(xy,roll(t))*1240./max(.3f,d);
 return float3(v,d);
}
float3 point(uint lane,float z,float w,float add,float t){
 float a0=float(lane)*2.39996+0.34*sin(3.5*lane);
 float d=30.-z;
 float turns=.268*z+1.65*log(max(.02f,.072*d+.05))+.41*sin(z*.53+lane*3.3)+.1*sin(.97*z+lane*.125)+.36*t;
 float a=a0+turns +.25*sin(z*.55+4.5*lane)+ .26*w*sin(z*.88+lane*5)+add;
 float rad=(2.29+1.25*rnd(lane+421)+.43*sin(.61*z+2.45*lane)+.18*cos(z*.97+5.98*lane))*(1+.075*w*cos(z*1.15+lane*1.48));
 rad*=smoothstep(-.15f,6.2f,d)*(.84+.16*smoothstep(4.f,16.f,d));
 float2 pos=rad*float2(cos(a),sin(a));pos.y*=1.12;
 pos+=float2(sin(z*.41+2.3)*.36,cos(z*.55)*.29)*smoothstep(.25f,5.f,d);
 pos.y+=(rnd(lane+461)*2.-1.)*(1.-smoothstep(0.f,5.f,d))*3.4;
 return float3(pos,z);
}
float3 tone(uint l){return rnd(l+158)<.23?float3(.11,.49,1.22):mix(float3(1,.185,.035),float3(1,.668,.236),rnd(l+311));}
vertex V full(uint vid[[vertex_id]]){
 V v;float2 k=corner[vid];v.pos=float4(k,0,1);v.uv=k;v.col=1;v.data=0;return v;
}
fragment float4 foundation(V v[[stage_in]],constant float &t[[buffer(0)]]) {
 float2 p=v.uv*wh*.5;
 float r=length(p);
 float ang=atan2(p.y,p.x);
 float2 pp=rot(p/340,roll(t)-log(1.+r*.02)*2.1+.29*t);
 float a=fbm(pp*1.9-float2(t*.65,.15));
 float curl=fbm(pp*2.5+1.45*a-.6*t);
 float b=pow(clamp(curl*1.5,.0,1.25),4.f);
 float3 col=float3(.00025,.00042,.0011);
 col+=mix(float3(.008,.019,.053),float3(.05,.010,.001),smoothstep(.39,.77,a))*b*(.3+exp(-abs(r-344.)/285.));
 float2 q=rot(p,-roll(t)*.10);
 float x=abs(q.x);float y=q.y;
 float core=exp(-abs(y)*.0018);
 float flare=exp(-r*.0085);
 float br=1.+.15*sin(19.*t)+.53*smoothstep(.7,1.,t);
 col+=br*(float3(1.,.28,.03)*core*(.42*exp(-x*.046)+.071*exp(-x*.008)+.029*exp(-x*.002))
     +float3(1.,.72,.29)*core*(8.*exp(-x*.54)+105.*exp(-x*1.8))
     +float3(1.,.35,.08)*flare*(.75+1.1*b));
 col+=float3(1,.60,.26)*exp(-abs(y)*.34-abs(x)*.008);
 col+=float3(.23,.49,1.)*(.0016*exp(-x*.008))*b;
 return float4(col,1.);
}
vertex V item(uint vid[[vertex_id]],uint iid[[instance_id]],constant float2 &input[[buffer(0)]]){
 float2 k=corner[vid];
 float t=input.x;int kind=int(input.y);uint seed=iid+57913u*kind;float2 at=0;
 float3 color=1;float2 data=0;float2 uv=k;
 if(kind==0){
  uint seg=iid%420;uint f=iid/420;uint l=f/23;
  float offset=(rnd(f+786)*2.-1.);
  float z=(float(seg)+.05)/420.*29.983;
  float3 pa=screen(point(l,z,offset,0,t),t);
  float3 pb=screen(point(l,z+.07143,offset,0,t),t);
  if(min(pa.z,pb.z)<1.45 ||max(abs(pa.x),abs(pa.y))>1700.){V v={};v.pos=float4(-4,-4,0,1);return v;}
  float2 diff=pb.xy-pa.xy;float2 dir=normalize(diff+float2(1.e-6));
  float rad=(.56+1.07*pow(rnd(f+46),5.f))*(.88+1.2/pa.z);
  float flow=.5+.5*cos(1.72*z-7.45*t+3.8*float(l)+.08*offset);
  float bright=.12+pow(flow,4.f)*1.8;
  bright*=.3+1.08*rnd(f+79);
  bright*=mix(.08,1.,smoothstep(1.6f,4.1f,pa.z));
  float2 mid=(pa.xy+pb.xy)*.5;
  at=mid+dir*(.5*length(diff)+.4)*k.x+float2(-dir.y,dir.x)*k.y*rad*1.8;
  color=tone(l)*bright*.38;
  data.x=0;
 }else{
  uint lane=uint(rnd(seed+28)*53.);
  float z=.4+29.57*fract(rnd(seed+101)+t*(.024+.104*rnd(seed+488)));
  float delta=(rnd(seed+29)-.5)*2.;float divergence=kind==2?.66:(rnd(seed+45)<.75?.08:1.4);
  float3 p=point(lane,z,delta*1.24,delta*divergence,t);
  if(kind==1){
    float3 randomDir=float3(rnd(seed+81)-.5,rnd(seed+244)-.5,rnd(seed+271)-.5);
    p+=randomDir*(.07+pow(rnd(seed+948),5.f)*3.85);
  }
  if(kind==3){
    p=float3((rnd(seed+408)-.5)*.011, (rnd(seed+981)-.5)*31.,30.);
  }
  float3 a=screen(p,t);
  if(kind==3){a.xy=rot(a.xy,-.9*roll(t));}
  if(a.z<1.45||abs(a.x)>900||abs(a.y)>1250){V v={}; v.pos=float4(-4,-4,0,1);return v;}
  float dist=a.z;float focus=4.7+1.83*sin(6.5*t+.72);float dof=min(8.f,28.*abs(1./dist-1./focus));
  if(kind==2){
    float size=clamp(1240./dist*(.046+.19*pow(rnd(seed+22),2.6)),5.f,107.f);
    float turn=.35*atan2(a.y,abs(a.x)+.1)+.62*(rnd(seed+69)-.5)+roll(t);
    uint id=uint(rnd(seed+114)*64.);
    float aspect=id<16?4.92:1.67;
    at=a.xy+rot(k*float2(aspect,1.)*size*.5,turn);
    float2 b=float2(id%8,id/8);
    uv=(b+float2(k.x*(id<16?.5:.174)+.5,.5-.5*k.y))*.125;
    float3 light=mix(tone(lane),float3(1,.73,.35),.74);
    color=light*(.17+4.5*pow(rnd(seed+680),3.))*smoothstep(5.f,10.f,size)*smoothstep(1.55f,3.4f,dist)*(.38+.62*smoothstep(2.f,6.f,dist));
    data.x=2;data.y=clamp((dof-.8)*.36,0.f,2.6f);
  }else{
    float peak=pow(rnd(seed+74),10.3);
    float size=(.85+peak*3.05)*clamp(7.4/dist,.49,2.4);
    if(kind==3){size=2.44+peak*12.3;dof=.001;}
    float broaden=sqrt(size*size+dof*dof*.44);
    float2 axis=normalize(a.xy+float2(.01));
    float stretch=1.+(kind==3?0.:min(4.f,length(a.xy)*.01087/dist));
    float2 local=k*float2(stretch,1)*broaden*2.11;
    at=a.xy+axis*local.x+float2(-axis.y,axis.x)*local.y;
    float lit=.5+.5*sin(14.*t+rnd(seed+575)*16.);
    float fire=(.13+pow(lit,3.)*3.5)*(.23+8.*peak);
    color=mix(tone(lane),float3(1.,.8,.56),.8*peak)*fire*pow(size/broaden,2.f)/sqrt(stretch);
    if(kind==3)color=float3(1,.81,.5)*(.34+34*peak)*(.28+1.4*lit);
    data.x=1;
  }
 }
 V v; v.pos=float4(at*2./wh,0.,1.);v.col=color;v.data=data;v.uv=uv;return v;
}
fragment float4 emit(V v[[stage_in]],texture2d<float> atlas[[texture(0)]]){
 float z;
 if(v.data.x<.5){z=exp(-6.*v.uv.y*v.uv.y);}
 else if(v.data.x<1.5){float r2=dot(v.uv,v.uv);z=exp(-12.*r2)+.026*exp(-3.2*r2);}
 else{constexpr sampler sm(coord::normalized,address::clamp_to_edge,filter::linear,mip_filter::linear);z=atlas.sample(sm,v.uv,level(v.data.y)).r;}
 return float4(v.col*z,0);
}
kernel void finish(texture2d<float,access::read> raw[[texture(0)]],texture2d<float,access::read> g1[[texture(1)]],texture2d<float,access::read> g2[[texture(2)]],texture2d<float,access::write> out[[texture(3)]],uint2 gid[[thread_position_in_grid]]){
 if(gid.x>=1080||gid.y>=1920)return;
 float2 uv=(float2(gid)+.5)/wh-.5;
 float3 c=raw.read(gid).xyz+g1.read(gid).xyz*.26+g2.read(gid).xyz*.15;
 c*=.58*max(.2,1.1-1.63*dot(uv,uv));
 c=max(c-.00045,0.);
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 c=pow(clamp(c,0.,1.),float3(.454545));
 c+=(rnd(gid.x+48403*gid.y)-.5)*.016;
 out.write(float4(c,1),gid);
}
