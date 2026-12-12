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
