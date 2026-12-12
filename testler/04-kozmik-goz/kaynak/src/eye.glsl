uniform sampler2D cosmos;
uniform float height,pupil,lid,roll,wake,age,ss;
uniform vec2 center,gaze;

const vec3 ice=vec3(.35,.71,1.);
const vec3 ember=vec3(1.,.41,.105);

vec2 cell(vec2 p){
  vec2 id=floor(p),f=fract(p);
  float a=4.,b=4.,h=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 off=vec2(i,j),r=hash2(id+off),v=f-off-.15-.7*r;
    float d=dot(v,v);
    if(d<a){b=a;a=d;h=r.x;}else b=min(b,d);
  }
  return vec2(sqrt(b)-sqrt(a),h);
}

// Tangent frame for the spherical globe. Orthographic rays become increasingly
// divergent inside the aperture as the camera passes through the corneal cap.
vec2 tangent(vec3 p,vec3 aim){
  vec3 e=normalize(vec3(aim.z,0.,-aim.x));
  return vec2(dot(p,e),dot(p,cross(aim,e)));
}

vec3 inside(vec2 q,float r,float border){
  float aspect=resolution.x/resolution.y;
  float aperture=max(.237,pupil*1.06);
  float range=height;
  float k=.13;
  range=min(range,aperture)-sq(max(0.,k-abs(range-aperture)))*.25/k;
  vec2 uv=.5+.5*rot(-roll)*q/(vec2(aspect,1.)*range);
  vec3 c=texture2D(cosmos,uv).rgb;
  float f=r/border;
  float v=1.-smoothstep(.45,1.01,f);
  return c*(.042+.958*v)*(1.+.13*smoothstep(.1,.5,height));
}

// Radial crypts in a retractile iris. Material coordinates run from the
// deformable pupil margin to the fixed limbal attachment.
vec3 iris(vec2 q,float r,float edge,float rad,float shadow){
  vec2 d=q/max(r,.0001);
  float a=atan(q.y,q.x);
  float u=sat((r-edge)/(rad-edge));
  float drift=(fb(d*5.4+u*2.3)-.5)*.158+(n(d*15.+u*4.)-.5)*.032;
  vec2 dir=rot(drift*(.41+.46*sin(u*3.14159)))*d;
  
  float broad=fb(dir*12.+u*6.);
  float cords=fb(dir*43.+u*6.);
  float hair=n(dir*173.+u*13.+cords*1.9);
  float floss=raw(dir*345.+u*22.+hair*1.5);
  float chisel=fb(q*57.+dir*35.);
  float strand=.33*broad+.44*cords+.17*hair+.06*floss;
  float broken=u-.188-.165*(broad-.43)-.113*(n(dir*21.)-.45);
  float crypts=smoothstep(.38,.60,.44*broad+.4*strand+.16*chisel);
  float band=soft(broken*36.)*(.28+1.7*cords);
  float rays=smoothstep(.47,.70,strand+.054*chisel);
  float lace=pow(sat(.76*hair+.24*floss),5.);
  float rings=.66+.34*sin(95.*u+16.*broad+fb(q*38.)*3.);
  float pigment=fb(d*3.3+9.+q*7.);
  vec3 blue=mix(vec3(.022,.078,.107),vec3(.068,.53,.49),smoothstep(.34,.67,pigment));
  vec3 amber=mix(vec3(.63,.178,.025),vec3(1.41,.79,.213),cords);
  float gold=1.-smoothstep(.11,.645,u-.47*(broad-.48)+.14*sin(a*7.));
  vec3 col=mix(blue,amber,gold);
  float luma=(.036+.21*rays+.81*rays*rays+.47*lace)*(.24+1.54*crypts);
  luma+=.16*band+.125*chisel*cords;
  luma*=1.-.40*smoothstep(.46,.82,u)*rings;
  col*=luma;
  col+=vec3(1.32,.68,.17)*(.042+.74*band)*(.14+lace*1.8)*crypts;
  col+=vec3(.048,.25,.33)*bell((u-.72)*7.)*(.35+lace)*cords;
  col*=.08+.92*smoothstep(0.,.062,u);
  col*=1.-.95*smoothstep(.61,1.,u+.15*(chisel-.5));
  col*=.17+.85*shadow;
  col+=vec3(1.,.56,.184)*bell((u-.052)*47.)*(.06+.50*lace);
  return col;
}

vec3 sclera(vec2 q,float r,vec3 N,float rad){
  vec2 d=q/max(r,.001);
  float tissue=fb(q*14.);
  vec2 u=d*23.+q*1.9+vec2(fb(q*6.),fb(q*8.))*1.2;
  vec2 v=cell(u+.48*tissue);
  float veins=soft(v.x*29.)*smoothstep(.36,.74,tissue);
  vec3 col=mix(vec3(.016,.049,.065),vec3(.134,.216,.217),tissue);
  col=mix(col,vec3(.185,.059,.028),veins*.81);
  col*=.13+.87*smoothstep(-.026,.122,r-rad);
  col*=.012+.85*pow(max(.0,N.z),3.);
  return col;
}

vec3 reflectSky(vec3 N,vec2 p,vec2 q,float r,float light){
  vec3 bump=vec3(q*.32,0.)*bell(r*.98);
  vec3 H=normalize(N+bump);
  vec2 w=H.xy;
  vec2 u=rot(-.33)*w;
  float grit=fb(u*18.+4.);
  float ripples=fb(u*58.+grit*2.);
  vec3 R=reflect(vec3(0.,0.,-1.),H);
  float wave=(grit-.5)*.047+(ripples-.5)*.018;
  float horizon=R.y-.5+.18*R.x+wave;
  float arc=length((w-vec2(.075,-.036))*vec2(.86,1.))-.52+wave*.32;
  float clouds=fb(R.xy*6.+grit*2.);
  float width=smoothstep(.02,.47,w.y);
  vec3 c=ice*width*(.034+.22*clouds)*smoothstep(.20,.92,clouds);
  c+=ice*(.032+.09*ripples)*bell(horizon*13.)*smoothstep(.04,.47,w.y);
  c+=vec3(.41,.73,1.)*(.13*soft(58.*arc)+.05*soft(12.*arc))*width*pow(grit*1.52,3.);
  vec2 a=rot(-.59)*(w-vec2(-.204,.239));
  float cut=length(a*vec2(.68,1.38))+.004*(ripples-.5);
  float highlight=2.9*(1.-smoothstep(.030,.034,cut))+.9*bell(cut*21.)+.111*soft(cut*10.);
  highlight+=1.75*bell(length((a-vec2(.086,.015))*vec2(1.,1.3))*75.);
  highlight+=.51*bell(length((a-vec2(.106,.016)))*133.);
  c+=vec3(.69,.89,1.)*highlight;
  float gl=fb((R.xy+vec2(.31,0.))*vec2(6.,27.)+2.*clouds);
  float strip=bell((R.y-.654+wave*2.+.081*R.x)*11.);
  c+=ice*(.021+.85*pow(gl,3.))*strip*smoothstep(-.63,.0,-R.x);
  c+=ice*pow(max(0.,abs(w.x)*1.22),6.)*(.008+.048*clouds);
  c+=ember*bell((length(w)-.559+.014*grit)*93.)*sq(max(.0,w.x-w.y-.21))*(.43+1.4*ripples);
  c+=ember*soft(length((w-vec2(.46,-.31))*vec2(.9,1.3))*25.)*.61;
  return c*light;
}

// Layered eyelid folds surround individually bevelled scales. The derivatives
// convert the displaced surface to a normal for the two grazing light sources.
vec3 hide(vec2 p,float base,float side,float span,float lidEdge,float g,float pixel){
  float wrinkle=fb(p*6.4);
  float f=fb(p*25.+wrinkle*2.);
  float m=fb(p*95.+f);
  float grit=raw(p*590.);
  float d=max(0.,base);
  vec2 uv=vec2(p.x,p.y-.34*lidEdge);
  uv.y*=1.46;
  uv+=.08*vec2(fb(p*4.),fb(p*6.))+.012*f;
  vec2 scales=cell(uv*6.65);
  vec2 micro=cell(uv*22.8+wrinkle);
  float cuff=smoothstep(.07,.253,d);
  float s=scales.x+.09*(f-.48);
  float bevel=smoothstep(.0,.147,s);
  float plate=(.54*bevel+.46*smoothstep(0.,.66,s))*(.44+.91*scales.y);
  float dist=d+(.005+.072*cuff)*(wrinkle-.5)+.007*(f-.5);
  float crease=bell((dist-.072)*37.)+.8*bell((dist-.215)*17.);
  float ripple=sin(dist*49.-3.*wrinkle+4.*f)+.59*sin(dist*94.+5.*wrinkle+2.*f);
  float seam=bell((dist-.033)*69.);
  float rollOff=soft((dist-.127)*14.);
  float z=.076*rollOff+.036*seam-.017*crease;
  z+=.035*cuff*plate+.0056*ripple*smoothstep(.048,.148,d)+.011*wrinkle;
  z+=.003*smoothstep(0.,.51,micro.x)*(.4+.6*cuff)+.003*f+.0014*m+.00025*grit;
  z+=.12*bell((dist-.42)*4.4)*(.35+.65*wrinkle);
  vec2 grad=vec2(dFdx(z),dFdy(z))/max(.00001,pixel);
  vec3 normal=normalize(vec3(-grad*.86+p*.36,1.));
  vec3 key=normalize(vec3(-.64,.77,.27));
  vec3 rim=normalize(vec3(.76,-.65,.09));
  float kd=max(.0,dot(normal,key));
  float rd=max(.0,dot(normal,rim));
  float shiny=.10+.73*m;
  float cool=pow(max(0.,dot(normal,normalize(key+vec3(0.,0.,1.)))),28.)*shiny;
  float hot=pow(max(0.,dot(normal,normalize(rim+vec3(0.,0.,1.)))),35.)*shiny;
  float ao=(.21+.79*bevel*cuff+.79*(1.-cuff))*(1.-.84*crease);
  ao*=.48+.52*smoothstep(.003,.067,d);
  float kl=bell(length((p-vec2(-.74,.87))*vec2(.65,.85))*.96)+.17;
  float rl=bell(length((p-vec2(1.19,-.57))*vec2(1.05,.83)))*.83;
  vec3 col=mix(vec3(.009,.022,.036),vec3(.026,.095,.132),wrinkle*.72+scales.y*.39*cuff);
  col=mix(col,vec3(.112,.056,.038),.51*seam);
  col*=.17+.95*kd*kl+.38*rd*rl;
  col+=ice*kl*(.29*cool+.026*kd*kd);
  col+=ember*rl*(.32*hot+.081*rd*rd);
  col*=ao*(.62+.45*g);
  col+=vec3(.17,.084,.044)*seam*.18;
  float lineLight=bell((dist-.024)*105.);
  col+=mix(ice,ember,smoothstep(-.5,1.,p.x))*(.05+.085*f)*lineLight*(.15+.55*(1.-side)+.32*g);
  col*=.48+.52*soft(.95*(d-.13));
  return col;
}

vec3 dust(vec2 p){
  vec3 light=vec3(0.);
  for(int i=0;i<3;i++){
    float j=float(i);
    vec2 q=(p+vec2(time*(.013+.004*j),time*.018+.009*sin(time*.93+j)))*(4.+j*2.);
    vec2 id=floor(q),pos=hash2(id+j*63.);
    vec2 v=fract(q)-(.1+.8*pos);
    float h=hash(id+27.*j);
    float d=length(v);
    float sz=.009+.032*pow(h,4.);
    float lum=bell(d/sz)*(.037+.08*h)+.2*bell((d-sz*.82)*170.)*sq(h);
    light+=mix(ice,ember,pos.y)*lum*smoothstep(.61,.98,pos.x)*(.53+.47*sin(time*1.36+h*33.));
  }
  return light;
}

void main(){
  float aspect=resolution.x/resolution.y;
  vec2 screen=(uv0*2.-1.)*vec2(aspect,1.);
  vec2 p=rot(roll)*(screen*height)+center;
  float px=height*2./(resolution.y*ss);
  float sphere=1.47;
  vec3 pos=vec3(p,sqrt(max(.0,sq(sphere)-dot(p,p))));
  vec3 N=normalize(pos);
  vec3 aim=normalize(vec3(gaze,sqrt(sq(sphere)-dot(gaze,gaze))));
  vec2 q=tangent(pos,aim);
  float r=length(q);
  vec2 dir=q/max(r,.001);
  float border=pupil+.0042*(fb(dir*16.)-.5)+.0015*(raw(dir*82.)-.5);
  vec3 univ=inside(q,r,border);
  if(height<.118 && aspect<=2.){gl_FragColor=vec4(univ,1.);return;}
  float rad=.689+.011*(fb(dir*18.)-.5);
  float g=fb(p*6.);
  float mid=-.016-.098*p.x+.018*sin(4.15*p.x)+.24*gaze.y+.043*(g-.5);
  float span=1.-sq((p.x+.033*sin(p.y*3.))/1.334);
  span=span>0.?pow(span,.733):-pow(abs(span),.733);
  float line=mid-.32*span;
  float top=line+(1.005+.082*sin(2.64*p.x-.4))*lid*span;
  float bottom=line-(.306+.023*sin(4.31*p.x+.73))*lid*span;
  float side=step(.5*(top+bottom),p.y);
  float corner=.004+.083*(1.-smoothstep(-.14,.011,span));
  float base=max(p.y-top,bottom-p.y)+.25*corner*sq(max(0.,1.-abs(2.*p.y-bottom-top)/corner));
  base/=sqrt(1.+sq(p.x*.8));
  float lidEdge=mix(bottom,top,smoothstep(-.04,.04,p.y-.5*(top+bottom)));
  float insideLid=1.-smoothstep(-px,px,base);
  float shadow=smoothstep(.015,.54,top-p.y)*(.27+.73*smoothstep(-.009,.29,-base));
  float light=smoothstep(-.01,.14,-base);
  vec3 flesh=hide(p,base,side,span,lidEdge,g,px);
  vec3 eye=sclera(q,r,N,rad);
  vec3 color=iris(q,r,border,rad,shadow);
  eye=mix(eye,color,1.-smoothstep(rad-.028,rad+.022,r));
  eye=mix(eye,univ,1.-smoothstep(border-.0015-px,border+.001+px,r));
  eye*=.067+.933*light;
  eye*=1.-.66*smoothstep(.119,.306,height)*(1.-smoothstep(.0,.34,top-p.y));
  eye+=reflectSky(N,p,q,r,light)*smoothstep(.153,.542,height);
  float wet=soft((base+.009+.007*(g-.5))*485.);
  float rim=soft((base-.001)*245.);
  vec3 film=mix(ice,ember,smoothstep(.1,1.1,p.x));
  float drops=fb(p*43.)*raw(p*117.);
  float gleam=(.17+2.25*pow(drops,2.))*(.31+.69*bell(p.x*.96));
  eye+=film*gleam*(wet+.19*rim)*(.37+.63*(1.-side));
  vec3 result=mix(flesh,eye,insideLid);
  result+=dust(p+vec2(.15*time,-.02*time)*.14)*smoothstep(.52,.99,height);
  gl_FragColor=vec4(result,1.);
}
