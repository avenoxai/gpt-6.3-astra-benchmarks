import * as T from 'three'
import {fish} from '../port/emblem'

export function perfume(){
 const c=document.createElement('canvas')
 c.width=1024;c.height=320
 const a=c.getContext('2d')!
 a.lineJoin='round'
 for(const sign of [-1,1]){
  a.save();a.translate(512-221*sign,160);a.rotate(.19*sign);a.scale(1.76*sign,1.76)
  fish(a,'#ffe6af','#ff9a59','#083049',sign>0?'#ea905e':'#65e3db')
  a.restore()
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4
 return tex
}

export const pattern=`
 varying vec3 pos,body,N;
 varying vec2 st;
 varying float part;
 uniform float t,scale,density,age,answer,reunion;
 uniform vec3 sunDir,disc,fogC;
 uniform sampler2D field,enamel;
 float bump(float x){return exp(-x*x);}
 float line(float x,float w){
   float d=max(.0004,fwidth(x));
   return (1.-smoothstep(max(0.,w-.53*d),w+.58*d,abs(x)))*min(1.,w*2.6/d);
 }
 void main(){
   vec3 n=normalize(N),v=normalize(cameraPosition-pos);
   vec3 moon=normalize(sunDir+vec3(-.24,.34,0.));
   float light=max(.0,dot(n,moon));
   float facing=clamp(dot(v,n),.0,1.);
   float grazing=pow(1.-facing,3.);
   float len=length(cameraPosition-pos);
   float offshore=smoothstep(1.4,4.,scale);
   vec2 q=vec2(body.z,body.y+.4*abs(body.x));
   if(part<.5) q=vec2(body.z,st.x*3.42);
   if(abs(part-2.5)<.6)q=body.zx;
   vec4 m=texture2D(field,q*vec2(.116,.183));
   vec4 d=texture2D(field,q*.39);
   vec4 fine=texture2D(field,q*.91);
   float frost=clamp(m.g*.73+d.r*.41+fine.g*.24-.16,.0,1.);
   float vein=smoothstep(.41,.78,m.b+d.b*.31);
   float freckles=smoothstep(.804,.935,d.a*.76+fine.g*.29);
   float stars=smoothstep(.69,.887,m.a+d.g*.16)*smoothstep(.55,.86,d.r);
   float wave=smoothstep(.19,.9,.46+.37*sin(t*2.2-body.z*1.62)+.15*sin(t*3.9-body.z*2.7));
   vec3 amber=vec3(1.,.47,.084);
   vec3 ice=vec3(.07,.68,1.);
   vec3 blue=mix(vec3(.005,.015,.051),vec3(.012,.082,.14),frost);
   vec3 pearl=mix(vec3(.18,.41,.51),vec3(.68,.73,.7),frost);
   vec3 pigment=blue,emit=vec3(0.);
   float wet=.57;
   if(part<.5){
     float a=st.x,z=body.z;
     float lip=.56+.04*sin(z*1.8)+.04*sin(z*.67+1.2)+.058*(m.g-.5);
     float edge=lip+.072*smoothstep(-2.,2.,z);
     float chin=smoothstep(edge-.008,edge+.04,a)*(1.-smoothstep(1.,5.7,z));
     float grooves=cos(a*3.1416*39.);
     float band=smoothstep(.54,.86,a)*(1.-smoothstep(.51,1.89,z));
     pigment=mix(blue,pearl*(.93-.31*pow(.5-.5*grooves,2.6)*band),chin);
     pigment+=vec3(.016,.11,.139)*exp(-abs(a-edge)*13.);
     emit+=ice*chin*.056*(.7+.3*frost);
     // The two tapers meet behind the blowhole and carry a light wave into the tail.
     float stripe=.118+.059*smoothstep(-3.21,-1.22,z)+.013*sin(z*2.35)+.043*sin(.84*z-.66);
     float run=smoothstep(-4.97,-3.12,z)*(1.-smoothstep(4.53,6.61,z));
     float off=a-stripe+.008*(m.g-.5);
     float width=(.009+.0075*d.g+.0045*wave)*run;
     float core=line(off,width);
     emit+=run*amber*(core*(1.41+wave*1.28)+.37*bump(off/.035));
     float pace=answer-1.634-(z+4.5)*.119;
     float refrain=bump(pace/.29)+.87*bump((pace-1.049)/.3);
     float distance=(z+4.5)*.133;
     float answered=age-distance;
     float together=reunion-distance;
     if(scale<3.){
       refrain+=.55*bump((answered-.34)/.37)+.85*bump((answered-1.25)/.32);
       refrain+=1.26*bump((together-7.83)/.28)+1.06*bump((together-8.75)/.32);
     }else{
       refrain+=.27*bump((answered-.74)/.36)+.37*bump((answered-1.92)/.57);
       refrain+=.17*bump((together-8.66)/.48)+.18*bump((together-9.62)/.44);
     }
     emit+=refrain*run*(.32+1.91*core)*mix(ice,amber,.61);
     emit+=refrain*ice*run*bump(off/.083)*.68;
     emit+=run*ice*(.19*bump(off/.076)*(.31+.9*frost));
     emit+=ice*(.21+.76*wave)*line(off-.038,.0034)*run;
     float back=smoothstep(.03,.38,a)*(1.-smoothstep(.43,.62,a));
     float milk=stars*.23+freckles*.43+vein*.052;
     emit+=back*mix(ice,amber,smoothstep(.28,.85,m.r))*milk*(.54+wave*1.08);
     // Two confronting fish, aligned with the shoulder. Illuminated pigment follows the skin.
     vec2 mark=vec2((z+.87)*.432,(.37-a)*6.17)+.5;
     vec4 motif=texture2D(enamel,mark+vec2(m.b-.23,m.g-.5)*.016);
     emit+=motif.rgb*motif.a*(.28+.32*wave+.46*d.g)*(.26+frost);
     emit+=amber*.27*bump((a-.38)/.15)*smoothstep(.71,.87,m.a);
   }else if(abs(part-2.)<.45||abs(part-3.)<.45){
     float reef=st.x*.91+.44*m.r-.24;
     float spot=smoothstep(.29,.56,reef);
     float leading=1.-smoothstep(.016,.093,st.y);
     pigment=mix(blue,pearl,.53*spot+.14*vein);
     emit+=ice*(.044+.14*stars+.31*freckles)*spot;
     emit+=(.48+.74*wave)*(amber*.64+ice*.31)*(leading+line(reef-.45,.019));
     emit+=ice*(.12+.25*wave)*line(st.y-.947,.021);
   }else if(abs(part-4.)<.3){
     pigment=blue*.66;emit=ice*st.x*st.x*.16+amber*line(st.y-.984,.021);
   }else if(abs(part-5.)<.3){
     pigment=blue*1.51;emit+=ice*.028*(.45+frost);
   }else if(abs(part-6.)<.3){
     vec2 eyelid=2.*st-1.;
     float blink=mod(age+4.05,7.82);
     float closure=smoothstep(0.,.11,blink)*(1.-smoothstep(.12,.35,blink));
     vec2 pupil=eyelid*vec2(1.29,1.);
     pupil+=vec2(.132+.081*sin(age*1.66),.018+.053*cos(age*1.27));
     float r=length(pupil),axis=atan(pupil.y,pupil.x);
     float limbs=sin(78.*axis-.4*sin(r*31.))*.071+sin(52.*axis+.7*cos(19.*axis))*.118;
     float variation=.23+.13*sin(age*1.4);
     float ring=(1.-smoothstep(.71,.79,r))*smoothstep(.42+.29*variation,.46+.29*variation,r);
     float shine=1.-smoothstep(.05,.126,length(pupil-vec2(-.21,.27)));
     shine+=.57*(1.-smoothstep(.018,.064,length(pupil-vec2(-.03,.34))));
     float lid=1.-smoothstep(-.023,.023,abs(eyelid.y+.033*eyelid.x)-(.86-.88*closure)*sqrt(max(.0,1.-eyelid.x*eyelid.x)));
     pigment=mix(blue*.63,vec3(.003,.009,.016),lid);
     vec3 fleck=vec3(1.,.39,.064)*(.52+.23*cos(r*9.8)-.39*pupil.y+limbs);
     emit+=lid*(fleck*ring+vec3(1.7,2.,2.3)*shine+ice*.16*bump((r-.83)/.027));
     wet=.19+.28*lid;
   }else if(abs(part-10.)<.3){
     pigment=pearl*.81;
   }else{
     pigment=vec3(.003,.008,.017);wet=.24;
   }
   vec3 reflectRay=reflect(-v,n);
   float spec=max(.0,dot(moon,reflectRay));
   float glints=max(.0,dot(normalize(vec3(-.48,.5,.24)),reflectRay));
   float glancing=.21+.79*smoothstep(-.31,.99,n.y);
   vec3 shade=vec3(.156,.225,.39)+vec3(.33,.39,.49)*glancing;
   shade+=light*vec3(1.24,1.05,.85);
   vec3 col=shade*pigment;
   col+=wet*pow(spec,31.)*disc*(.24+.29*vein);
   col+=ice*.19*wet*pow(glints,41.)*(.11+frost);
   col+=wet*mix(ice,amber,smoothstep(.27,.91,light))*grazing*(.094+.51*glancing);
   col+=ice*.052*bump((pos.y-1.)/2.1);
   col+=emit;
   if(part<.5||abs(part-2.5)<.6){
    vec4 grain=texture2D(field,q*vec2(1.36,3.44));
    vec4 grain2=texture2D(field,q*vec2(2.55,5.6));
    float pores=grain.b*.51+grain2.g*.53+grain.a*.27-.55;
    col*=1.+pores*.34;
    float folds=sin(st.x*773.+5.7*m.r+d.g*3.74);
    col+=vec3(.004,.007,.008)*folds*smoothstep(.22,.7,facing);
   }
   col*=mix(.27,1.,smoothstep(-7.,1.2,pos.y));
   float air=1.-exp(-len*len*density*density*mix(.69,.21,offshore));
   col=mix(col,fogC,air);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
 `
