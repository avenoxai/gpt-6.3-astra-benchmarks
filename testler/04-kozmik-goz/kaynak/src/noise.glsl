precision highp float;
varying vec2 uv0;
uniform sampler2D lut;
uniform float time;
uniform vec2 resolution;
float hash(vec2 p) {
  vec3 a = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  a += dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
vec2 hash2(vec2 p) {
  vec3 a = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  a += dot(a,a.yzx+33.33);
  return fract((a.xx+a.yz)*a.zy);
}
float n(vec2 p){
  vec2 f=fract(p);
  return texture2D(lut,(floor(p)+f*f*(3.-2.*f)+.5)/512.).r;
}
float raw(vec2 p){return texture2D(lut,(p+.5)/512.).g;}
float fb(vec2 p) {
  mat2 m=mat2(1.67,1.19,-1.19,1.67);
  float a=n(p)*.5;p=m*p+31.54;
  a+=n(p)*.25;p=m*p+18.07;
  a+=n(p)*.125;p=m*p-53.6;
  a+=n(p)*.0625;p=m*p-11.32;
  a+=n(p)*.03125;p=m*p+61.2;
  return a+n(p)*.015625;
}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float soft(float x){return 1./(1.+x*x);}
float sat(float v){return clamp(v,0.,1.);}
