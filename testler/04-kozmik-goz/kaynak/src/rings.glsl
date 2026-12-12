varying vec3 world,localPos;
uniform vec3 center,sun;
void main(){
  vec3 p=world-center,L=normalize(sun-world);
  float r=length(localPos);
  float lit=smoothstep(.87,.96,length(p-L*min(0.,dot(p,L))));
  float w=max(.001,fwidth(r));
  float s=raw(vec2(r*84.,.3))*.36+raw(vec2(r*26.,.3))*.5+.14;
  float rings=mix(raw(vec2(r*360.,4.)),.5,smoothstep(.001,.009,w));
  float a=smoothstep(1.27,1.66,r)*(1.-smoothstep(2.23,2.49,r));
  a*=1.-.94*(smoothstep(1.91,1.92+w,r)-smoothstep(1.96,1.96+w,r));
  a*=.42+.63*bell((r-1.83)*5.);
  a+=.28*bell((r-2.4)*50.)+.11*bell((r-2.64)*65.);
  vec3 c=mix(vec3(.14,.29,.45),vec3(1.3,.86,.54),s)*(.5+.8*rings);
  gl_FragColor=vec4(c*(.04+.96*lit),a*(.21+.91*s));
}
