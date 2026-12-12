#include <metal_stdlib>
using namespace metal;
struct P { int shot,frame,start,end; int W,H,k,seed; float time,u,sz,extra; };
constant float ar=1.77777778f;
constant float pi=3.141592654f;
constant float2 area=float2(2.88,1.42);
constant float2 corner=float2(-1.44,-.91);
constant float2 dim=float2(4096,1792);
constexpr sampler filt(coord::normalized,address::clamp_to_edge,filter::linear);
constexpr sampler tri(coord::normalized,address::clamp_to_edge,filter::linear,mip_filter::linear);
float sat(float a){return clamp(a,0.f,1.f);}
float ramp(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
float sq(float a){return a*a;}
float bell(float a){return exp(-a*a);}
float2 rot(float2 v){return float2(.8*v.x+.6*v.y,-.6*v.x+.8*v.y);}
uint hash(uint v){v=(v^(v>>16))*0x7feb352du;v=(v^(v>>15))*0x846ca68bu;return v^(v>>16);}
float rand1(uint v){return float(hash(v)>>8)*(1.f/16777216.f);}
float rand2(int2 i){return rand1(as_type<uint>(i.x)*0x76ad3c9du+as_type<uint>(i.y)*0xbae4a0b7u);}
float noise(float2 x){
    float2 f=fract(x);int2 i=int2(floor(x));f=f*f*(3.-2.*f);
    return mix(mix(rand2(i),rand2(i+int2(1,0)),f.x),mix(rand2(i+int2(0,1)),rand2(i+1),f.x),f.y);
}
float n(float2 x){return noise(x)*2-1;}
float fb(float2 x,int oct=5){
    float m=0,a=.53;
    for(int i=0;i<oct;i++){m+=a*n(x);a*=.495;x=rot(x)*2.09+4.9;}
    return m;
}
float2 warp(float2 x){return float2(fb(x,3),fb(x+61.,3));}
float ridges(float2 x,int oct){
    float m=0,a=.59,w=1;
    for(int i=0;i<oct;i++){
        float r=1.-abs(n(x)); r=r*r*w;
        m+=a*r;w=clamp(.41+r*1.1,.35,1.); a*=.484; x=rot(x)*2.153+4.4;
    }return m;
}
float2 offset(P p){return float2(41*rand1(p.seed+p.k*103),50*rand1(p.seed+5+p.k*67));}
struct Camera{float3 pos; float fy,yaw,tilt;};
float span(P p){
    switch(p.shot){
        case 5:case 14:case 15:case 16:case 18:return .59;
        case 13:return .445;
        case 7:case 6:return .392;
        case 11:return .28;
        default:return .31;
    }
}
float launch(float u){return .57*ramp(.2,.60,u)+.255*ramp(.375,.54,u)+.175*u;}
bool street(int s){return s==5||s==14||s==15||s==16||s==18;}
Camera camera(P p){
    int s=p.shot;float u=p.u,v=u-.5;
    Camera c={float3(0),span(p),0.,0.};
    c.pos=float3(.019*v,-.004*v,.054*v);
    c.fy*=1.-.018*v;
    if(s==0){c.pos=float3(.032*u,.001*u,.045*u);c.yaw=.046*v;c.fy=.31;}
    if(s==1||s==12){c.fy=span(p)*(1+.020*v); c.pos.z=-.053*v;}
    if(s==3){c.pos=float3(-.002,.018,.139)*v;c.fy=.31;}
    if(s==4||s==11){c.pos=float3(.007,.003,.061)*v;c.fy*=1+.009*v;}
    if(s==5){c.pos=float3(.055*v,.003*sin(8*u),-.12+.265*u);c.yaw=.043+.068*u;c.tilt=-.038-.021*u;}
    if(s==6){c.yaw=.18*v;c.fy=.392;c.pos.x=.075*v;}
    if(s==7){c.pos=float3(-.145,0,.095)*v;c.fy=.392;}
    if(s==9){c.yaw=.014*v;}
    if(s==13){
        float m=launch(u),j=ramp(.20,.56,u);
        c.pos=float3(.43-.48*m,.016+.119*m,1.23-1.29*m);
        c.tilt=-.565+.366*m+.065*j;
        c.yaw=.111*(1.-m);
        c.fy=.46-.033*m;
    }
    if(s==14){c.pos=float3(.015+.03*u,.003*sin(7*u),-.12+.33*u);c.tilt=-.061-.022*u;c.yaw=.007+.032*u;}
    if(s==15){c.pos=float3(-.047+.085*u,.002*sin(9*u),.385*u);c.tilt=-.042;c.yaw=.016-.028*u;}
    if(s==16){c.pos=float3(-.026+.037*u,.002*sin(7*u),-.061+.34*u);c.tilt=-.038-.013*u;c.yaw=-.03+.03*u;}
    if(s==17){c.pos=float3(.002*u,.0007*u,.005*u);c.fy=.31;}
    if(s==18){c.pos=float3(.004*u,.001*u,.017*u);c.fy=.59;c.tilt=-.046;}
    return c;
}
float distanceZ(P p){
    if(street(p.shot))return p.k==0?18.f:p.k==1?10.f:p.k==2?5.45f:2.85f;
    return p.k==0?13.f:p.k==1?8.f:p.k==2?4.9f:2.85f;
}
float3 sun(P p){
    switch(p.shot){
        case 0:return normalize(float3(-.96,.591,.056));
        case 1:case 3:return normalize(float3(.88,.674,-.38));
        case 2:case 4:return normalize(float3(-.94,.46,.17));
        case 7:case 6:case 8:case 12:return normalize(float3(-.8,.67,-.13));
        case 9:case 10:case 11:return normalize(float3(.78,.56,.33));
        case 13:case 15:case 17:return normalize(float3(-.25,.45,.82));
        default:return normalize(float3(-.91,.62,-.29));
    }
}
float4 project(float3 a,Camera c){
    float3 v=a-c.pos;float h=cos(c.yaw),w=sin(c.yaw),b=cos(c.tilt),j=sin(c.tilt);
    v.xz=float2(h*v.x-w*v.z,w*v.x+h*v.z);
    v.yz=float2(b*v.y-j*v.z,j*v.y+b*v.z);
    return float4(v.x*(2/ar)/c.fy,v.y*2/c.fy,.004,v.z);
}


float3 world(P p,float2 q,float h){float z=distanceZ(p);return float3(0,0,z)+z*span(p)*float3(q.x,h,q.y);}

// Faceted overlapping horns and aretes, with diagonal spurs.
float horn(float2 q,float x,float z,float peak,float grade,float shear){
    float d=q.y-z, b=q.x-x+shear*d;
    float shoulder=abs(b)*(1.+.248*sin(x*41.+z*31.)*sign(b));
    float flank=max(.93*shoulder+.245*abs(d),max(abs(d)*.854-.26*b,abs(d)*.7+.41*b));
    flank+=.083*min(abs(b),.24)*sin(44.*d+5.*x+1.3);
    return peak-grade*max(flank,.88*abs(d)+.15*abs(b));
}
float massif(float2 q,P p){
    float x=q.x,z=q.y;
    float2 r=offset(p),v=q+r;
    float2 w=warp(v*4.)+.22*warp(v*16.);
    float2 a=q+float2(.059,.082)*w;
    float h=-2.;
    float line=.16,grade=1.,size=.222,rough=1.;
    int s=p.shot,k=p.k;
    // Each mountain chain has its own ridge line and depth.
    if(k==0){line=.212;grade=1.03;}
    if(k==1){line=.025;grade=1.13;}
    if(k==2){line=-.22;grade=.84;}
    if(k==3){line=-.55;grade=.65;rough=.5;}
    if(s==0){
        if(k==0){line=.197;grade=.69;rough=.62;}
        if(k==1){line=.115;grade=.78;rough=.569;
            h=max(h,horn(mix(q,a,.53),-.448,.04,.39,.897,.14));
            h=max(h,horn(a,-.345,.08,.285,.63,.28));
            h=max(h,horn(a,-.114,.10,.231,.67,-.23));
            h=max(h,horn(a,.61,.016,.233,.84,-.13));
        }
        if(k==2){
            line=-.101;rough=.645;grade=.733;
            h=max(h,horn(a,-.91,.03,.018,.72,-.32));
            h=max(h,horn(a,-.219,.10,.026,.85,-.34));
            h=max(h,horn(a,.64,.08,.062,.81,.3));
        }
        if(k==3){line=-.91;h= -.48+.30*x-.42*abs(z-.012+w.x*.051);rough=.37;}
    }
    if(s==1){
        if(k==0){line=.289;grade=.974;rough=.972;size=.163;}
        if(k==1){line=.076;grade=.735;rough=.58;}
        if(k==2){line=-.281;grade=.74;rough=.54;h=max(horn(a,-.86,0,-.015,.61,.22),horn(a,.83,.03,-.119,.64,.39));}
        if(k==3)return -.422-.165*sin(x*3.45+1.45)-.24*x-.58*abs(z+.09)+.077*w.y+.014*fb(v*22.);
    }
    if(s==2){
        if(k==0){line=.212;size=.133;grade=.87;rough=.78;}
        if(k==1){line=.057;grade=.61;rough=.46;}
        if(k==2){line=-.022;grade=.582;rough=.36;}
        if(k==3){line=-.555;grade=.93;rough=.54;h=max(horn(a,-.623,.022,-.107,1.1,.18),horn(a,.925,.07,.00,.94,.31));}
    }
    if(s==3||s==4){
        if(k==0){line=s==3?.274:.276;rough=.553;grade=.56;size=.159;}
        if(k==1){
            float ledge=s==3?.137+.247*bell((x+.706)*2.81)+.051*x:.147+.056*sin(x*5);
            return ledge-.73*abs(z-.065+.156*w.x)+.064*w.y+.047*fb(v*13,5)+.005*fb(v*160,3);
        }
        if(k==2){
            float field=(s==3?-.152:-.086)+(s==3?.362:.287)*z+.039*x+.009*fb(v*7.)+.003*fb(v*21.);
            return field-.53*max(-z-.49,0.)+.029*sin(6*x+z)+.026*w.y+.161*max(0.,abs(x)-.633);
        }
        if(k==3&&s==3)return -.376+.146*x-.485*abs(z+.06)+.082*w.x+.03*fb(v*18.);
        if(k==3)return -.267+.164*sin(3.76*x-.86)-.247*abs(z+.22)+.026*w.x+.017*fb(v*10.);
    }
    if(s==5||s==14||s==15||s==16){
        if(k==0){
            line=s==16?.113:s==14?.034:.021;rough=.635;size=.141;grade=.76;
            if(s==16||s==14)h=horn(a,-.76,-.018,.089,.714,-.017);
        }
        if(k==1){
            float y=s==5?.019+.046*x:-.077+.041*x+.042*sin(5.1*x-1.4);
            return y-.52*abs(z+.065*w.y)+.087*w.x+.061*fb(v*8.)+.026*fb(v*25.);
        }
        if(k==2){
            if(s==16||s==14){
                float shore=abs(x+.437+z*.189+.057*w.x)-.302+.068*sin(5.9*z);
                return -.222+.086*z+.502*max(0.,shore)+.036*ramp(0.,.12,shore)*w.y+.057*ramp(.091,.367,z+.079*w.y+.063*sin(8.*x));
            }
            return -.253+.08*x+.102*sin(x*4.)-.64*abs(z)+.046*fb(v*10.);
        }
        return -2.;
    }
    if(s==6){
        if(k==0){line=-.001;grade=.95;rough=.62;}
        if(k==1){h=horn(a,-.75,.12,.279,.54,.17);grade=.66;line=-.263;rough=.4;}
        if(k==2)return -.28-.183*x+.371*bell((x+1.)*2.)-.48*abs(z+.15)+.043*fb(v*9.);
        if(k==3)return -.372-.079*x+.06*x*x+.182*z+.009*fb(v*6.);
    }
    if(s==7){
        if(k==0){line=.27;rough=.81;size=.254;}
        if(k==1)return .029+.24*abs(x)+.055*sin(6.9*x)-.72*abs(z+w.y*.09)+.06*w.x+.036*fb(v*11.);
        if(k==2)return -.18+.28*abs(x+.141)+.088*sin(4.45*x-1.6)-.36*abs(z-.089)+.045*w.y+.026*fb(v*9.);
        if(k==3)return -.382+.101*x+.062*sin(x*4.8)+.166*z+.02*fb(v*4.);
    }
    if(s==8){
        if(k==0){line=.283;grade=.72;rough=.673;h=horn(a,-.512,0,.487,.89,-.1);}
        if(k==1||k==2)return (k==1?.182:.111)+.22*sin(x*3.74+(k==1?-3.7:-.602))-.65*abs(z+.088*w.x)+.063*w.y+.031*fb(v*16.);
        if(k==3)return -.417+.16*sin(x*4.3)-.27*abs(z)+.045*w.y+.019*fb(v*16.);
    }
    if(s==9){
        if(k==0){line=.202;size=.171;grade=.794;rough=.803;}
        if(k==1){line=.04;size=.257;grade=.791;rough=.72;}
        if(k==2)return -.213+.173*z+.019*w.y+.007*fb(v*19);
        if(k==3)return -.40+.354*bell((x-.74)*2.24)+.26*bell((x+.96)*2.73)-.48*abs(z+.04)+.058*w.x+.019*fb(v*15.);
    }
    if(s==10){
        if(k==0){line=.154;size=.169;grade=1.09;rough=.96;}
        if(k==1){line=.066;size=.214;grade=.893;rough=.815;}
        if(k==2)return -.208+.108*x+.064*sin(x*5.)-.54*abs(z)+.051*w.y+.024*fb(v*15.);
        if(k==3)return -.388+.21*z+.038*w.x+.012*fb(v*19.);
    }
    if(s==11){
        if(k==0||k==1)return .518+.051*sin(11*x)-.55*abs(z)+.032*w.y+.014*fb(v*12.);
        if(k==2)return .062+.865*z+.016*w.y+.009*fb(v*11.);
        if(k==3)return -.518+.044*sin(x*6.)-.59*abs(z)+.024*w.y+.014*fb(v*13.);
    }
    if(s==12){
        if(k==0){line=.278;size=.159;grade=1.11;rough=.74;}
        if(k==1||k==2)return .182+.29*x+.06*sin(5.73*x+float(k)*1.45)-.683*abs(z+.11*w.y)+.045*w.x+.024*fb(v*18.);
        if(k==3)return -.672-.47*abs(z)+.042*w.y;
    }
    if(s==13){
        if(k==0){line=-.021;size=.203;grade=.84;rough=.56;h=horn(a,-.367,.0,.087,.74,-.08);}
        if(k==1)return -.181+.276*abs(x)+.052*sin(x*8.)-.632*abs(z+.09*w.y)+.052*w.x+.028*fb(v*16.);
        if(k==2){
            float d=abs(x+.394*z+.113+.031*w.y+.012*fb(v*9.));
            float b=max(0.,d-.432+.084*sin(z*5.)+.146*ramp(.101,.456,z));
            float end=.047*ramp(.268,.49,z+.086*w.x-.087*sin(9.*x));
            return -.327+.094*z+b*(.51+.085*w.x)+ramp(0.,.211,b)*(.061*w.y+.026*fb(v*13.))+end;
        }
        if(k==3)return -.419+.056*sin(4.8*x+1.33)+.21*min(z+.08,.0)-.48*max(0.,z-.031)+.033*fb(v*4.)+.008*fb(v*14.);
    }
    if(s==17){
        if(k==0)return .154+.058*sin(x*5.-.56)+.026*fb(v*7.)+.007*fb(v*32.)-1.36*abs(z+.039*w.y);
        if(k==1)return -.119-.221*x+ .071*sin(3.2*x+2.18)+.032*w.x-.92*abs(z+.029*w.y)+.013*fb(v*31.);
        if(k==2)return -.27+.824*bell((x+1.)*3.1)-.78*abs(z+.025*w.y)+.046*w.x+.02*fb(v*32.);
        if(k==3)return -1.;
    }
    if(s==18){
        if(k==0){line=.237;size=.34;rough=.63;}
        if(k==1||k==2)return -.087+.59*sat(abs(x+.147)*1.34)+.057*sin(7.*x+float(k)*2.4)-1.47*abs(z+.06*w.x)+.079*w.y+.035*fb(v*16.);
        return -2.;
    }
    int id=int(floor(x/size));
    for(int i=id-3;i<=id+3;i++){
        uint j=uint(p.seed+193*i+1703*k);
        float dx=(float(i)+rand1(j)*.92)*size,dz=(rand1(j+1)-.45)*.29;
        float ht=line+(rand1(j+2)-.54)*(s==0?.13:.153);
        if(s==0&&k==0)ht+=.047*sin(dx*8.);
        if(s==1&&k==0)ht+=.03*sin(dx*14.8);
        if(s==9&&k==0)ht-=.061*sin(dx*6.1);
        h=max(h,horn(a,dx,dz,ht,grade*(.78+rand1(j+3)*.49),-.36+.72*rand1(j+4)));
    }
    // Flutes on steep slopes are more elongated than the rocks of the ridge top.
    float2 t=v+.02*w+.0027*warp(v*37);
    float2 b=float2(t.x+.35*t.y+.09*h,t.y-.21*h);
    float fold=.068*(ridges(b*float2(7.3,3.31),7)-.418);
    float cuts=abs(fb(float2(38.*b.x+1.8*w.y,10.*b.y),5));
    float g=.032*fb(t*7.,6)+.011*(ridges(t*30.,5)-.43)-.015*cuts;
    float ledges=.004*fb(float2(t.x*15.,(h+.27*q.x+.13*q.y)*89.),4);
    g+=ledges;
    float crag=.0031*fb(v*111,4)+.00155*fb(v*242,3);
    return h+rough*(fold+g+crag);
}
kernel void shape(texture2d<float,access::write> height [[texture(0)]],constant P& p [[buffer(0)]],uint2 ij [[thread_position_in_grid]]){
    float2 q=corner+area*((float2(ij)+.5)/dim);
    float h=massif(q,p);
    if(p.k==3 && p.shot!=13)h-=.571*pow(max(0.,-.265-q.y),1.24);
    if(p.shot==8||p.shot==7||p.shot==2||p.shot==1||p.shot==12||p.shot==10)h-=.747*ramp(-.621,-.902,q.y);
    if(p.k==2 && (p.shot==3||p.shot==4||p.shot==9||p.shot==11))
        h-=.724*ramp(p.shot==11?.443:.328,.509,q.y+.03*n(q*13.));
    if(p.k==2&&(p.shot==13||p.shot==14||p.shot==16))
        h-=.46*ramp(.349,.513,q.y+.031*n(q*14.)+.027*sin(q.x*16.));
    height.write(float4(h),ij);
}
float ht(texture2d<float> t,float2 uv){return t.sample(filt,uv,level(0)).r;}
float2 gradient(texture2d<float> t,float2 uv,float m){
    float2 d=m/dim;
    return float2(ht(t,uv+float2(d.x,0))-ht(t,uv-float2(d.x,0)),ht(t,uv+float2(0,d.y))-ht(t,uv-float2(0,d.y)))/ (2*d*area);
}
float shade(texture2d<float> t,float2 uv,float h,float3 L,float2 grad){
    float2 dir=normalize(L.xz);
    float slope=L.y/length(L.xz);
    float dark=0.,d=.0013;
    for(int i=0;i<40;i++){
        float2 f=uv+dir*d/area;
        float b=ht(t,f)-h-slope*d;
        if(all(f>=0.)&&all(f<=1.)) dark=max(dark,b/(.00088+.032*d));
        d=d*1.134+.00055;
    }
    return 1.-ramp(.0,1.,dark);
}
float3 air(P p,float3 color,float2 q,float h,float humid){
    int k=p.k;
    float a=(k==0?.33:k==1?.21:k==2?.11:.035);
    a*=.85+sat(.22-h)*.74;
    float3 mist=float3(.55,.706,.88);
    float3 c=mix(color,mist,sat(a));
    if(p.shot==0){
        float fog=ramp(-.076,-.505,h+.04*humid)*(k==3?.25:.91);
        c=mix(c,float3(.66,.755,.85),fog);
    }
    int s=p.shot;
    if(s==1&&k>=2)c*=float3(.765,.715,.753);
    if(s==2)c=mix(c,float3(.703,.782,.924),.171);
    if(s==3||s==7)c=mix(color,float3(.804,.783,.769),(k==3?.026:.12));
    if(s==4&&k==1)c=mix(c,float3(.621,.691,.79),.36);
    if(s==5||s==14||s==16||s==12){
        float fog=ramp(-.03,-.264,h+.032*humid+.03*q.x)*(k==3?.04:(k==2&&(s==14||s==16))?.12:.71);
        c=mix(c,float3(.787,.825,.905),fog);
    }
    if(s==8){
        float valley=ramp(.062,-.11,h+.022*humid);
        c=mix(c,float3(.799,.851,.947),k<2?.21+.69*valley:k==2?.174:.044);
    }
    if(s==9)c=mix(c,float3(.512,.558,.677),k==0?.098:k==3?.041:.12);
    if(s==10)c=mix(c,float3(.449,.572,.719),k==2?.16:.051);
    if(s==11&&k==2)c=color;
    if(s==13){
        float density=k==3?.013:k==2?(.017+.131*ramp(-.7,.52,q.y)):ramp(.103,-.18,h+.021*humid)*.76;
        c=mix(color,float3(.77,.84,.914),density+.04);
        if(k==3)c=mix(color,float3(.163,.149,.176),.019);
    }
    if(s==17)c=mix(color,float3(.581,.625,.739),k==0?.321:.083);
    if(s==18)c=mix(color,float3(.649,.735,.834),k==0?.74:.28);
    return c;
}
float woodsAt(P p,float2 q,float h,float ny,float coarse,float blot){
    int s=p.shot,k=p.k;
    float2 v=q+offset(p);
    float f=.67*coarse+.4*blot;
    float a=ramp(.035,-.201,h+.1*coarse+.03*blot)*ramp(.43,.88,ny);
    if(k<2)a*=.16;
    switch(s){
        case 1:a=k<2?0.:ramp(-.18,.05,f+.18);break;
        case 2:a=k!=3?0.:ramp(.05,-.18,h+.149*f+.27);break;
        case 3:a=k==1?ramp(-.32,.0,f+.1):k==3?.92:0.;break;
        case 4:a=k==1?ramp(-.54,-.15,f-.04):k==3?ramp(.17,.42,coarse+.12*blot-.16):0.;break;
        case 5:case 14:case 16:a=k==0?0.:ramp(-.45,.11,f+.121);break;
        case 6:a=k==2?ramp(-.33,.16,f-.53*q.x):0.;break;
        case 7:a=k==0?.0:ramp(-.08,.128,f-.072+.116*sin(9*q.x)+.47*abs(q.x)-.53*h-.232)*ramp(.08,.32,abs(q.x+.15)+.16*blot);if(k==3)a*=.045;break;
        case 8:a=k==0?.0:ramp(-.46,-.08,f);break;
        case 9:a=k==3?ramp(-.41,-.1,f-.044):0.;break;
        case 10:a=k==2?ramp(-.35,-.03,f+.12):k==3?ramp(.15,.32,f):0.;break;
        case 11:a=k==2?.0:.85;break;
        case 12:a=k>=1?ramp(-.38,.05,f+.076):0.;break;
        case 13:a=k==1?ramp(-.33,.02,f+.085):k==2?ramp(-.27,.01,f)*ramp(-.31,-.17,h):k==3?ramp(-.04,.014,q.x-.112+.063*sin(10*q.y)+.158*coarse)+ramp(-.34,-.48,q.x+.09*coarse):0.;break;
        case 17:a=0.;break;
        case 18:a=k>=1?ramp(-.43,.06,f-.37*h):0.;break;
    }return sat(a);
}
float3 plain(P p,float2 q,float h,float3 col,float fine,float coarse){
    int s=p.shot;float2 v=q+.004*warp(q*12.)+.042*warp(q*1.8);
    float2 field=rot(v+.06*warp(v*2.89))*float2(3.4,8.5);
    field.x+=.23*sin(field.y*.3)+.57*n(float2(floor(field.y),7.));
    field.y+=.11*fb(float2(1.21*field.x,field.y*.24),3);
    float2 edge=.5-abs(fract(field)-.5);
    float2 town=rot(v+.007*warp(v*66.)) * float2(137.,109.);
    float2 fr=fract(town)-.5;
    float val=rand2(int2(floor(town)));
    float river=abs(v.x+.14*sin(v.y*5.)+.37*v.y+.312);
    float streetline=ramp(.009,.002,abs(v.y-.112*sin(v.x*4.)+.16));
    float density=ramp(.13,.45,coarse+.24*fb(v*10.)+.28*streetline);
    if(s==4)density=.994+.193*coarse;
    if(s==9)density*=.57;
    col*=s==11?.927+.017*coarse+.011*fine+.039*fb(v*5.):.836+.086*rand2(int2(floor(field)))+.065*coarse+.041*fine;
    if(s!=11){
        float hedges=ramp(.039,.002,min(edge.x,edge.y))*ramp(-.51,.126,coarse+.346*fine);
        col*=1.-.442*max(streetline,hedges)*(.77+.23*fine);
        float roofs=ramp(.42,.32,max(abs(fr.x),abs(fr.y))) * (.96-val*.65);
        col=mix(col,mix(float3(.19,.185,.185),float3(.8,.826,.88),step(.26,fr.x)),density*roofs);
        if(s==4){
            col=mix(col,float3(.25,.323,.392),ramp(.018,.005,river)*.72);
            col=mix(col,float3(.427,.491,.572),.322);
        }
    }else{
        float track=abs(q.y-.064-.193*sin(3.5*q.x+.43)-.058*sin(q.x*10.2));
        float minor=abs(q.x+.18-.22*sin(q.y*6.24)-.008*coarse);
        float axle=min(minor,track);
        col*=1.-.284*ramp(.024,.013,axle)-.175*ramp(.017,.003,abs(track-.055)+.014*n(v*32.));
        col*=1.-.087*bell((axle-.087)*31.)+.018*fb(q*87.);
        col*=1.-.116*ramp(.012,.002,min(edge.x,edge.y));
    }
    return col;
}
float3 mountainColor(P p,float2 q,float h,float3 N,float3 Nav,float ao,float vis){
    float2 v=q+offset(p);int k=p.k;
    float3 L=sun(p);
    float coarse=fb(v*13,5),fine=n(v*537),blot=fb(v*65,4);
    float seams=fb(float2(v.x*7,(h+.17*q.x+.15*q.y+.009*coarse)*153),4);
    float salt=.5+.30*coarse+.17*blot+.14*seams+.045*fine;
    float wind=.028*N.x+.014*N.z;
    float hold=mix(N.y,Nav.y,.44)+.10*coarse+.096*blot+.064*seams+.05*fine+wind;
    float line=k==0?.56:k==1?.606:k==2?.684:.66;
    int s=p.shot;
    if(s==1&&k<2)line=.39;
    if(s==2)line=k==3?.482:.337;
    if(s==3||s==4||s==11)line=.59;
    if(s==6||s==7)line=.49;
    if(s==8||s==9)line=.51;
    if(s==10)line=.562;
    if(s==13)line=.557;
    if(s==17)line=.682;
    if(s==18)line=.72;
    if(s==0)line=k==0?.478:k==1?.54:k==2?.682:.72;
    if(s==0&&k==1)hold+=.064*bell((q.x+.41)*7.);
    if(s==7)line=k==0?.562:.436;
    if(s==1)line=k==0?.537:k==1?.578:.69;
    if(s==2)line=k==0?.59:k==3?.664:.432;
    if(s==5||s==14||s==16)line=k==0?.591:.73;
    if(s==4)line=k==0?.78:.807;
    float snow=ramp(line-.039,line+.039,hold+.138*h+.021*seams);
    float woods=woodsAt(p,q,h,Nav.y,coarse,blot);
    float3 rock=mix(float3(.123,.128,.147),float3(.54,.519,.501),sat(salt+.22*seams));
    float3 col=mix(rock,float3(.99,.982,.962)*(1+.03*blot+.021*fine),snow);
    float2 tn=v*float2(297.,220.);
    float needles=.512*n(tn)+.35*n(tn*1.956)+.234*blot+.14*fine;
    float3 leaf=(s==1||s==3||s==7||s==13)?float3(.209,.155,.125):float3(.109,.149,.162);
    if(s==12||s==5||s==18)leaf+=.074;
    float frosted=s==12?.72:s==7?.112:s==3?.393:.25;
    col=mix(col,leaf*(.95+.5*coarse+needles)+frosted*ramp(-.12,.622,needles),woods);
    float3 smoothN=normalize(mix(N,Nav,.646*snow));
    float diffuse=sat(dot(smoothN,L));
    float3 ambient=mix(float3(.146,.21,.349),float3(.387,.52,.694),sat(Nav.y*.9+.2));
    ambient*=1.-.55*ao;
    float3 warm=float3(.799,.646,.478);
    if(s==0&&k<=2){
        ambient*=float3(.654,.803,.981);
        warm*=1.046;
    }
    if(s==1||s==2||s==4||s==11||s==18){
        ambient=mix(ambient,float3(.716,.767,.858),s==2||s==18?.64:.439);
        warm*=.774;
    }
    if(s==7||s==3){ambient=mix(ambient,float3(.545,.509,.568),.48);warm=float3(.779,.704,.568);}
    if(s==3&&k==3){vis*=ramp(-.3,.46,q.x+q.y+coarse*.24);ambient*=.641;}
    if(s==2&&k==3)vis*=.4;
    if(s==7&&k==0)vis*=.812;
    if(s==2&&k<=2)vis*=.724;
    if(s==9||s==10){
        float bright=s==9?ramp(.028,.099,h+.087*q.x+.039*coarse)*ramp(.31,.21,h+.024*blot):ramp(-.05,.13,h+.157*sin(6*q.x)+.077*coarse);
        vis*=bright;
        ambient=mix(ambient,float3(.33,.389,.51),.56);
        warm=float3(1.06,.841,.59);
    }
    if(s==17){vis*=ramp(.035,.19,h+.016*coarse);ambient=mix(float3(.194,.202,.269),float3(.389,.463,.607),Nav.y);}
    float3 c=col*(ambient+(warm*pow(diffuse,.742)+.037)*vis);
    c+=float3(.024,.055,.093)*(1.-vis*.55);
    if((s==3||s==4||s==9||s==11)&&k==2){
        c=plain(p,q,h,float3(.94,.944,.968)*(.964+.051*coarse+.021*fine),fine,coarse);
        if(s==3){
            float lake=length((q-float2(-.924,-.472))*float2(1.,.54));
            c=mix(c,float3(.094,.126,.164)+.035*blot,ramp(.226,.198,lake+.037*coarse));
        }
        if(s==9)c*=float3(.66,.72,.802);
    }
    if(s==4&&k==3)c=float3(.919,.947,.987)*(.939+.066*coarse+.026*blot+.024*fine);
    if(s==8&&k==1)c=mix(c,float3(.797,.845,.918),.867*ramp(.12,-.13,h+.052*coarse));
    if(s==6&&k==3)c*=1.-.04*ramp(-.06,.31,coarse);
    if(s==6&&k==3)c=float3(.921,.926,.957)*(.959+.051*coarse+.052*fine+.045*sin(q.x*1345+q.y*83));
    if(s==7&&k==3)c=mix(float3(.964,.943,.944),float3(.565,.568,.657),sat(.25+.56*coarse+.16*blot+.054*fine));
    if(s==13&&k==3){
        woods=ramp(.022,.112,q.x-.084-.081*sin(10.*q.y)+.042*coarse)+ramp(-.394,-.47,q.x-.051*coarse);
        float shadow=ramp(-.226,-.432,q.y+.053*coarse);
        c=mix(float3(.991,.958,.946)*(.977+.059*coarse+.026*blot),c*.58,woods);
        c*=mix(float3(1.),float3(.564,.643,.725),shadow*.85+.05);
    }
    if(s==13&&k==2){
        float coast=h-(-.327+.094*q.y);
        float gleam=bell((q.x+.263)*4.84)*ramp(-.737,.246,q.y);
        if(coast<.0002&&q.y<.33){
            c=float3(.054,.084,.142)+float3(.359,.402,.466)*gleam+.01*blot+.009*fine;
            c+=float3(.413,.422,.403)*ramp(.046,.298,q.y+.031*coarse);
        }else if(coast<.096){
            float village=ramp(-.72,.56,blot+.649*fine+.13*coarse);
            float town=ramp(-.39,.182,blot+.191*coarse+.5*fine);
            float3 built=mix(float3(.209,.183,.175),float3(.817,.765,.742),town);
            c=mix(c,built,ramp(.061,.008,coast)*(.52+.32*village));
        }
        c=mix(c,float3(.838,.831,.823),.664*ramp(.042,.43,q.y+.023*blot+.086*q.x)*bell((q.x+.297)*2.61));
    }
    if((s==14||s==16)&&k==2){
        float z=q.y,land=h-(-.222+.086*z);
        if(land<.0003&&z<.312)c=float3(.124,.206,.282)+.016*blot+.218*ramp(-.61,.32,z);
        else if(land<.067)c=mix(float3(.238,.296,.332),float3(.83,.844,.892),sat(.47+fine*.55+.4*blot));
        c=mix(c,float3(.689,.733,.787),ramp(-.074,.51,z)*.757);
    }
    if(s==0&&k==3)c=mix(c,float3(.776,.807,.838)*(.964+.13*coarse+.041*blot),ramp(.26,-.51,coarse+.58*blot)*.72);
    if(s==9&&k==0)c+=float3(.284,.201,.103)*bell((h-.151-.03*blot)*17.);
    return air(p,c,q,h,coarse);
}
kernel void light(texture2d<float> t [[texture(0)]],texture2d<float,access::write> color [[texture(1)]],constant P& p [[buffer(0)]],uint2 ij [[thread_position_in_grid]]){
    float2 uv=(float2(ij)+.5)/dim,q=corner+area*uv;
    float h=ht(t,uv);float2 g=gradient(t,uv,1),g2=gradient(t,uv,5);
    float3 N=normalize(float3(-g.x,1,-g.y)),Nav=normalize(float3(-g2.x,1,-g2.y));
    float vis=shade(t,uv,h,sun(p),g);
    float ao=0.;
    for(int i=0;i<3;i++){
        float2 d=float2(.004*pow(3.8f,float(i)))/area;
        float top=ht(t,uv+float2(d.x,0))+ht(t,uv-float2(d.x,0))+ht(t,uv+float2(0,d.y))+ht(t,uv-float2(0,d.y))-4*h;
        ao+=sat(top/(2.8*d.x*area.x))*.5;
    }
    float3 rgb=mountainColor(p,q,h,N,Nav,ao,vis);
    color.write(float4(rgb,1),ij);
}
struct MVert {packed_float3 v; uchar4 ink;};
struct Geo{float4 pos [[position]];float3 w;float3 color;float3 bary;uint kind [[flat]];};
float3 shadowUV(float3 w,P p){
    float3 L=sun(p);
    float3 o=street(p.shot)?float3(0.,0.,2.36):float3(0.,-.28,3.34);
    float extent=street(p.shot)?5.2:4.23;
    float3 d=w-o;
    float2 v=(d.xz-L.xz*d.y/L.y)/extent;
    return float3(v.x+.5,.5-v.y,.5-.144*d.y);
}
vertex float4 shadowV(uint i [[vertex_id]],device const MVert* pts [[buffer(1)]],constant P& p [[buffer(0)]]){
    float3 uv=shadowUV(float3(pts[i].v),p);
    return float4(uv.x*2-1,1.-2*uv.y,uv.z,1.);
}
float occlusion(depth2d<float> shadow,float3 w,P p){
    float3 u=shadowUV(w,p);
    if(any(u.xy<0.)||any(u.xy>1.))return 1.;
    constexpr sampler comp(coord::normalized,address::clamp_to_edge,filter::linear,compare_func::less_equal);
    float z=u.z-.00041;
    float s=shadow.sample_compare(comp,u.xy,z);
    if(street(p.shot)||p.shot==11||p.shot==13||p.shot==12){
        s+=shadow.sample_compare(comp,u.xy,z,int2(1,0));
        s+=shadow.sample_compare(comp,u.xy,z,int2(0,1));
        s+=shadow.sample_compare(comp,u.xy,z,int2(-1,0));
        s+=shadow.sample_compare(comp,u.xy,z,int2(0,-1));
        s*=.2;
    }
    return s;
}
vertex Geo geoV(uint i [[vertex_id]],device const MVert* pts [[buffer(1)]],constant P& p [[buffer(0)]]){
    Geo g;g.bary=float3(i%3==0,i%3==1,i%3==2);g.w=float3(pts[i].v);g.pos=project(g.w,camera(p));g.color=float3(pts[i].ink.xyz)/255.;g.kind=uint(pts[i].ink.w);return g;
}
float roadCenter(float z,int s){
    if(s==5)return .019+.017*z*z+.055*sin(2.1*z-.94);
    if(s==14)return .013+.062*z-.021*z*z;
    if(s==15)return -.093*sin(1.3*z-1.8)-.027*z;
    if(s==18)return -.1+.21*sin(2.28*z+.5)-.063*z;
    return -.034*z+.011*sin(4.3*z);
}
float3 road(float3 w,float3 N,float vis,P p){
    int s=p.shot;
    float z=w.z,a=w.x-roadCenter(z,s),edge=abs(a)-(s==18?.29+.054*sin(8*z):s==16?.143:.166);
    float2 low=w.xz*22.,high=w.xz*363.;
    float granular=fb(high,4),lump=fb(low,5),powder=n(2.5*high);
    if(s==18&&w.y<-.19166){
        float2 q=w.xz*float2(47.,148.)+float2(.61,5.34)*p.time;
        float wave=fb(q+.45*warp(q*.17),5)+.29*fb(q*.41-4.*p.time,4);
        float light=ramp(-.55,.61,wave+.104*lump);
        float3 water=mix(float3(.151,.136,.128),float3(.622,.611,.577),light);
        float edgeGlow=bell((a+.012)*12.)*ramp(.624,1.837,w.z);
        return water*(.69+.246*vis)+.143*ramp(.482,.783,wave)+edgeGlow*float3(.192,.168,.147);
    }
    float3 base=float3(.953,.949,.972);
    float variations=.031*granular+.014*powder+.026*lump;
    float berm=ramp(-.012,.021,edge+.013*lump);
    float line=abs(abs(a+.0025*lump)-.081);
    if(s!=18){
        float tracks=ramp(.023,.008,line)*(.66+.34*fb(float2(a*966,z*51),3));
        float grooves=fb(float2(a*711,z*7.2),4);
        variations+=mix(.059*grooves-(s==5?.29:s==16?.041:.104)*tracks,.074*granular+.13*lump,berm);
        if(s==5)variations-=.17*ramp(.002,.065,edge)*ramp(.06,.493,lump);
        if(s==16)variations+=.016*sin(a*1750.)*(1.-berm);
    }
    float brightness=clamp(dot(N,sun(p))*.36+.786,.494,1.037);
    float3 shade=mix(float3(.392,.482,.646),float3(.573,.657,.771),sat(N.y));
    if(s==15)shade*=.91;
    return (base+variations)*mix(shade,float3(brightness),vis)*mix(.87,1.,ramp(.0,.06,abs(edge)));
}
fragment half4 geoF(Geo in [[stage_in]],depth2d<float> shadow [[texture(1)]],constant P& p [[buffer(0)]]){
    float3 w=in.w;
    float3 nrm=normalize(cross(dfdx(w),dfdy(w))+1e-13);
    if(nrm.y<0)nrm=-nrm;
    float vis=occlusion(shadow,w,p);
    float3 c=in.color;
    int s=p.shot;
    if(in.kind==1)c=road(w,nrm,vis,p);
    else{
        float light=.68+.348*abs(dot(nrm,sun(p)));
        float texel=n(w.xz*1221.+w.y*634.);
        if(in.kind==4){
            float flakes=fb(w.xz*515.+w.y*323.,3);
            light=.823+.117*nrm.y+.159*flakes+.044*texel;
        }
        if(in.kind==2){
            float foliage=fb(w.xy*321.+w.zy*146.,3)+.49*n(w.yz*947.);
            if(s==15||s==5||s==14||s==16||s==12){
                float edge=min(in.bary.x,min(in.bary.y,in.bary.z));
                if(edge<.092*(foliage+.328))discard_fragment();
                c*=.984+.206*foliage;
            }
            light+=.14*texel+.092*fb(w.xy*163.,3);
            c*=1.+.067*texel;
        }
        if(in.kind==3)light=.922+.084*light;
        float3 ambient=float3(.438,.524,.681);
        if(s==15)ambient*=1.201;
        if(s==7||s==3||s==11)ambient=float3(.503,.548,.657);
        if(s==13){
            float band=ramp(2.67,2.06,w.z+.093*sin(w.x*15.));
            vis*=1.-.78*band;
            ambient*=.957;
            light*=.845;
        }
        if(s==11&&w.z<3.85)c*=.55;
        c=c*mix(ambient*light,float3(1.,.984,.957)*light,vis);
        if(s==13){
            c+=float3(.043,.043,.065);
            c*=mix(float3(.93,.958,1.04),float3(1.381,1.18,1.091),ramp(2.138,2.855,w.z));
        }
        if(s==15)c+=float3(.042,.048,.068);
        if(in.kind==0&&(s==14||s==5)){
            float plank=abs(fract(w.y*61.+.03*n(w.xz*174.))-.5);
            c*=.952+.066*fb(w.xz*188.,3)+.031*texel-.135*ramp(.407,.481,plank);
        }
        if(s==11)c=mix(c,float3(.215,.295,.43),.128);
    }
    float haze=street(s)?ramp(1.66,5.6,w.z)*.396:ramp(2.5,6.,w.z)*.158;
    if(s==13)haze*=.54;
    c=mix(c,float3(.641,.704,.791),haze);
    return half4(half3(c),1);
}
struct V{float4 pos [[position]]; float2 uv; float3 worldPos;};
// Explicit, repeatable visibility for the height meshes. The same sub-pixel grid
// is used both to choose the surface and to reconstruct perspective weights.
constant int NX=1344;
constant int NZ=512;
constant int2 pattern[4]={int2(3,1),int2(7,3),int2(1,5),int2(5,7)};
float2 st(int2 cell){return float2(cell)/float2(NX,NZ);}
float3 grid(texture2d<float> elev,int2 cell,P p){
    float2 uv=st(cell);
    return world(p,corner+area*uv,ht(elev,uv));
}
int2 fixedPoint(float4 a,P p){
    float2 screen=(a.xy/a.w*float2(.5,-.5)+.5)*float2(p.W,p.H);
    return int2(round(screen*8.));
}
int wedge(int2 a,int2 b){return a.x*b.y-a.y*b.x;}
void fillCell(int2 a,int2 b,int2 c,uint key,device atomic_uint* target,P p){
    int2 A=b-a,B=c-a;
    int det=wedge(A,B);
    if(!det)return;
    int signD=(det<0?-1:1),den=abs(det);
    int2 lo=max(int2(0),min(min(a,b),c)>>3);
    int2 hi=min(int2(p.W-1,p.H-1),max(max(a,b),c)>>3);
    if(any(lo>hi))return;
    for(int y=lo.y;y<=hi.y;++y){
        for(int x=lo.x;x<=hi.x;++x){
            int2 r=8*int2(x,y)-a;
            for(uint s=0;s<4;s++){
                int2 d=r+pattern[s];
                int u=wedge(d,B)*signD,v=wedge(A,d)*signD;
                if(u>=0&&v>=0&&u+v<=den){
                    atomic_fetch_max_explicit(target+4*(y*p.W+x)+s,key,memory_order_relaxed);
                }
            }
        }
    }
}
kernel void cover(texture2d<float> t [[texture(0)]],device atomic_uint* target [[buffer(1)]],constant P& p [[buffer(0)]],uint2 tid [[thread_position_in_grid]]){
    int2 pos=int2(tid);
    Camera cam=camera(p);
    int2 a=fixedPoint(project(grid(t,pos,p),cam),p);
    int2 b=fixedPoint(project(grid(t,pos+int2(1,0),p),cam),p);
    int2 c=fixedPoint(project(grid(t,pos+int2(0,1),p),cam),p);
    int2 d=fixedPoint(project(grid(t,pos+1,p),cam),p);
    // Along each view ray, near rows occlude far rows. Order within a shared
    // edge is completely specified by column and triangle. Zero denotes sky.
    uint key=uint((p.k+1)*512+(511-pos.y))*4096u+tid.x*2u;
    fillCell(a,b,c,key,target,p);
    fillCell(d,c,b,key+1u,target,p);
}
struct Surface {half4 col [[color(0)]];float z [[depth(any)]];};
fragment Surface terrainF(V i [[stage_in]],uint sampleIndex [[sample_id]],device const uint *visible [[buffer(1)]],
                          texture2d<half> ink [[texture(0)]],depth2d<float> shadow [[texture(1)]],
                          texture2d<float> elev [[texture(2)]],constant P& p [[buffer(0)]]){
    int2 pix=int2(i.pos.xy);
    uint key=visible[(pix.y*p.W+pix.x)*4+sampleIndex];
    if(int(key>>21)!=(p.k+1))discard_fragment();
    int2 cell=int2((key>>1)&2047u,511-int((key>>12)&511u));
    int rev=int(key&1u),step=1-2*rev;
    int2 e=cell+rev,f=e+int2(step,0),g=e+int2(0,step);
    Camera cam=camera(p);
    float3 X=grid(elev,e,p),Y=grid(elev,f,p),Z=grid(elev,g,p);
    float4 xa=project(X,cam),ya=project(Y,cam),za=project(Z,cam);
    int2 a=fixedPoint(xa,p),b=fixedPoint(ya,p),c=fixedPoint(za,p);
    int2 A=b-a,B=c-a,d=8*pix+pattern[sampleIndex]-a;
    float det=float(wedge(A,B));
    float u=float(wedge(d,B))/det,v=float(wedge(A,d))/det;
    float3 beta=float3(1.-u-v,u,v)/float3(xa.w,ya.w,za.w);
    float invZ=beta.x+beta.y+beta.z;
    beta/=invZ;
    float2 uv=st(e)+float(step)*beta.yz/float2(NX,NZ);
    float2 dx=8.*float2(B.y,-A.y)*dim/float2(NX,NZ)/det;
    float2 dy=8.*float2(-B.x,A.x)*dim/float2(NX,NZ)/det;
    float lod=clamp(.5*log2(max(dot(dx,dx),dot(dy,dy)))-.64,0.,5.);
    float3 col=float3(ink.sample(tri,uv,level(lod)).rgb);
    if(p.k>=2&&p.shot!=4){
        float vis=occlusion(shadow,X*beta.x+Y*beta.y+Z*beta.z,p);
        if(p.shot==13&&p.k==2)vis=.467+.533*vis;
        col*=mix(float3(.504,.588,.733),float3(1),vis);
    }
    Surface o;o.col=half4(half3(col),1);o.z=.004*invZ;return o;
}
vertex V skyV(uint v [[vertex_id]]){
    float2 u=float2((v<<1)&2,v&2);V a;a.pos=float4(2*u-1,0,1);a.uv=u;a.worldPos=float3(0);return a;
}
fragment half4 skyF(V in [[stage_in]],constant P& p [[buffer(0)]]){
    float2 q=(in.uv-.5)*float2(ar,1);
    int s=p.shot;Camera cam=camera(p);
    q+=float2(cam.yaw,cam.tilt)/cam.fy;
    float2 v=q+float2(p.seed%11,p.seed%17)-float2(p.time*.007,0);
    float3 horizon=float3(.781,.855,.94),zenith=float3(.388,.62,.817);
    if(s==5||s==14||s==15||s==16||s==3||s==12){zenith=float3(.065,.247,.477);horizon=float3(.69,.795,.928);}
    if(s==3||s==12)zenith=float3(.227,.547,.811);
    if(s==1||s==2||s==4||s==9||s==18)zenith=float3(.486,.619,.766);
    if(s==17){zenith=float3(.184,.33,.517);horizon=float3(.497,.589,.697);}
    float3 c=mix(horizon,zenith,ramp(-.13,.521,q.y));
    float flow=fb(v*float2(3.,10.),5)+.314*fb(v*float2(8.,44.),4);
    if(s==0||s==3||s==5||s==14||s==16||s==12)c+=.009*flow;
    else if(s==17)c+=.121*fb(v*3.4+float2(-p.time*.04,.0),6);
    else if(s==9){
        float thunder=ramp(.217,.301,q.y+.069*flow-.083*q.x);
        c=mix(float3(.947,.891,.816)+.112*flow,float3(.284,.356,.46)+.21*flow,thunder);
    }else{
        float cl=s==2||s==4||s==18?.812:s==6?.43:s==7?.122:.086;
        float3 cloud=mix(float3(.574,.669,.81),float3(1.,.961,.916),sat(.785+.413*flow+.251*sin(14.*q.y)));
        c=mix(c,cloud,ramp(.022,.81,flow+cl+.22*sin(q.y*29.)));
        if(s==18)c=mix(c,float3(.96,.96,.974),ramp(-.095,.389,q.y+flow*.27)*.72);
    }
    return half4(half3(c),1);
}
float bird(float2 q,P p){
    float t=p.time;
    float2 d=(q-float2(-.843+.407*t,.415+.026*sin(2.7*t)))*59.;
    if(length(d)>1.6||t<2.13)return 0.;
    float flap=sin(t*14.2+sin(t*4));
    float x=d.x+.22*d.y, y=d.y-.32*d.x;
    float body=length(float2(x*1.6,y*4.7));
    float wing=abs(x+.17+.62*abs(y)-.22*flap);
    return max(ramp(1.05,.85,body),ramp(.39,.26,wing+abs(y)*.215)*ramp(1.2,.62,abs(y)/(1.05+.25*flap)));
}
float flakes(float2 q,float t,float2 wind,float density,float scale){
    float2 g=(q-t*wind)*scale;
    float2 f=fract(g);int2 i=int2(floor(g));
    float a=rand2(i);
    float2 r=float2(rand2(i+57),rand2(i+127));
    f-=.2+.6*r;
    f.y+=.053*sin(4.*t+a*78.);
    return step(a,density)*ramp(.151,.006,length(f*float2(.67,1.44)))*(.51+.43*cos(7.*t+23.*a));
}
float3 atmosphere(float3 c,float2 q,P p){
    int s=p.shot;
    float t=p.time;
    Camera cam=camera(p);
    float2 a=q+float2(cam.yaw,cam.tilt)/cam.fy;
    if(s==17){
        float2 air=float2(a.x-.094*t,a.y-.032*t);
        float2 r=air+.061*warp(air*4.+3.81);
        float gust=fb(r*float2(5.7,8.9),6)+.26*fb(r*float2(25,13)-t*.45,4);
        float ridge=.154+.058*sin(a.x*5.-.56)+.022*fb(a*7.+16.,4);
        float ridge2=-.112-.22*a.x+.071*sin(3.2*a.x+2.18)+.011*fb(a*16.,4);
        float g1=bell((a.y-ridge-.036*gust)*12.);
        float g2=bell((a.y-ridge2-.052*gust)*8.8)*ramp(.52,-.37,a.x);
        float wind=sat(g1+g2);
        float ice=ramp(-.448,.62,gust)*wind;
        float rim=bell((a.y-ridge)*102.)+.462*bell((a.y-ridge2)*123.)*ramp(.19,-.34,a.x);
        c=mix(c,float3(.993,.985,.956),sat(.943*ice+.412*rim+.082*gust));
        c+=.066*wind+.28*wind*(flakes(q,t,float2(.163,.042),.12,131.)+flakes(q,t,float2(.337,.081),.041,56.));
    }
    if(s==15||s==16||s==14||s==5){
        float2 source=s==15?float2(-.165,.326):float2(-.591,.611);
        float2 d=a-source;
        float gl=dot(d,d);
        float halo=.156*exp(-gl*29.)+.23*exp(-gl*310.)+.96*exp(-gl*1451.);
        if(s!=15)halo*=.7;
        c+=halo*float3(.998,.955,.861);
        if(s==15){
            float2 v=q-(source-float2(cam.yaw,cam.tilt)/cam.fy);
            float beam=.017*pow(abs(cos(6.*atan2(v.y,v.x))),18.)*exp(-gl*11.);
            c+=beam;
            c+=float3(.015,.171,.206)*bell(length(q+source*1.08)*15.);
            c+=float3(.029,.102,.025)*ramp(.036,.022,length(q+source*.783));
            c+=.142*flakes(q,t,float2(.017,-.029),.021,68.);
        }
        if(s==16)c+=.06*bell(length(q+source*.534)*38.);
    }
    if(s==13){
        float f=launch(p.u);
        float radiance=bell((a.x+.273)*2.61)*bell((a.y+.079)*7.1);
        c+=radiance*float3(.254,.203,.152)*f;
        c*=.818+.182*ramp(.27,.51,p.u);
    }
    if(s==0||s==8||s==9||s==12||s==18||s==13||s==16){
        float band=s==0?-.384:s==18?.133:s==12?-.092:s==13?-.209:-.134;
        float veil=bell((a.y-band)*8.8)*ramp(-.51,.71,fb(float2(5.,22.)*a-t*.04,4));
        c=mix(c,float3(.832,.857,.916),veil*(s==18?.52:s==13?.34:s==16?.229:.144));
    }
    return c;
}
kernel void expose(texture2d<float,access::read> frame [[texture(0)]],device uchar4 *out [[buffer(1)]],constant P& p [[buffer(0)]],uint2 ij [[thread_position_in_grid]]){
    float2 q=((float2(ij)+.5)/float2(p.W,p.H)-.5)*float2(ar,-1);
    float3 c=frame.read(ij).rgb;
    int2 pos=int2(ij),hi=int2(p.W-1,p.H-1);
    int2 axis=int2(round(q*1.2));
    float3 bloom=0.,small=0.;
    for(int j=0;j<8;j++){
        float v=j*.78539816;
        int2 step=int2(round(float2(cos(v),sin(v))));
        float3 a=frame.read(uint2(clamp(pos+step,int2(0),hi))).rgb;
        float3 b=frame.read(uint2(clamp(pos+step*(3+j%3),int2(0),hi))).rgb;
        small+=a*.125;
        bloom+=max(0.,b-.712)*.125;
    }
    c=mix(c,small,.196);
    c.r=mix(c.r,frame.read(uint2(clamp(pos+axis,int2(0),hi))).r,.202);
    c.b=mix(c.b,frame.read(uint2(clamp(pos-axis,int2(0),hi))).b,.18);
    c+=bloom*.135;
    c=mix(c,float3(.079,.093,.127),.031);
    c=atmosphere(c,q,p);
    if(p.shot==0)c=mix(c,float3(.042,.057,.095),bird(q,p));
    float d=rand2(int2(ij)+p.frame*157)-.5;
    c=c*(1-.047*dot(q,q))+d*.009;
    out[ij.y*uint(p.W)+ij.x]=uchar4(float4(saturate(c)*255.f+.5,255.f));
}
