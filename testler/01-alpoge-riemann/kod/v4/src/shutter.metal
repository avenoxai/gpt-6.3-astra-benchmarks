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
     float2 pos=p-(start==480?float2(0.,.045):float2(0.));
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
 if(t>=17.60&&t<19.716){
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
