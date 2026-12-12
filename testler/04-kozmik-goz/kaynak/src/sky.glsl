// Deep emission and absorption clouds. Layers are at different distances from the flight path.
uniform mat4 basis;
uniform vec3 origin;
uniform float tanFov;
void main(){
  vec2 plane=(uv0*2.-1.)*vec2(resolution.x/resolution.y,1.);
  vec3 ray=mat3(basis)*vec3(plane*tanFov,-1.);
  vec2 p=ray.xy/(-ray.z)*1.65;
  vec3 c=vec3(.002,.004,.014);
  for(int j=0;j<3;j++){
    float i=float(j);
    vec2 pos=(p*(1.+origin.z/(190.-i*60.))+origin.xy*.012*(i+1.));
    vec2 v=rot(-.53)*pos*vec2(.88,1.26);
    vec2 q=v*(1.5+i*.48)+vec2(13.,28.)*i;
    vec2 warp=vec2(fb(q+14.),fb(q+7.))-.5;
    q+=warp*.97;
    float gas=fb(q*2.4);
    float soot=fb(q*4.1-6.);
    float filament=fb(q*10.+gas*.9);
    float band=v.y+warp.y*.81-.2*sin(2.4*v.x)-.06+i*.14;
    float dens=soft(2.9*band)*sq(sat(1.88*gas+.52*filament-.59));
    float warm=smoothstep(.16,.85,warp.x+.35-.38*v.x);
    vec3 emiss=mix(vec3(.041,.172,.40),vec3(.47,.104,.057),warm);
    emiss+=vec3(.16,.035,.18)*smoothstep(.35,.75,filament);
    c+=emiss*.56*dens*(.75+.65*i)*(.85+filament);
    c*=1.-vec3(.68,.77,.78)*smoothstep(.36,.68,soot+gas*.29)*soft(3.5*band);
  }
  c+=vec3(.002,.003,.009)*fb(p*16.);
  gl_FragColor=vec4(c,1.);
}
