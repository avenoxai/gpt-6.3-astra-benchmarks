#include <metal_stdlib>
using namespace metal;
constexpr sampler S(coord::normalized, address::clamp_to_edge, filter::linear);
constexpr sampler Z(coord::normalized, address::clamp_to_zero, filter::linear);
constexpr sampler A(coord::normalized, address::repeat, filter::linear);
constant float2 ratio=float2(1.,1.77777778);
constant float3 cream=float3(1.,.895,.713), amber=float3(1.,.69,.09), ink=float3(.043,.034,.025),ver=float3(.93,.155,.046);
float sat(float x){return clamp(x,0.f,1.f);}
float lum(float3 p){return dot(p,float3(.254,.647,.099));}
float2 R(float2 p,float a){float c=cos(a),s=sin(a);return float2(p.x*c-p.y*s,p.x*s+p.y*c);}
float hash(float2 p){
 float3 p3=fract(p.xyx*float3(.1031,.11369,.13787));p3+=dot(p3,p3.yzx+19.19);return fract((p3.x+p3.y)*p3.z);
}
float h(float x){return hash(float2(x+43.2,x*.27));}
float spot(float2 p,float s){return exp(-dot(p,p)/(s*s));}
float mask(float2 p,float2 q,float r){float2 b=abs(p)-q+r;return (length(max(b,0.f))+min(max(b.x,b.y),0.f)-r);}
float3 key(texture2d<float> tex,float2 p,float bl,float2 delta){
 float3 c=tex.sample(S,p).rgb*2;
 for(int i=0;i<8;i++){
  float u=i*2.39996;float2 dir=float2(cos(u),sin(u));
  c+=tex.sample(S,p+dir*sqrt((i+.5)*.125)*bl+delta*(float(i)/7.-.5)).rgb;
 }
 return c*.1;
}
float3 tv(texture2d<float> pic,float2 uv,float4 m,float t,float fx,float v,float grain){
 float2 wh=fx==1?float2(.907,.41):float2(.855,.442);
 if(fx==2)wh=float2(.93,.49);
 float2 p=(uv-float2(.5,.444))/wh;
 float2 q=p*(1.+.078*dot(p,p));
 float r=mask(q,float2(.5),.054);
 float2 a=(q*m.zw+m.xy)/float2(1280.,720.);
 float turn=floor(t*25.);
 a.x+=.0004*(h(turn)-.5)+.00055*(h(floor(uv.y*570.)+turn)-.5);
 float3 raw=pic.sample(S,a).rgb;
 raw.r=pic.sample(S,a+float2(.0015,0)).r;
 raw.b=pic.sample(S,a-float2(.0015,0)).b;
 float y=lum(raw);
 float3 c=mix(float3(y),raw,.52);
 c=pow(saturate((c-.072)*1.185),float3(.84));
 c+=.032*float3(.8,.88,.9);
 float scan=cos(q.y*1510.)*.055+cos(q.y*753.)*.034;
 float line=fract(q.y-.5*t);
 c*=1.+scan+.105*exp(-pow((line-.57)*55.,2.f));
 c*=1.07-.63*dot(q,q);
 c+=grain*.028;
 c+=float3(.2,.163,.131)*spot(q+float2(.4,.437),.116);
 float3 out=float3(.022,.018,.015)+float3(.092,.077,.053)*spot(p,.65);
 out+=cream*(.10*exp(-abs(r)*41.)+.095*exp(-abs(r-.012)*260.));
 out=mix(out,c,1.-smoothstep(-.003,.0005,r));
 return out;
}
kernel void film(texture2d<float> pic[[texture(0)]],texture2d<float> txt[[texture(1)]],texture2d<float> paper[[texture(2)]],texture2d<float> logo[[texture(3)]],texture2d<float> curve[[texture(4)]],texture2d<float,access::write> dest[[texture(5)]],constant float4* U[[buffer(0)]],uint2 gid[[thread_position_in_grid]]){
 float t=U[0].x,d=U[0].y,u=clamp(U[0].z,0.f,1.f),left=U[0].w,phase=U[1].y,fx=U[1].z,fr=U[1].w;
 int mode=int(U[1].x);float4 m=U[2];
 float2 wh=float2(dest.get_width(),dest.get_height()),sz=float2(pic.get_width(),pic.get_height());
 float2 uv=(float2(gid)+.5)/wh,p=(uv-.5)*ratio;
 float grain=hash(floor(uv*float2(928.,1650.))+fmod(fr*13.,711.))-.5;
 float sheet=paper.sample(A,uv*float2(.9,1.55)+float2(h(phase),h(phase+3.))).r;
 float texture=(sheet-.76)*.38;
 float vig=sat(1.06-.6*dot(p,p)-.16*pow(2.*abs(p.x),4.f));
 float kick=exp(-d*17.);
 float beat=exp(-fract(t*2.5+.00005)*7.1);
 float slide=pow(1.-u,4.f);
 float3 c=ink;
 if(mode==0){
    c=tv(pic,uv,m,t,fx,vig,grain);
 }else if(mode==1){
    float centerWidth=t>19.19?.76:((t>16.28&&t<16.54)?.694:.538);
    float z=m.z/centerWidth*(1.+.053*slide-.012*u+(t>19.19?.39*slide:0.));
    float2 w=R(p,fx*.01745);
    w.x*=1.+.039*dot(w,w); w.y+=.037*w.x*w.x;
    float2 xy=(m.xy+w*z)/sz;
    float blur=.00012+(.0024*smoothstep(.11,.69,abs(w.y))+.00042*dot(w,w))*(z/545.);
    float val=key(pic,xy,blur,float2(.0006,0)*slide).r;
    float2 box=float2((t>19.19?.525:.548)*m.z,.532*m.w);
    float2 b=w*z;
    b.y+=sin(b.x*.064+phase)*.72+grain*.41;
    b.x+=sin(b.y*.21+phase)*1.42+grain*1.8;
    if(abs(t-.87)<.13)box.x*=smoothstep(.835,.945,t);
    float marker=1.-smoothstep(-1.2,1.,mask(b,box,.55));
    float3 paperC=mix(float3(.79,.68,.535),float3(1.,.936,.801),spot(p,.58))*(.91+.05*h(phase)+texture);
    if(int(phase)%4==1)paperC*=float3(.925,.97,1.);
    float3 hi=float3(1.,.794,.047)+grain*.032;
    c=mix(ink,mix(paperC,hi,marker),smoothstep(.07,.96,val));
    c*=.492+.537*spot(p,.596);
 }else if(mode==2 || mode==9){
    float2 xy=((m.xy+float2(m.w*u,0))+p*m.z)/sz;
    float3 a=pic.sample(S,xy).rgb;
    float y=lum(a);
    float l=sat((y-.062)*1.18);float z=pow(l,1.04);
    float bottom=smoothstep(.385,.814,uv.y);
    float3 high=float3(1.,.881,.699);
    float3 mono=ink+high*z;
    if(fx==1){
      float v=dot(float2(sin(612.*p.x+300.*p.y),cos(612.*p.y-300.*p.x)),float2(.5));
      c=mix(ink,ver*1.1,smoothstep(.14,.72,z+.24*v));
      c=mix(c,cream,.87*smoothstep(.735,.996,z+.20*v));
    }else if(mode==9){
      float v=(sin(585.*p.x+325.*p.y)+cos(585.*p.y-325.*p.x))*.5;
      float w=smoothstep(.15,.82,z+v*.19);
      c=mix(ink,cream,w)+.09*(a-y);
    }else{
      c=mix(mono,a,.32);
      if(fx==2)c=mix(mono,a,.68);
      c+=float3(.0,.018,.022)*(1.-z);
      c*=.94+.14*kick;
    }
    c=mix(c,ink,bottom*(t>7.19&&t<14.4?.24:.72));
    c+=float3(.98,.166,.035)*(.23*spot(p+float2(.52,.0),.281)+.12*spot(p-float2(.41,-.76),.33));
 }else if(mode==3){
    c=pic.sample(S,(m.xy+p*m.z)/sz).rgb;
    c*=1.03+.27*kick;
 }else if(mode==4){
    float2 q=R(p,(m.w+u*3.)*.01745);
    float2 xy=(m.xy+(q*float2(1.,1.02)+float2(.012*u,.038*u))*m.z*(1.-.098*u+.17*slide))/sz;
    float y=key(pic,xy,.00068*dot(p,p),p*slide*.025).r;
    if(fx==1)c=ink+float3(.71,.51,.296)*smoothstep(.265,.955,y)*(.784-.39*spot(p,.493));
    else if(fx==2)c=ink+cream*smoothstep(.055,.977,y)*.86;
    else c=ink+float3(.933,.197,.058)*smoothstep(.241,1.,y)*(.84-.32*spot(p,.451));
    c+=texture*.29;
 }else if(mode==5){
    c=float3(.058,.033,.019);
    float2 q=R(p,1.5+(t-10.7)*1.23+fx*1.44);
    for(int i=0;i<9;i++){
      float s=float(i)*.065;
      float2 a=R(q,(s-.25)*.8)*(.46+.105*u+.54*s)+float2(.354,.5);
      c+=curve.sample(Z,a).rgb*exp(-s*4.)*(i==0 ? 1.2:.44);
    }
    c+=float3(.48,.099,.015)*spot(p-float2(.21,-.57),.41);
    c+=float3(.13,.056,.009)*exp(-abs(p.x)*110.);
    c*=.68+.37*beat;
 }else if(mode==6){
    float2 q=R(p,m.w*.01745);
    float2 xy=(m.xy+(q+float2(.065*u,.111*u))*m.z*(1.+slide*.19))/sz;
    c=key(pic,xy,.00035,sin(float2(phase,0.))*slide*.015);
    c*=.897+.11*cos(uv.y*2100.);
    if(fx==1){
      c*=.64-.53*spot(p,.433);
      c+=float3(.025,.022,.011);
      float2 l=(p+float2(0.,.058))/float2(.773,.169)+.5;
      float4 dd=logo.sample(Z,l);
      c=c*(1.-dd.a)+dd.rgb;
    }
 }else if(mode==7){
    c=pic.sample(S,uv).rgb;
 }else if(mode==8){
    if(fx>0)c=ver*(1.05+texture);
    else c=ink*.354;
 }
 if(mode!=7){
   c*=.5+.5*vig;
   if(t>=4.8 && t<17.36){
     float flash=kick*(.073+.063*sat(c.r*2.));
     if(mode==1)flash*=.17;
     c+=cream*flash;
     if(mode==2||mode==3||mode==4)c+=ver*exp(-abs(p.x+.65-d*6.)*10.)*.37*kick;
   }
   if(mode==1 || mode==4 || mode==6){
       float burn=exp(-abs(p.x+.67-1.17*slide)*4.2);
       c+=float3(.45,.117,.021)*burn*kick*.92;
    }
    c+=grain*(.032+.022*(1.-vig));
 }
 if(U[3].z>.5){
    float2 at=uv;

    if(t>=4.8 && t<17.36){
      float a=exp(-max(U[3].x,0.f)*27.)*.111;
      float factor=1.+a+.009*beat;
      at=(uv-.5)/factor+.5;
      at.y-=a*.16;
    }
    float4 l=txt.sample(Z,at);
    // Only the yellow underline is being revealed, the descender of the y stays intact.
    if(mode==0 && t<.87 && uv.x>.211+smoothstep(.13,.47,t)*.604 && l.b<l.r*.49 && uv.y>.735) l=float4(0.);
    c=c*(1.-l.a)+l.rgb*(.99+grain*.036+texture*.08);
 }
 dest.write(float4(saturate(c),1.),gid);
}
