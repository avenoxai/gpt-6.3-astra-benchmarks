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
float3 archive(texture2d<float> pic,texture2d<float> tv,float4 m,float2 p,float4 T,float fx,float noise){
 float t=T.x,d=T.y,u=T.z,fr=floor(t*30.);
 float zm=fr<26.?810.-u*95.:(fx==1?615.-55.*u:(fx==2?762.:(fx==3?738.-100.*u-115.*pow(u,8.):702.+76.*u)));
 float2 panel=p*zm+float2(521.,616.+zm*.117);
 float2 q=(panel-float2(521,616))/float2(674.,512.);
 q*=1.+.248*q.yx*q.yx;
 float edge=mask(q,float2(.496,.492),.056);
 float3 base=tv.sample(S,panel/float2(1051,1497)).rgb;
 float2 xy=(m.xy+q*m.zw)/float2(1280.,720.);
 float band=fract((q.y+.7)-t*.47);
 float tear=smoothstep(.979,1.,sin(q.y*15.+floor(t*11.)))*smoothstep(.1,.3,abs(q.y+.213))*(.0018+.017*exp(-d*30.));
 xy.x+=.00054*(h(fr)-.5)+.00049*(h(floor(q.y*278.)+fr)-.5)+tear;
 float3 a=pic.sample(S,xy).rgb;
 a.r=pic.sample(S,xy-float2(.0015+tear*.042,0)).r;
 a.b=pic.sample(S,xy+float2(.00185,0)).b;
 float3 low=key(pic,xy,.00475,float2(.005,.002));a+=.83*(a-low);float grey=lum(a);a=mix(grey*float3(.94,1.,1.04),a,.54);
 a=pow(saturate(a*1.21-.084),float3(.885));
 a*=1.+.045*cos(q.y*1298.)+.079*exp(-pow((band-.5)*24.,2.));
 a*=1.057-.74*dot(q,q);
 a+=noise*.048+.06*base;
 float power=smoothstep(0.,.102,t);
 if(fx==3||fx==4)power*=smoothstep(.007,.100,T.w);
 float off=abs(q.y)-(.004+power*.50);
 float on=1.-smoothstep(-.008,.012,off);
 a=mix(base*.44,a,on)+float3(.55,.83,1.)*2.13*exp(-abs(q.y)*118.)*(1.-power);
 float3 col=mix(base,a,1.-smoothstep(-.0017,.0022,edge));
 col+=float3(.65,.83,1.)*(.155*spot(q+float2(.32,.417),.24)+.07*exp(-abs(edge)*17.))*power;
 col*=1.-.58*dot(p,p);return col;
}
kernel void pre(texture2d<float> pic[[texture(0)]],texture2d<float> tube[[texture(1)]],texture2d<float> paper[[texture(2)]],texture2d<float> mark[[texture(3)]],texture2d<float,access::write> dest[[texture(4)]],texture2d<float> ms[[texture(5)]],constant float4* U[[buffer(0)]],uint2 gid[[thread_position_in_grid]]){
 float t=U[0].x,d=U[0].y,u=U[0].z,left=U[0].w,phase=U[1].y,fx=U[1].z,fr=U[1].w;
 int mode=int(U[1].x);float4 m=U[2];
 float2 wh=float2(dest.get_width(),dest.get_height()),sz=float2(pic.get_width(),pic.get_height());
 float2 uv=(float2(gid)+.5)/wh,p=(uv-.5)*ratio;
 float grain=hash(floor(uv*float2(928.,1650.))+fmod(fr*13.,711.))-.5;
 float kick=exp(-d*16.),slide=pow(1.-u,3.),end=pow(u,6.);
 float3 c=ink;
 if(mode==0)c=archive(pic,tube,m,p,U[0],fx,grain);
 else if(mode==1){
    float z=m.z/(t>13.?.82:(t>11.?.573:.621))*(1.+.047*slide-.016*u);
    float2 w=R(p,fx*.01745); w.x*=1.+.039*dot(w,w); w.y+=.037*w.x*w.x;
    float2 xy=(m.xy+w*z)/sz;
    float blur=.0001+(.0024*smoothstep(.11,.69,abs(w.y))+.00042*dot(w,w))*(z/545.);
    float val=key(pic,xy,blur,float2(.0006,0)*slide).r;
    float2 box=float2(.544*m.z,.55*m.w);
    float2 b=w*z;
    b.y+=sin(b.x*.064+phase)*.72+grain*.41;
    b.x+=sin(b.y*.21+phase)*1.42+grain*1.8;
    float marker=1.-smoothstep(-1.2,1.,mask(b,box,.55));
    if(t<1.06)marker*=1.-smoothstep(.0,.044,w.x+.396-6.2*d);
    float texture=(paper.sample(A,uv*float2(.9,1.55)+float2(h(phase),h(phase+3.))).r-.76)*.38;
    float3 paperC=mix(float3(.72,.59,.439),float3(1.,.936,.801),spot(p,.58))*(.93+.065*h(phase)+texture);
    float3 hi=(t<5.||t>13.?float3(1.,.801,.025):float3(1.,.456,.133))+grain*.032;
    c=mix(ink,mix(paperC,hi,marker),smoothstep(.07,.96,val));
    c*=.55+.49*spot(p,.66);
 }else if(mode==2||mode==9){
    float2 xy=(m.xy+float2(m.w*u,0)+p*m.z)/sz;
    float3 a=pic.sample(S,xy).rgb;
    float y=lum(a),l=sat((y-.127)*1.372);
    float contour=y-lum(key(pic,xy,.0031,float2(.002,0)));
    l=sat((y-.075)*1.121+contour*.5);
    float3 mono=mix(float3(.009,.014,.024),float3(1.11,.974,.79),sat(l+contour*.72));
    c=mix(mono,a,.105);
    if(mode==2&&fx!=1){
      
      float3 soft=key(pic,xy,.004,float2(.007,.003));
      float skin=smoothstep(.014,.052,soft.r-soft.g);
      float board=smoothstep(.662,.839,lum(soft)*.34+y*.66+.37*(a.b-a.r)-.58*abs(a.r-a.b))*(1.-skin);
      c=pow(c,float3(1.115))*.947;
      if(t<6.04)board*=smoothstep(.06,.125,length((uv-float2(.565,.411))*float2(1.,1.37)));
      
      float2 q=R(p,.22*sin(phase*.3));
      float2 paperpos=float2(.44,.57)+q*float2(.56,.442)+float2(.05*t,.022*t);
      float page=ms.sample(A,paperpos).r;
      float eq=1.-smoothstep(.31,.79,page);
      float3 light=float3(.069,.095,.114)+float3(.61,.69,.68)*eq*.63+.12*spot(p-float2(-.18,-.34),.369);
      c=mix(c,light,board);
      c+=float3(1.,.437,.137)*.23*spot(p-float2(.28,-.41),.31);
    }
    if(fx==1||mode==9){
      float v=(sin(p.x*587.+p.y*444.)+cos(p.y*587.-p.x*444.))*.5;
      float w=smoothstep(.18,.735,l+v*.209);
      c=mix(ink,float3(1.15,.125,.026),w);c=mix(c,cream,smoothstep(.62,.96,l+.13*v));
    }
    c*=.77+.31*spot(p+float2(.0,.18),.67);
    c+=float3(.98,.163,.015)*(.36*spot(p+float2(.56,.313),.262)+.30*spot(p-float2(.55,-.69),.37));
 }else if(mode==3){
    float scale=1.-.61*kick-.036*u-.19*end;
    float2 pt=float2(.5,.773);
    float2 a=pt+(uv-pt)*scale;
    a.x+=.017*kick*sin(fr*2.);
    c=pic.sample(S,a).rgb;
    c+=float3(1.,.48,.11)*exp(-abs(p.x)*96.)*(1.-smoothstep(.672,.754,uv.y))*(.31+.09*sin(44.*d));
    c+=float3(1.2,.669,.1)*spot((p-float2(0,.373))*float2(.3,6.),.163)*kick;
 }else if(mode==4){
    float2 q=R(p,(m.w+u*4.)*.01745);
    float2 xy=(m.xy+(q+float2(.012*u,.094*u))*m.z*(1.-.118*u+.17*slide))/sz;
    float y=key(pic,xy,.00031*dot(p,p),float2(.0,.0026)*slide).r;
    c=ink+float3(1.,.792,.475)*smoothstep(.265,.961,y)*(.896-.27*(1.-spot(p,.435)));
    float fold=uv.x-1.48+2.*u+.17*p.y+.064*sin(p.y*3.);
    c*=1.-.68*exp(-abs(fold)*10.);
    c+=cream*exp(-abs(fold-.039)*46.)*.713;
    c+=float3(.9,.51,.24)*(.16*spot(p+float2(.49,.35),.187));
 }else if(mode==5){
    float sc=fx==3?.97-.39*kick-.10*u: .968-.17*u-.14*end;
    float2 a=.5+R(p,fx==1?.4*u-.25:(fx==3?-.14*kick:0.))*sc/ratio;
    float2 cell=float2(fmod(fx,2.f),floor(fx/2.));
    c=pic.sample(S,(cell+clamp(a,.018,.983))*.5).rgb;
    c+=float3(1.,.48,.16)*spot(p,.19)*(.63*kick);
 }else if(mode==6){
    float2 a=uv;
    if(t>=10.6&&t<11.2)a=.5+(uv-.5)*(.961-.421*end);
    c=pic.sample(S,a).rgb;
    c=pow(saturate(c*1.05-.021),float3(1.08));
 }else if(mode==7){
    c=pic.sample(S,uv).rgb;
 }else if(mode==8){
    float k=smoothstep(.0,.124,d);
    float2 q=p+float2(0,t<19.?.117:0.);
    c=float3(.59,.836,1.)*(spot(q*float2(1.,68.),.45*(1.02-k))*1.5+spot(q,.039)*(1.-k));
 }else if(mode==10){
    float2 a=float2(.50,.51)+(uv-.5)*(.94-.52*kick-.28*end);
    c=pic.sample(S,a).rgb;
 }else if(mode==11){
    float glitch=step(.88,h(floor(uv.y*34.)+fr*4.));
    float2 q=R(p,m.w*.01745);
    q.x+=glitch*(h(fr)-.5)*.414;
    float2 xy=(m.xy+(q+float2(.07*u,.225*u))*m.z*(1.+slide*.19))/sz;
    c=key(pic,xy,.00035,sin(float2(phase,0.))*slide*.015)*1.83;
    c+=float3(1.,.32,.18)*(glitch*.108+.105*spot(p,.468));
    c*=.907+.098*cos(uv.y*2100.);
 }
 dest.write(float4(max(c,0.),1.),gid);
}
struct VOut{float4 position[[position]];float2 uv;float4 c;float kind;float id;};
constant float2 quadVerts[6]={float2(-1,-1),float2(1,-1),float2(1,1),float2(-1,-1),float2(1,1),float2(-1,1)};
vertex VOut debrisVertex(uint vid[[vertex_id]], constant float4* U[[buffer(0)]]){
 float t=U[0].x,d=U[0].y; int md=int(U[1].x);
 int j=int(vid/6); float id=j+1.;
 float2 pt=quadVerts[vid%6];
 VOut o;o.position=float4(-4,0,0,1);o.uv=pt;o.c=0.;o.kind=0;o.id=id;
 float a=h(id*2.19),b=h(id+195.2),k=h(id*.659+71.28),v=h(id+715.),m=h(id*1.15-3.),l=h(id*1.066);
 float2 xy;
 if(md==8||md==1||md==4)return o;
 if(j<710){
   bool glass=j<184;
   if(md!=3&&!(md==5&&U[1].z>=2.)&&md!=10)return o;
   if(glass&&d>.42)return o;
   float e=d+(md==5?.12:0.);
   float3 org;
   float2 local=pt;
   if(glass){
     float az=6.283*a;
     float r=.064+.315*b+(.56+v)*e;
     org=float3(cos(az)*r,sin(az)*r+.85*e*e-.109,1.031-e*(1.+1.79*k));
     local.x*=.14+.86*(1.-pt.y)*.5;
   }else{
     float az=a*6.283+e*(.66+1.45*v);
     float r=.152+.949*k+.262*e;
     org=float3(cos(az)*r,(b-.5)*3.14+.38-.72*e-.52*e*e,sin(az)*r+1.56-e*1.65);
   }
   if(org.z<.116)return o;
   float size=glass?.017+.071*b*b:.012+.042*m*m;
   float3 loc=float3(local*size*float2(.685,1.),0.);
   float roll=6.28*v+e*(3.+5.*m),yaw=11.*k+e*(l-.5)*19.,pit=6.28*b+e*(v-.5)*12.;
   loc.yz=R(loc.yz,yaw); loc.xz=R(loc.xz,pit);loc.xy=R(loc.xy,roll);
   float3 pos=org+loc;
   if(pos.z<=.046)return o;
   xy=pos.xy/pos.z;
   float norm=abs(cos(yaw)*cos(pit)),spec=pow(norm,12.);
   float alpha=smoothstep(.083,.235,org.z);
   if(!glass)alpha*=md==3?.93:.27;else alpha*=.76;
   if(md==3)alpha*=smoothstep(.026,.11,length((xy-float2(0,.471))*float2(1.,.58)));
   float3 tint=glass?mix(float3(.027,.046,.067),float3(1.62,1.28,1.02),spec):float3(1.23,.814,.476)*(.21+norm*.71+.49*spec);
   if(md==10)tint=tint.bgr;
   o.c=float4(tint,alpha);o.kind=glass?2:1;
 }else{
   bool tv=md==0,tail=t>17.59;
   if(tv&&j>1175)return o;
   float event=t<5.60?4.8:(t<6.40?5.6:(t<8.?6.4:(t<9.6?8.:(t<11.2?9.6:(t<12.8?11.2:(t<14.4?12.8:(t<16.44?14.4:17.6)))))));
   float elapsed=max(0.f,t-event);
   float2 center=float2(0.,md==3?.343:(tail?-.198:0.));
   float angle=a*6.283;
   float2 dir=float2(cos(angle),sin(angle));
   float rad=.024+l*l*.96;
   float2 origin;
   float size=.00067+.0029*pow(k,5.);
   float value=v;
   if(tv){
     origin=fract(float2(a,k)+t*float2(.006+.023*b,-.013*l))-.5;
     origin*=ratio;size*=1.6;value*=.41;
     xy=origin+pt*size;
   }else if(tail){
     float tailHit=max(0.f,elapsed-1.51);
     float r=.445+.41*b*b+.074*elapsed*(.2+k)+tailHit*(.23+1.46*b);
     origin=center+dir*r;
     xy=origin+R(pt*size*float2(1.+8.*tailHit,1.+v*2.),angle+elapsed*1.15*(1.-sat(tailHit*5.)));
     value*=.21+.76*pow(abs(cos(v*9.+elapsed*3.)),6.);
   }else{
     float e=elapsed*(.17+b*1.75);
     rad+=.61*e+.27*e*e;
     origin=center+dir*rad+float2(.075*e*v,.099*e*e);
     xy=origin+R(pt*size*float2(1.+(9.*m+4.)*exp(-elapsed*4.),1.),angle);
     value*=md==2||md==7?.39:1.;
   }
   float3 color=tv?float3(.77,.88,1.):float3(2.15,1.43,.652);
   o.kind=3;o.c=float4(color,value);
 }
 o.position=float4(xy*float2(2.,-1.125),0.,1.);
 return o;
}
fragment float4 debrisFrag(VOut in[[stage_in]], texture2d<float> paper[[texture(0)]],constant float4 *U[[buffer(0)]]){
 float4 c=in.c;
 if(in.kind>2.5)c.a*=1.-smoothstep(.12,1.,dot(in.uv,in.uv));
 else{
   float r=max(abs(in.uv.x),abs(in.uv.y));
   if(in.kind>1.5)c.rgb+=float3(.95,.803,.58)*smoothstep(.872,1.,r);
   else{
    float2 st=in.uv*.412+.5;
    float val=paper.sample(S,st).r;
    c.rgb*=.23+val*.86;
    c.rgb+=.204*smoothstep(.89,.998,r);
   }
 }
 return c;
}
float value1(float x){
 float a=floor(x),b=fract(x);
 return mix(h(a),h(a+1.),b*b*(3.-2.*b));
}
float edgeGrain(float y){
 return .048*(value1(y*17.+42.)-.5)+.026*(value1(y*62.+91.)-.5)+.010*(value1(y*180.+36.)-.5)+.007*(value1(y*567.+43.)-.5);
}
float3 bridge(float3 c,float2 p,constant float4* U){
 float t=U[0].x,d=U[0].y,u=U[0].z;
 if(t<5.){
  float z=smoothstep(.34,1.,u);
  float e=length(p*float2(1.,.052));
  c+=float3(1.96,1.02,.351)*z*exp(-abs(p.x)*320.-abs(p.y)*6.*(1.01-z));
  c+=float3(1.08,.49,.078)*z*exp(-e*55.)*.44;
 }else if(t<18.){
  float r=length(p+float2(.022,.196));
  float ang=atan2(p.x+.022,-p.y-.196);
  float a=abs(r-.458);
  float y=smoothstep(.095,.95,u);
  c+=float3(1.92,1.16,.48)*(.51*exp(-a*501.)+.14*exp(-a*91.))*exp(-abs(ang)*.519)*y;
  c+=float3(.89,.45,.254)*.77*spot(p+float2(.022,.654),.047)*y;
 }
 return c;
}
float3 snow(float2 uv,float frame){
 float h1=hash(float2(floor(uv.y*367.),frame));
 float x=hash(floor(uv*float2(556,795))+frame*5.8);
 return float3(.86,.94,1.)*abs((x-.41)*1.34+.13*h1);
}
float3 rip(float3 now,float3 prev,float2 p,float fractal,float u,float noise,bool burnt){
 float2 n=R(p,fractal*.236);
 float edge=edgeGrain(n.y+.229*fractal);
 float r=n.x+.8-1.6*(1.-pow(1.-u,1.41))+edge;
 if(fractal<0.)r=-n.x+.8-1.6*(1.-pow(1.-u,1.41))+edge;
 float fine=r+.0011*noise;
 float width=.014+.024*value1(n.y*35.81+134.3)+.008*noise;
 float shadow=exp(-abs(r+.003)*23.);
 float3 c=mix(now*(1.-.67*shadow),prev,smoothstep(-.001,.001,fine));
 float fibers=1.-smoothstep(width,width+.003,abs(fine-.007));
 float3 paper=mix(cream,float3(1.3,.731,.345),sat((r+.01)*25.));
 c=mix(c,paper*(.88+noise*.36),fibers);
 if(burnt)c+=float3(1.61,.317,.04)*(.84*exp(-abs(fine)*42.)+.27*exp(-abs(fine)*11.));
 return c;
}

kernel void post(texture2d<float> image[[texture(0)]],texture2d<float> txt[[texture(1)]],texture2d<float,access::write> dest[[texture(2)]],texture2d<float> mark[[texture(3)]],texture2d<float> before[[texture(4)]],texture2d<float> dial[[texture(5)]],texture2d<float> zeta[[texture(6)]],texture2d<float> penline[[texture(7)]],texture2d<float> sheet[[texture(8)]],constant float* bands[[buffer(1)]],constant float4* U[[buffer(0)]],uint2 gid[[thread_position_in_grid]]){
 float t=U[0].x,d=U[0].y,u=U[0].z,left=U[0].w,phase=U[1].y,fx=U[1].z,fr=U[1].w;
 int md=int(U[1].x);
 float2 wh=float2(dest.get_width(),dest.get_height()),uv=(float2(gid)+.5)/wh,p=(uv-.5)*ratio;
 float noise=fract(52.982*fract(dot(float2(gid)+float2(1.,-.6)*fmod(17.*fr,271.),float2(.06711056,.00583715))))-.5;
 float impact=exp(-d*19.),outro=exp(-left*25.);
 float beatNumber=U[4].y;
 float beat=exp(-fract(beatNumber+.0155)*8.8);
 float halfBeat=exp(-fract(beatNumber*2.+.031)*7.);
 float slice=exp(-fract(beatNumber*4.+.062)*4.);
 float syncPulse=beat+.57*halfBeat+.16*slice;
 bool peak=t>=4.8&&t<16.44;
 float radial=(md==3||md==5||md==6||md==10)?impact*.177+outro*.19:0.;
 float slide=(md==2||md==11)?.066*impact+.051*outro:0.;
 if(md==1)slide=.009*impact;
 if(peak&&(md==3||md==6||md==10||md==5)) radial+=.051*syncPulse;
 if(peak&&md==2) slide+=.016*halfBeat;
 float2 dir=(uv-.5)*radial+float2(slide*(fmod(phase,2.)-.5)*2.,slide*.225);
 if(md==3)dir.y-=.034*impact;
 float ca=(md==0?.0013:.00053)+(peak&&md!=7?.0057*impact+.0024*syncPulse:0.);
 float2 fringe=(uv-.5)*float2(1.,.66)*ca;
 float3 c=0.;
 float denom=0.;
 for(int n=0;n<9;n++){
    float i=(n+noise*.45)/8.,w=1.21-i*.83;
    float2 a=uv+dir*i;
    c+=w*float3(image.sample(S,a+fringe).r,image.sample(S,a).g,image.sample(S,a-fringe).b);
    denom+=w;
 }
 c/=denom;
 float3 glow=0.;
 if(md!=8&&md!=1){
    for(int n=0;n<12;n++){
     float r=2.399963*float(n);
     float2 off=float2(cos(r),sin(r))*(.003+float(n*n)*.00031);
     glow+=max(image.sample(S,uv+off/ratio).rgb-.64,0.);
    }
    c+=glow*float3(.04,.021,.015);
 }
 if(peak&&md!=1){
    float vig=sat(1.023-.32*dot(p,p)-.09*pow(abs(p.x)*2.,4.));
    c*=vig*(1.+.086*beat+.075*impact);
    float dist=p.y+.76-pow(1.-impact,.56)*1.59;
    c+=float3(1.,.53,.145)*exp(-abs(dist)*52.)*impact*.5;
    c+=float3(1.,.35,.065)*spot(p-float2(.45*cos(phase),-.21),.38)*impact*.45;
 }
 if(peak&&md!=1&&md!=4){
    float ran=h(floor(beatNumber*2.0+.031)+41.);
    float2 side=float2((ran>.5?1.:-1.)*.53,.62*sin(beatNumber*2.76));
    float3 warmth=ran>.45?float3(1.1,.223,.061):float3(.89,.475,.15);
    c+=warmth*(.34*spot(p-side,.293)*syncPulse+.09*spot(p+side,.331)*beat);
    if((beatNumber>1.83&&beatNumber<3.05)||(beatNumber>15.86&&beatNumber<21.65)){
       float2 ray=R(p,.38*(ran-.5));
       float leak=exp(-abs(ray.x+(ran>.5?1.:-1.)*(.59-.68*halfBeat))*46.);
       c+=warmth*leak*halfBeat*.53;
       float gate=step(.72,h(floor(uv.y*22.)+floor(beatNumber*2.+.031)*101.));
       if(md==11||md==6)c.r+=gate*halfBeat*.125;
    }
 }
 if(t>=17.6&&md==7){
    float a=-2.76+1.03*d;
    float2 q=p-float2(.48*cos(a)-.022,.451*sin(a)-.198);
    c+=float3(1.39,.767,.261)*(.68*spot(q,.074)+.3*spot(q*float2(.48,12.),.157)+.15*spot(q,.259));
    c+=cream*.072*exp(-d*9.);
    float2 e=p+float2(.021,.196);
    float r=length(e),theta=atan2(e.x,-e.y);
    float r0=.448+.013*pow(sin(theta),2.);
    float arc=exp(-abs(r-r0)*218.);
    float limb=exp(-abs(r-r0)*18.);
    float flare=exp(-d*4.5)+.65*beat+.29*halfBeat;
    float sparkle=pow(abs(sin(theta*159.+d*2.7)*cos(theta*57.-d*1.9)),3.);
    float l=smoothstep(.414,.452,r)*(1.-smoothstep(.177,.32,e.y));
    c+=float3(1.55,.798,.216)*((arc*.42+limb*.18)*(.45+flare)+sparkle*limb*(.42+1.7*flare))*l;
    float ring=length(e)-.45-1.1*d;
    c+=float3(1.,.624,.25)*.57*exp(-abs(ring)*142.-d*6.)*l;
    c+=float3(1.2,.611,.136)*spot(float2((e.x+.19)*.18,(e.y+.412)*6.),.088)*flare*.67;
 }
 if(t>=15.2&&t<16.44){
    float dframe=p.y-.44*exp(-d*62.);
    float2 film=float2(abs(p.x)-.477,fract(dframe*12.)/12.-.0417);
    float holes=1.-smoothstep(.0,.0013,mask(film,float2(.011,.017),.004));
    float margin=smoothstep(.45,.454,abs(p.x));
    c=mix(c,float3(.028,.017,.012)+.067*noise,margin);
    c+=cream*holes*.81;
    c+=float3(.81,.076,.017)*exp(-abs(p.x-.45)*78.)*.54;
    c+=float3(.91,.144,.028)*spot(p-float2(-.483,.08),.47)*impact;
    float lineY=1.-smoothstep(.0,.034,abs(p.y-(1.19-2.7*exp(-d*33.))));
    c=mix(c,ink,lineY*.8);
 }
 if(md==8){dest.write(float4(bridge(c,p,U),1.),gid);return;}
 float tm=U[4].x;
 int start=int(U[4].z),kfr=int(U[4].w);
 float elapsed=U[4].w/60.;
 if(md==0){
    float z=(1.-smoothstep(.0,.145,d))*(t>1.89&&t<2.48?.4:.83);
    if(t<.82)z*=smoothstep(.04,.11,t);
    float band=abs(uv.y-.13-.58*fract(8.*d));
    float e=(.21+.58*exp(-band*24.))*z;
    float x=h(floor(uv.y*44.)+fr*9.)-.5;
    float2 alt=uv+float2(x*z*.125,0.);
    float3 q=image.sample(S,alt).rgb;
    float amount=smoothstep(.07,.23,uv.y)*(1.-smoothstep(.66,.86,uv.y));
    float3 ghost=float3(q.r,c.g,image.sample(S,alt-float2(.018,0)).b);
    c=mix(c,ghost,amount*z*.8);
    c=mix(c,snow(uv,fr),e*amount);
    c+=float3(.22,.38,.59)*exp(-band*206.)*z;
 }
 if(md==1&&t<2.){
    float2 v=R(p,-.058);
    float w=(v.x+.38)/.76;
    float y=v.y-.117+.034*(1.-v.x*v.x*7.)+.0018*noise;
    float reveal=1.-smoothstep((t-1.07)*2.91,(t-1.07)*2.91+.04,w);
    float width=.0038*sat(sin(3.14159*sat(w)))+noise*.002;
    float alpha=1.-smoothstep(width,width+.0017,abs(y));
    c=mix(c,float3(.858,.082,.014),alpha*reveal*sat(24.*min(w,1.-w)));
 }
 if(t>=2.49&&t<3.03){
    float a=(t-2.49)/.54;
    float2 pt=R(p,(1.-a)*.25-.048)/ratio*(1.28-.669*a)+.5;
    float4 markZ=zeta.sample(Z,pt);
    float3 zc=markZ.rgb;
    float split=abs(p.x+.12*p.y+edgeGrain(p.y)-.265*cos(4.68*a));
    c*=.82;
    c=mix(c,mix(cream,zc,.31),markZ.a*smoothstep(.36,.74,zc.r)*.91);
    c+=float3(1.,.477,.096)*exp(-split*48.)*.71;
    c+=float3(.31,.075,.027)*spot(p-float2(.39,-.08),.41);
 }
 if(md==5&&fx==1.){
    float2 v=R(p,-1.3*d+1.22*pow(u,4.));
    float4 tick=dial.sample(Z,v/ratio*.856+.5);
    c+=float3(.92,.772,.48)*tick.a*.79;
 }
 if(t>=8.&&t<8.82){
    float y=p.y-(t-8.092)*6.4;
    float onset=smoothstep(-.07,.19,-y)*(1.-smoothstep(.28,.82,t-8.));
    float xc=abs(p.x+noise*.001);
    c+=float3(1.,.658,.37)*onset*(.72*exp(-xc*192.)+.23*exp(-xc*31.));
    c+=float3(1.14,.64,.237)*spot(float2(p.x,y*7.),.3)*.77;
 }
 if(t>=9.18&&t<11.2){
    float power=smoothstep(9.18,9.79,t)*(1.-smoothstep(10.985,11.2,t));
    float2 center=float2(0.,.001);
    float2 q=p-center;
    float rot=(t-9.18)*.589+.151*(1.-beat);
    float sc=.82+.25*smoothstep(9.7,10.7,t)-.11*exp(-abs(t-10.6)*14.);
    float2 a=R(q,rot)/ratio*sc+.5;
    float4 tick=dial.sample(Z,a);
    c+=tick.rgb*tick.a*(.26+.33*beat+.14*halfBeat)*power;
    float r=length(q);
    float2 s=R(q,-4.46*t);
    float gl=exp(-abs(s.x)*527.)*smoothstep(-.51,-.48,s.y)*(1.-smoothstep(-.38,-.363,s.y));
    c+=float3(1.46,.719,.22)*gl*power;
    float sweep=exp(-abs(r-.281-.29*(1.-beat))*310.);
    c+=float3(.84,.65,.46)*sweep*beat*power;
 }
 if(start==807&&kfr>=11&&kfr<49){
    float boxTime=float(kfr-11)/38.;
    float pulse=smoothstep(.0,.17,boxTime)*(1.-smoothstep(.82,1.,boxTime));
    float2 q=R(p,.105-.152*boxTime);
    q.y-=(1.-pulse)*.38*(boxTime<.5?1.:-1.);
    float sc=1.07-.065*boxTime+.135*(1.-pulse);
    q*=sc;
    float edge=abs(q.y)-.103-edgeGrain(q.x+step(.0,q.y)*8.9)*.417;
    float2 xy=(float2(2010,565)+q*552.)/float2(3400.,4400.);
    float v=sheet.sample(S,xy).r;
    float marker=(1.-smoothstep(.051,.056,abs(q.y+noise*.003)))*(1.-smoothstep(.417,.426,abs(q.x+noise*.006)));
    marker*=1.-smoothstep(.0,.015,q.x+.44-boxTime*3.35);
    float3 col=mix(ink,mix(float3(.95,.877,.726),float3(1.,.75,.027),marker),v);
    float border=smoothstep(.0,.006,edge);
    c*=1.-.48*exp(-abs(edge-.012)*21.)*pulse;
    c=mix(c,col+noise*.04,(1.-border)*pulse);
    float2 qq=q;qq.x*=.993;
    float2 norm=qq/float2(.451,.083);
    float ang=atan2(norm.y,norm.x);
    float rad=length(norm)-1.+.019*sin(ang*4.)+.016*noise;
    float progress=fract(.5+ang/6.283);
    float ring=1.-smoothstep(.018,.04,abs(rad));
    float s2=smoothstep(progress-.024,progress+.021,(boxTime-.28)*2.7);
    c=mix(c,float3(.92,.062,.014),ring*s2*pulse);
 }
 if(md==1&&t>13.8){
    float a=sat(d*4.69);
    float2 q=R(p,-.037);q.y+=.004;
    float2 norm=q/float2(.451,.105);
    float ang=atan2(norm.y,norm.x);
    float rad=length(norm)-1.+.01*sin(ang*4.)+.009*noise;
    float progress=fract(.5+ang/6.283);
    float ring=1.-smoothstep(.015,.032,abs(rad));
    float s=smoothstep(progress-.024,progress+.021,a);
    c=mix(c,float3(.87,.047,.012),ring*s);
 }

 if(U[3].z>.5){
    float age=U[3].x,rem=U[3].y;
    float slam=exp(-age*24.);
    float2 center=float2(.5,t>4.83&&t<5.55?.233:(t>12.6&&t<14.39?.5:.738));
    float2 a=uv;
    if(t>=4.75&&t<16.22) {
      a=center+(uv-center)*(1.-slam*.212+.018*age);
      a.y-=.023*slam;
    }else if(t>17.55){
      a=center+(uv-center)*(.939+.067*exp(-age*.6));
      a.y-=.017*exp(-age*16.);
    }else a.y-=.011*slam;
    float4 label=txt.sample(Z,a);
    float fade=smoothstep(-.014,.049,age)*smoothstep(-.02,.039,rem);
    if(t>=17.6){
      float wipe=1.-smoothstep(.0,.17,a.x-age*4.45+.052+.017*noise);
      fade=smoothstep(-.01,.122,age);
      label.rgb*=mix(1.,wipe,smoothstep(.3,.83,label.r));
      label.a*=mix(1.,wipe,smoothstep(.3,.83,txt.sample(Z,a).r));
      float gold=a.x-.17-1.62*age;
      label.rgb*=1.+float3(.49,.16,-.22)*exp(-abs(gold)*11.);
    }
    c=c*(1.-label.a*fade)+label.rgb*label.a*fade;
    if(t>=12.799&&t<14.20){
      float2 st=(a-float2(.5,.472))/float2(.72,.0885)+.5;
      float4 logo=mark.sample(Z,st);
      c=c*(1.-logo.a*fade)+logo.rgb*logo.a*fade;
    }
 }
  
 if(md==0&&fx!=2&&d>.031){
   float off=t>16.?.668:(t>3.?.657:(t>1.7?.695:.649));
   float x=sat((p.x+.214)/.428)*125.999;
   int i=int(floor(x));
   float v=mix(bands[128+i],bands[129+i],fract(x))*.012;
   float probe=abs(uv.y-off-.62*v*sin(x*.87));
   float shape=(1.-smoothstep(.00023,.00145,probe))*(1.-smoothstep(.157,.212,abs(p.x)));
   c+=float3(1.,.737,.341)*shape*(.29+min(v*56.,.51))*smoothstep(.03,.12,d)*smoothstep(.067,.155,left);
 }
 if(t>=17.6&&md==7){
    float2 a=p+float2(.022,.196);
    float ang=atan2(a.x,-a.y);
    float meter=(ang+1.62)/3.24;
    float active=smoothstep(.0,.16,meter)*(1.-smoothstep(.84,1.,meter));
    float q0=clamp(meter,0.,1.)*125.999;
    int bi=int(q0);
    float amp=mix(bands[bi],bands[bi+1],fract(q0));
    float e=length(a)-.449-.013*pow(sin(ang),2.);
    float extent=.018+.136*amp+bands[256]*.025;
    float postmark=exp(-abs(fract(meter*184.)-.5)*10.);
    float glowmark=exp(-abs(e-extent)*396.);
    float corona=exp(-abs(e)*23.)*smoothstep(.0,.015,e)*(1.-smoothstep(extent-.016,extent,e));
    c+=float3(1.46,.871,.301)*(corona*postmark*1.48+glowmark*.33)*active;
 }
 if(md==6&&t>=8.30&&t<11.20){
   float2 a=p-float2(0.,-.046);
   float r=length(a);
   float theta=atan2(a.x,-a.y);
   int sbin=int(sat(abs(theta)/3.142)*126.);
   float amp=bands[sbin];
   float glow=exp(-abs(r-(.37+.057*amp))*88.);
   float mark=exp(-abs(fract(93.*theta)-.5)*9.);
   c+=float3(.9,.648,.282)*(.21+.37*bands[256])*mark*glow;
 }
 if(start==52||start==113||start==149||start==333||start==382||start==717){
    float frames=(start==52||start==113||start==333||start==382)?7.:4.;
    if(kfr<frames){
      float s=(kfr+.85)/frames;
      float3 alt=before.sample(S,uv).rgb;
      float signDir=(start==52||start==149||start==382)?1.:-1.;
      c=rip(c,alt,p,signDir,s,noise,start==382||start==333);
    }
 }
 if(start==182||start==203||start==1004){
    float delta=exp(-elapsed*28.);
    if(kfr<7){
      float2 st=uv;float rand=h(floor(23.*uv.y)+fr*3.);
      st.x-=.24*delta*(rand-.5);
      float3 alt=before.sample(S,st).rgb;
      float line=step(.76-delta*.42,rand);
      c=mix(c,alt,line*min(1.,delta*1.49));
      c+=float3(.63,.65,.73)*line*delta*(noise+.46)*.67;
    }
 }
 if(start==423||start==431||start==545||start==578||start==635||start==676||start==480||start==496){
   if(kfr<7){
     float2 pos=p-(start==423?float2(0.,-.537):(start==480?float2(0.,.045):float2(0.)));
     float s=(kfr+.78)*.158;
     float radius=length(pos);
     float r=radius-1.06*s;
     float3 alt=before.sample(S,uv).rgb;
     float cut=smoothstep(-.054,.029,r);
     float band=(.57*exp(-abs(r)*53.)+.23*exp(-abs(r)*13.));
     c=mix(c,alt,cut*.86*sat(1.15-s));
     c+=float3(.96,.58,.215)*band*(1.05-s);
   }
 }
 if(start==693||start==766||start==807||start==873){
   if(kfr<5){
    float s=sat((kfr+.55)/4.5);
    float2 pos=p;
    float3 a=before.sample(S,uv).rgb;
    float exposure=lum(a)*.38;
    float edge=abs(pos.y-.133*pos.x)-s*1.43+.216-.24*exposure+noise*.034;
    c=mix(c,a,smoothstep(.004,.047,edge)*.85);
    c+=float3(1.,.47,.133)*(exp(-abs(edge)*51.)*.79+.14*exp(-abs(edge)*7.));
   }
 }
 if(tm>=15.36&&tm<16.727){
    float s=sat((kfr+.65)/4.38);
    float y=uv.y-.039*p.x;
    if(kfr<4&&(start==922||start==946||start==959||start==971||start==987)){
       float gap=y-pow(s,.81)*1.12;
       float3 alt=before.sample(S,uv).rgb;
       float ramp=smoothstep(-.008,.008,gap);
       c=mix(c,alt,ramp);
       c*=smoothstep(.014,.022,abs(gap));
       c+=float3(.69,.295,.097)*exp(-abs(gap+.017)*178.);
    }
    float crease=abs(uv.x-.072-.012*value1(tm*20.)-.017*p.y);
    c+=cream*.24*(1.-smoothstep(.0,.0019,crease))*(.43+.57*impact);
 }
 if(t>=17.60&&t<19.8&&U[5].x<.5){
    float e=t-17.6;
    float2 center=float2(-.022,-.196);
    float2 z=p-center;
    float r=length(z);
    float brim=abs(r-.456);
    float t0=smoothstep(.0,.19,e);
    float light=smoothstep(.0,.028,brim);
    c*=mix(1.,mix(.21,1.,t0),light);
    float4 line=penline.sample(Z,uv+float2(.0,-.008));
    float x=sat((e-.43)*2.25);
    float progress=(uv.x-.185)*1.58;
    float show=smoothstep(progress-.025,progress+.025,x);
    float glint=exp(-abs(x-progress)*61.)*smoothstep(.0,.32,x)*(1.-smoothstep(.88,1.,x));
    c=mix(c,line.rgb*(1.+glint*2.),line.a*show*.94);
    c+=float3(1.3,.68,.23)*glint*exp(-abs(uv.y-.833)*77.);
 }

 c+=noise*(md==0?.033:.044)*(.54+.62*sat(lum(c)));
 c=mix(c,c*c*(3.-2.*min(c,1.)),.086);
 if(t>19.723&&md==7)c*=1.-smoothstep(.0,.008,abs(p.y)-.94*sat((19.8-t)/.077));
 dest.write(float4(saturate(c),1.),gid);
}
