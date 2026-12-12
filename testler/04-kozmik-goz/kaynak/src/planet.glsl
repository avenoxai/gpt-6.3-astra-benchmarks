varying vec3 world, normalW, localPos;
uniform vec3 sun, center;
uniform float kind;
uniform mat3 ringInv;
void main(){
  vec3 N=normalize(normalW),V=normalize(cameraPosition-world),L=normalize(sun-world);
  float mu=max(.0,dot(V,N)),nl=dot(N,L);
  float rim=pow(1.-mu,3.);
  vec3 q=normalize(localPos);
  vec2 xy=vec2(atan(q.x,q.z),asin(q.y));
  xy.x+=time*.009;
  vec3 tex;
  if(kind<.5){
    float w=fb(xy*vec2(3.,9.));
    float lat=q.y+.022*w+.023*fb(xy*12.+w*3.);
    float streaks=fb(vec2(lat*39.,xy.x*.76+w*.65));
    float storm=fb(vec2(lat*154.,xy.x*3.)+streaks*1.7);
    float m=.16*sin(lat*38.)+.11*sin(lat*64.+.7)+.48*streaks+.37*storm;
    tex=mix(vec3(.043,.083,.16),vec3(.34,.58,.70),smoothstep(.18,.84,m));
    tex=mix(tex,vec3(.64,.35,.204),smoothstep(.57,.79,m)*.78);
    vec3 o=ringInv*(world-center),d=ringInv*L;
    float t=-o.y/d.y;
    float r=length(o+t*d);
    if(t>0.)tex*=1.-.72*smoothstep(1.27,1.32,r)*(1.-smoothstep(2.2,2.42,r));
  }else{
    float h=fb(xy*4.)+.31*fb(xy*18.);
    tex=mix(vec3(.15,.085,.05),vec3(.58,.51,.39),smoothstep(.39,.92,h))*fb(xy*89.);
    nl+=.13*(fb(xy*132.)-.5);
  }
  vec3 c=tex*(vec3(1.65,1.12,.67)*pow(max(.0,nl),.63)+vec3(.015,.031,.064)*(.33+.67*max(.0,N.y)));
  c+=vec3(.041,.185,.39)*rim*(.22+.78*max(.0,N.y));
  c+=vec3(.45,.80,1.25)*pow(1.-mu,3.7)*smoothstep(-.24,.31,nl)*(kind<.5?1.6:.27);
  c+=vec3(1.,.54,.285)*smoothstep(-.15,.69,nl)*(.2*rim+2.1*pow(1.-mu,12.));
  gl_FragColor=vec4(c,1.);
}
