import * as T from 'three'
import {silhouettes} from './neighbours'
import { random } from '../route'

/** Meaning of the second finish attribute. Zero is plain paint. */
export const S={
  paint:0,ashlar:1,tile:2,leaf:3,siding:4,plank:5,brass:6,plaster:7,pane:8,paving:9,
  granite:10,china:11,cloth:12,copper:13,rock:14,mooring:15,rope:16,keystone:17,gas:18,iron:19,clay:20
}
export const lamps= `
  uniform vec4 harbourClock;
  float pulse(float z) {
    float age = harbourClock.w-abs(harbourClock.z+z)/55.;
    return smoothstep(0.,.18,age)*exp(-max(age,0.)*.71);
  }
  float lampEnergy(float z){
    float t=harbourClock.x;
    float flame=.985+.033*sin(t*13.1+z)+.017*sin(t*20.41-z);
    if(z< -1590.){
      float h=harbourClock.y;
      float flare=1.+.39*exp(-420.*(h-.334)*(h-.334))-.29*exp(-1100.*(h-.45)*(h-.45));
      return flame*flare*(1.-smoothstep(.365,.896,h));
    }
    return flame*(.41+1.09*pulse(z));
  }
`

// A seeded tile, sampled at multiple metre scales. Derivatives and mipmaps keep
// roof seams and paint damage stable as the camera slides parallel to a facade.
function makeGrain(){
  const side=256,data=new Uint8Array(side*side*4),rand=random(1901)
  for(let i=0;i<data.length;i++)data[i]=Math.floor(rand()*256)
  const tex=new T.DataTexture(data,side,side)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}

const header=`
  varying vec3 vMasonry;
  varying vec3 vStoneNormal;
  varying vec2 vFinish;
  varying vec2 vArchUV;
`
const brushes=header+lamps+`
  uniform sampler2D portGrain,profiles;
  float randCell(vec2 cell){return texture2D(portGrain,(cell+.5)/256.).x;}
  float groove(float phase,float r){
    float span=clamp(fwidth(phase),.001,.66);
    float g=abs(fract(phase+.5)-.5);
    return (1.-smoothstep(.001,r+span*.61,g))*(1.-smoothstep(.13,.55,span));
  }
  vec2 paving(vec2 st,float offset,float radius){
    vec2 q=st+vec2(offset*mod(floor(st.y),2.),.0);
    float cut=max(groove(q.x,radius),groove(q.y,radius*1.6));
    return vec2(cut,randCell(floor(q)));
  }
  float pool(vec3 point,vec3 n,vec3 lamp) {
    vec3 delta=lamp-point;
    return max(0.,dot(n,normalize(delta)))*1./(1.+.21*dot(delta,delta));
  }
`
const colour=`
  vec3 p=vMasonry;
  vec3 portN=normalize(vStoneNormal);
  vec3 axis=abs(portN);
  vec2 st=axis.y>max(axis.x,axis.z)?p.xz:(axis.x>axis.z?p.zy:p.xy);
  float range=distance(cameraPosition,p);
  float close=1.-smoothstep(52.,170.,range);
  vec4 wall=texture2D(portGrain,st*.00161);
  vec4 fleck=texture2D(portGrain,st*.013+.39);
  vec4 dust=texture2D(portGrain,st*.072+.75);
  float noise=.43*wall.r+.36*fleck.b+.21*dust.a;
  float water=1.-smoothstep(.27,2.71,p.y+noise*1.27);
  float variation=.87+.26*noise+.094*(dust.b-.5);
  float relief=0.;
  float metal=.0;
  float rough=.79;
  float glow=vFinish.x;
  float f=floor(vFinish.y+.0001);
  vec3 paint=diffuseColor.rgb;
  vec3 localGlow=vec3(0.);
  vec3 honey=vec3(1.,.485,.126);
  if(f==1.||f==9.||f==10.||f==17.){
    vec2 q=f==9.?st*vec2(1.52,1.6):st*vec2(.94,1.99);
    q+=.028*(fleck.rg-.5)+.008*(dust.xy-.5);
    vec2 brick=paving(q,f==9.?0.:.5,.027);
    float mud=texture2D(portGrain,st*vec2(.012,.00083)).z;
    float damp=clamp(.43*mud+.31*water+.33*(1.-noise),0.,1.);
    if(f==17.) brick=vec2(0.,.6);
    variation=(.69+.4*noise+.19*brick.y+.1*(dust.g-.5))*(1.-.46*brick.x);
    variation*=1.-.35*damp;
    if(f==9.)variation*=1.+.09*mod(floor(q.x)+floor(q.y),2.);
    if(f==10.)paint=mix(paint,vec3(.045,.073,.056),smoothstep(.51,.81,damp)*.68);
    rough=mix(.91,.31,damp);
    relief=(.018*(dust.r-.5)+.067*(fleck.a-.5)-.14*brick.x)*close;
  }else if(f==2.){
    vec2 q=(axis.x>axis.z?p.zy:p.xy)*vec2(4.8,3.91);
    float seam=groove(q.x,.073);
    float roll=.77+.18*cos(q.x*6.283);
    variation=(roll-.21*seam)*(.9+.13*noise);
    rough=.61;
    relief=.065*roll-.057*seam;
  }else if(f==3.){
    float tip=smoothstep(.26,.82,.46*fleck.r+.54*dust.g);
    variation=.62+.79*tip;
    rough=.71;
    localGlow=vec3(.016,.028,.007)*tip;
  }else if(f==4.||f==5.||f==16.){
    vec2 q=f==4.?st:st.yx;
    vec2 wood=q*vec2(.00349,.074);
    float fibers=texture2D(portGrain,wood+.0051*wall.g).r;
    float seam=groove(q.y*4.19,.045);
    variation=(.69+.27*noise+.32*fibers)*(1.-.49*seam);
    rough=.57+.12*wall.b;
    relief=.03*(fibers-.5)-.11*seam;
    if(f==16.){
      float twist=cos(6.28318*(vArchUV.x*45.+vArchUV.y*3.));
      variation=.73+.19*twist+.24*dust.b;
      relief=.23*twist;
      rough=.8;
    }
  }else if(f==6.||f==13.||f==19.){
    float tarnish=smoothstep(.48,.82,noise);
    metal=f==19.?.58:.81;
    rough=.27+tarnish*.29;
    variation=.85+.28*noise;
    if(abs(abs(p.x)-4.35)<.29&&p.y>2.05&&p.y<3.82){
      float runs=texture2D(portGrain,vArchUV*vec2(.319,.036)).g;
      float nicks=texture2D(portGrain,vArchUV*vec2(.047,.35)).b;
      float line=smoothstep(.36,.46,abs(vArchUV.y-.5));
      float patina=smoothstep(.49,.73,runs*.36+wall.g*.19+fleck.a*.33+dust.g*.12);
      paint=mix(paint,vec3(.104,.132,.126),patina*.65);
      variation*=.94+.28*(nicks-.5)+.16*(runs-.5)+.33*line;
      rough+=.15*patina-.03*line;
      relief=.016*(nicks-.5)+.006*runs;
    }
    if(f==13.){
      paint=mix(paint,vec3(.044,.162,.155),tarnish*.63);
      float rib=groove(vArchUV.x*24.,.063);
      variation*=1.-rib*.44;
      relief=-rib*.18;
    }
  }else if(f==7.){
    float runoff=texture2D(portGrain,st*vec2(.024,.0007)).b;
    float exposed=smoothstep(.61,.84,noise+.092*runoff+.36*water);
    vec2 brick=paving(st*vec2(2.86,6.3),.5,.032);
    vec3 clay=mix(vec3(.203,.095,.067),vec3(.49,.32,.21),brick.y);
    paint=mix(paint,clay*(1.-brick.x*.51),.69*exposed);
    variation=.63+.41*noise+.212*runoff+.09*(dust.g-.5);
    variation*=1.-.145*smoothstep(.32,.72,runoff)*smoothstep(.51,.66,wall.r);
    rough=.9;
    relief=.028*(fleck.b-.5)-.063*brick.x*exposed;
  }else if(f==8.){
    // Separate glass and recessed mullions. The interior value is fixed per room.
    float u=vArchUV.x,v=vArchUV.y;
    float room=fract(vFinish.y);
    float edge=1.-smoothstep(.0,.042,min(min(u,1.-u),min(v,1.-v)));
    vec3 eye=normalize(cameraPosition-p);
    float r=fract(room*47.37),style=floor(4.*fract(room*63.49+glow*4.13));
    vec2 view=vec2(dot(eye,vec3(portN.z,.0,-portN.x)),eye.y);
    vec2 interior=vArchUV-.165*view;
    float crossbar=groove((v-mix(.66,.78,r))*.92,.021);
    float mullion=groove(u*(style==1.?3.:2.),.026);
    float frame=max(edge,max(crossbar,mullion));
    float fold=u*49.+.69*sin(v*4.6+room*26.)+.53*sin(v*11.+room*31.);
    float folds=.66+.21*cos(fold)+.132*cos(fold*2.+.26)+.063*cos(fold*3.);
    float knot=(v-.38-.16*r);
    float curtain=smoothstep(.235,.277,abs(u-.49-.037*sin(v*4.1+room*6.))+.336*knot*knot-.084*r+.07*view.x);
    float bottom=1.-smoothstep(.018,.025,abs(knot+.042*sin(u*5.)));
    folds*=1.-bottom*.27;
    float blind=1.-smoothstep(room-.013,room+.013,v*.7-.38);
    float foot=1.-smoothstep(.0,.12,v);
    float wick=exp(-7.6*length(vec2(interior.x-.17-.6*room,interior.y-.73)));
    float figure=0.;
    if(room>.8&&p.y>3.45&&p.z> -1500.){
      float phase=harbourClock.x*(.36+.15*r)+room*177.;
      float offset=.21*sin(phase)+.065*cos(phase*1.81)+.19*(r-.5);
      float x=(interior.x-.5-offset)*(r>.5?1.58:-1.58)+.5;
      float y=(interior.y+.067+.008*sin(phase*2.7))*(1.03+.11*r);
      vec2 silhouette=vec2((style+clamp(x,.008,.992))*.25,clamp(y,.12,.94));
      float cutoff=smoothstep(3.45,5.37,p.y)*(1.-smoothstep(.386,.485,abs(x-.5)));
      figure=texture2D(profiles,silhouette).a*cutoff;
    }
    float light=glow*(1.-.59*figure)*(.42+.51*(1.-v)+.98*wick)*mix(1.,.41*folds,curtain)*mix(.31,1.,blind)*(1.-.56*foot);
    float rim=pow(1.-clamp(dot(eye,portN),0.,1.),3.);
    float streak=texture2D(portGrain,st*vec2(.143,.0053)).z;
    localGlow=paint*light*(1.-frame);
    paint=mix(vec3(.03,.054,.08)+vec3(.12,.17,.21)*rim,vec3(.045,.027,.023),frame);
    if(p.z< -1610. && glow<.01){
      // A wrinkled, cold horizon moves across the panes as the ferry draws level.
      vec3 mirrored=reflect(-eye,portN);
      float slope=mirrored.y+.019*(streak-.5)+.034*(r-.5);
      float band=exp(-9.*abs(slope+.037));
      float sky=smoothstep(-.27,.06,slope);
      vec3 dusk=vec3(.0036,.0075,.019)*(.59+.38*streak)*sky;
      dusk+=vec3(.017,.013,.027)*band;
      localGlow+=dusk*(1.-frame)*(.68+.53*r);
    }
    metal=.43*(1.-frame);
    rough=mix(.094+.09*streak,.72,frame);
    relief=-.076*frame;
  }else if(f==11.){
    vec2 k=st*3.08;
    vec2 q=fract(k)-.5;
    float r=length(q);
    float iris=cos(8.*atan(q.y,q.x));
    float petal=.2+.091*iris;
    float mark=1.-smoothstep(.0,.063+min(.11,fwidth(r)),abs(r-petal));
    float border=max(groove(k.x,.033),groove(k.y,.033));
    paint=mix(paint,vec3(.53,.68,.65),mark*.82*close);
    paint=mix(paint,vec3(.69,.34,.094),(1.-smoothstep(.04,.097,r))*close);
    variation*=1.-border*.39;
    rough=.4+.13*wall.r;
    relief=-.047*border;
  }else if(f==12.){
    variation=.79+.21*dust.g+.12*noise;
    rough=.88;
  }else if(f==14.){
    float moss=smoothstep(.39,.71,noise+.21*portN.y);
    paint=mix(paint,vec3(.036,.071,.052),moss*.48);
    float ridge=sin(p.y*3.9+wall.r*2.47+fleck.a*.83);
    variation=(.48+.92*noise+.077*ridge)*(.88+.12*portN.y);
    relief=.15*(fleck.b-.5)+.034*ridge;
    rough=.81;
  }else if(f==15.){
    float u=vArchUV.x;
    float band=.5+.5*sin(6.28318*(p.y*1.65+u));
    float fiber=texture2D(portGrain,vec2(u*.23,p.y*.003+fleck.r*.00031)).g;
    vec3 enamel=mix(vec3(.485,.049,.024),vec3(.684,.559,.424),smoothstep(.46,.55,band+.056*(dust.z-.5)+.13*(fiber-.52)));
    float grain=texture2D(portGrain,vec2(u*1.71,p.y*.41)).r;
    float cut=groove(u*11.+.033*(fleck.g-.5),.027);
    float chipped=smoothstep(.64,.78,.24*dust.g+.27*fiber+.34*fleck.g+.15*grain+.09*cut);
    float worn=exp(-abs(p.y-2.96)*5.);
    float rub=pow(smoothstep(.51,.8,dust.z*.24+fleck.a*.32+grain*.13+fiber*.31),2.);
    vec3 exposed=mix(vec3(.078,.036,.014),vec3(.57,.296,.101),.81*fiber);
    paint=mix(enamel,exposed,clamp(chipped+.54*worn*rub,.0,1.));
    variation=.79+.22*noise+.26*(fiber-.5)+.08*(grain-.5)-.061*cut;
    rough=.47+.19*chipped+.13*worn+.07*dust.r;
    relief=.03*(fiber-.5)+.011*grain-.023*cut-.011*chipped;
  }else if(f==18.){
    float t=harbourClock.x;
    float u=fract(vArchUV.x*8.);
    float v=vArchUV.y;
    float core=exp(-13.*length(vec2((u-.47)*.38,v-.43-.04*sin(t*11.+p.z))));
    float mantle=.24+.53*sin(v*3.14159)+.41*core;
    localGlow=mix(vec3(1.,.371,.068),honey,core)*glow*lampEnergy(p.z)*mantle*mix(.67,1.,smoothstep(0.,18.,abs(p.z+6.)));
    if(p.z< -1590.){
      // Glass darkens towards the soot caught under the eave. The sky
      // and the opposite saloon remain on the cold outer panes.
      vec3 eye=normalize(cameraPosition-p);
      vec3 env=reflect(-eye,portN);
      float edge=pow(1.-max(0.,dot(eye,portN)),2.);
      float lip=1.-smoothstep(.0,.071,min(u,1.-u));
      float soot=smoothstep(.65,1.,v);
      float rib=1.-smoothstep(.013,.046,abs(fract(v*7.)-.5));
      float folded=.76+.13*sin(21.*v+.3*noise);
      float sky=.5+.5*smoothstep(-.27,.06,env.y);
      float salon=(1.-smoothstep(-.84,-.42,env.x))*smoothstep(-.54,-.16,env.y)*(1.-smoothstep(.04,.36,env.y));
      float strip=.56+.44*smoothstep(.12,.35,abs(fract(11.*env.x+.08*noise)-.5));
      vec3 exterior=vec3(.042,.064,.131)*sky*(.18+1.6*edge+.21*lip+.33*noise)+salon*strip*vec3(.13,.056,.02);
      float weather=1.-.46*soot-.15*(1.-smoothstep(.0,.18,v));
      float h=harbourClock.y;
      float coal=smoothstep(.67,.883,h)*(1.-smoothstep(.911,1.,h));
      vec2 axisToGlass=normalize(cameraPosition.xz-vec2(5.45,-1680.));
      float lateral=dot(p.xz-vec2(5.45,-1680.),vec2(-axisToGlass.y,axisToGlass.x));
      float burner=exp(-29.*length(vec2(.92*lateral,v-.294)));
      localGlow=localGlow*folded*weather*(.96-.37*lip+.055*rib+.31*core)+exterior*(.54+.29*weather)
               +coal*burner*vec3(.43,.093,.014);
    }
    paint=vec3(.042,.039,.035);
    rough=.13;
    metal=.46;
  }else if(f==20.){
    rough=.56;
    variation=.82+.28*noise;
  }
  float pierLight=0.;
  if(p.z< -1610.){
    vec3 lamp=vec3(5.45,5.7,-1680.);
    float k=lampEnergy(-1680.);
    vec3 d=lamp-p;
    float slat=.52+.48*smoothstep(.3,.97,abs(sin(4.*atan(d.z+.0001,d.x+.0001))));
    float poolOnBoards=smoothstep(.53,.92,portN.y)*slat;
    float shade=1.-.28*smoothstep(.08,.94,harbourClock.y);
    paint*=shade*vec3(.69,.76,.87);
    pierLight=pool(p,portN,lamp)*k*(8.91+14.9*poolOnBoards);
    float stripe=pow(max(0.,dot(portN,normalize(normalize(lamp-p)+normalize(cameraPosition-p)))),31.);
    localGlow+=poolOnBoards*k*stripe*vec3(.89,.41,.135);
  }else if(abs(p.z+6.)<30.&&p.x<0.&&p.x> -28.){
    pierLight=pool(p,portN,vec3(-5.45,5.7,-6.))*lampEnergy(-6.)*2.58;
    pierLight+=pool(p,portN,vec3(-6.,6.,4.))*lampEnergy(4.)*1.5;
    pierLight+=pool(p,portN,vec3(-6.,6.,-16.))*lampEnergy(-16.)*1.5;
  }
  if(p.z> -1500.&&f!=18.){
    float foot=1.-smoothstep(0.,.96,abs(p.y-1.66));
    float answer=pulse(p.z);
    localGlow+=paint*vec3(.41,.155,.035)*foot*answer;
  }
  diffuseColor.rgb=paint*variation*.76*(1.-.33*water);
  localGlow+=paint*pierLight*honey;
  localGlow+=paint*vec3(.02,.03,.054)*water;
`

export function newSurface(clock:T.Vector4){
  const grain=makeGrain(),profiles=silhouettes()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:0})
  material.onBeforeCompile=program=>{
    program.uniforms.portGrain={value:grain}
    program.uniforms.profiles={value:profiles}
    program.uniforms.harbourClock={value:clock}
    program.vertexShader=header+'attribute vec2 finish; attribute vec2 archUV;\n'+program.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vMasonry=position; vStoneNormal=normal; vFinish=finish; vArchUV=archUV;
    `)
    program.fragmentShader=brushes+program.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+colour)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=rough;')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=metal;')
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 dpdx=dFdx(-vViewPosition),dpdy=dFdy(-vViewPosition);
        vec3 dxn=cross(dpdy,normal),dyn=cross(normal,dpdx);
        float det=dot(dpdx,dxn);
        vec3 bump=sign(det)*(dFdx(relief)*dxn+dFdy(relief)*dyn);
        normal=normalize(normal-clamp(bump/max(abs(det),.0000001),vec3(-.46),vec3(.46))*.065*close);
      `)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=localGlow;')
  }
  return material
}
