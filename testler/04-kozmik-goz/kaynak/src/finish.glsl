uniform sampler2D hdr;
uniform float ss;
vec3 glow(vec2 uv,float l){
  vec2 d=vec2(.35*exp2(l))/resolution;l+=log2(ss);
  return .25*(textureLod(hdr,uv+d,l).rgb+textureLod(hdr,uv-d,l).rgb+
             textureLod(hdr,uv+vec2(d.x,-d.y),l).rgb+textureLod(hdr,uv+vec2(-d.x,d.y),l).rgb);
}
void main(){
 vec2 v=uv0*2.-1.;
 vec3 c=texture2D(hdr,uv0).rgb;
 c+=glow(uv0,2.)*.092+glow(uv0,4.)*.11+glow(uv0,6.)*.081+glow(uv0,7.)*.049;
 c*=1.22*(1.-.225*dot(v,v));
 c=max(vec3(0.),c);
 c=(c*(2.32*c+.059))/(c*(2.17*c+.705)+.209);
 c=pow(c,vec3(.4545));
 float grain=hash(gl_FragCoord.xy+fract(time)*113.)+hash(gl_FragCoord.yx-time*.097)-1.;
 c+=grain*(.012+.015*sqrt(max(.0,c.g)));
 gl_FragColor=vec4(c,1.);
}
