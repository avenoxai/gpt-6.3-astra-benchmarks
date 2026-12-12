// Integrate through the inclined stellar disc, from the far side towards the lens.
varying vec3 localPos;
uniform vec3 localEye;
void main(){
  vec3 rd=normalize(localEye-localPos);
  vec2 stepV=rd.xy/max(.14,rd.z);
  vec3 c=vec3(0.);
  float depth=0.;
  float r=length(localPos.xy);
  if(r>1.5)discard;
  float b=length(localPos-rd*dot(rd,localPos));
  vec3 bulge=vec3(1.,.62,.32)*(1.25*exp(-b*14.)+4.2*exp(-b*42.));
  for(int j=0;j<11;j++){
    float z=float(j-5)*.011;
    vec2 q=localPos.xy+stepV*z;
    float radius=length(q);
    vec2 arm=rot(-.72-2.94*log(radius+.16))*q;
    float a=atan(arm.y,arm.x);
    vec2 w=vec2(fb(arm*7.55+19.),fb(arm*5.8-72.))-.5;
    float gas=fb(arm*19.+w*1.44+z*6.);
    float fine=fb(arm*77.+w*4.2);
    float lane=cos(a*2.+w.x*2.5+.55*sin(5.*a))+.49*cos(a*5.-w.y*4.+radius*9.);
    float light=pow(sat(.46*lane+.48*gas+.125),2.);
    float dist=bell(z/(.013+.027*exp(-radius*5.)))*(1.-smoothstep(.52,1.2,radius));
    float stars=(.35+1.9*light)*dist*(1.32-radius);
    float cloud=pow(sat(gas*1.19+fine*.6-.432),2.55);
    vec3 col=mix(vec3(.106,.382,1.2),vec3(.58,.88,1.32),cloud);
    col=mix(col,vec3(1.5,.83,.4),1.-smoothstep(.08,.44,radius+.1*w.x));
    col+=vec3(1.9,.13,.2)*smoothstep(.63,.81,gas)*smoothstep(.46,.71,fine);
    float opaque=smoothstep(.49,.74,fb(arm*34.+w*2.2+.15-z*8.)+.16*gas)*(.25+.44*light)*bell(z/.02);
    opaque*=smoothstep(.052,.24,radius)*(1.-smoothstep(.55,1.,radius));
    vec3 T=1.-opaque*vec3(.82,.96,1.);
    c*=T;
    c+=col*stars*(.029+cloud*.585);
    if(j==5)c+=bulge;
    depth+=.14*stars+opaque;
  }
  c+=vec3(1.,.65,.39)*(.085*exp(-b*5.4)+3.9*exp(-b*60.)+17.*bell(b*142.));
  gl_FragColor=vec4(c,1.-exp(-depth));
}
