/** High-altitude cloud optical depth along a slanting view. */
export const cloudLight=`
 vec3 crown(vec3 dir,vec3 sky,float d,float day,float k){
  vec2 farPoint=cameraPosition.xz*.00021+dir.xz/(k+.06)*.074+vec2(-.0006,.0011)*u;
  vec4 warp=texture2D(highField,farPoint*.71);
  vec2 pos=farPoint+warp.rg*vec2(.031,.053);
  vec4 a=texture2D(highField,pos);
  vec4 b=texture2D(highField,pos*2.7+a.rg*.027);
  vec4 silk=texture2D(highField,pos*6.2+b.rg*.077);
  float opacity=.44*a.r+.32*b.g+.17*silk.g+.07*silk.b;
  float shape=smoothstep(.0,.13,k)*(1.-.25*smoothstep(.52,.96,k));
  float deep=smoothstep(.36,.77,opacity);
  float surface=smoothstep(.26,.46,opacity)*(1.-deep);
  float bent=texture2D(highField,pos+.018*sunDir.xz).r;
  float roll=smoothstep(-.24,.42,a.r-bent+silk.g*.21);
  float forward=exp(-2.78*d);
  float lightEdge=surface*roll;
  float haze=pow(max(0.,1.-d*.65),11.);
  vec3 hot=disc*day;
  vec3 base=mix(zenith,band,.36+roll*.29);
  vec3 rim=hot*(.11+.75*forward)*(.24+lightEdge);
  vec3 shadow=base*(.72+.84*roll)+rim;
  vec3 middle=mix(sky,shadow,shape*(.64*deep+.39*surface));
  middle+=hot*(.066*surface+.87*haze)*shape;
  // Sidelit fine threads against a darker band higher in the sky.
  middle+=mix(vec3(.019,.033,.076),hot*.134,day*.65)*shape*pow(silk.b,3.);
  return middle;
 }
`
