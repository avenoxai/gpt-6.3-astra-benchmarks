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
