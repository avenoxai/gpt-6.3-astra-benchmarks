import {skyflow,currents} from './air/skyflow'
import {rifts,fissure} from './whale/breach'
import {vapour} from './vapour'
import {underworld} from './below'
import * as T from 'three'
import {turbulence} from './turbulence'
import {type State,time,arch} from './sim'
import {smooth} from './route'
import type {lighting} from './light'
type Rig=ReturnType<typeof lighting>
const cloudFuncs=`
uniform float u,night,fogAmount,density,bridge;
uniform sampler2D field;
uniform vec3 fogC,seaLow,seaHigh,sunDir,disc,h;
uniform vec4 ship,rupture,companion,rift,rift2;
uniform vec2 coverBias;

${fissure}
vec2 boat(vec2 p){
 vec2 d=p-ship.xy;
 return vec2(dot(d,vec2(ship.z,ship.w)),dot(d,vec2(-ship.w,ship.z)));
}
float norm2(vec2 p){return dot(p,p);}
vec2 drift(vec2 p){
 return p+vec2(-u*.23,u*.86)+vec2(4.*sin(p.y*.021+u*.09),.44*cos(p.x*.087+u*.38));
}
float surface(vec2 xz,vec2 tex){
 vec4 a=textureLod(field,tex/121.,0.);
 vec4 b=textureLod(field,tex/59.+a.rg*.064,0.);
 vec2 local=boat(xz);
 float nearField=smoothstep(8.,45.,length(local*vec2(1.,.52)));
 float swell=(a.r-.5)*3.8+(b.g-.5)*1.35+(b.b-.55)*.87;
 float way=smoothstep(0.,2.,abs(local.x))*exp(-.16*abs(local.x))*exp(-.125*abs(local.y));
 return -.38+mix(.12,1.,nearField)*swell+way*.46;
}
`
const fragment=cloudFuncs+currents+`
varying vec3 p;
void main(){
 vec2 local=boat(p.xz);
 vec2 q=drift(p.xz);
 float distanceToEye=length(cameraPosition-p);
 vec3 v=normalize(cameraPosition-p);
 vec4 a=texture2D(field,q/121.);
 vec4 b=texture2D(field,q/59.+a.rg*.064);
 vec2 velocity=medium(p.xz);
 // Small filaments respond faster than the underlying condensation.
 vec2 crosswind=p.xz+.85*vec2(sin(p.z*.035+u*.22),cos(p.x*.041+u*.07));
 vec4 c=stream(crosswind+b.rg*2.8,velocity,u,23.,5.81,.43);
 vec4 fine=stream(crosswind+c.rg*.61,velocity,u+.676,9.42,3.78,.64);
 float finger=pow(clamp(fine.b+.31*c.a,.0,1.),3.6);
 float billow=a.r*.48+b.g*.27+c.g*.16+fine.g*.09;
 float billowEdge=1.-abs(billow-.49)*2.;
 float wisps=dot(vec4(a.b,b.b,c.b,fine.b),vec4(.16,.34,.35,.15));
 float r=distance(p.xz,h.xz);
 float wave=r-h.y*55.;
 float reveal=smoothstep(.0,.175,h.y)*(1.-smoothstep(3.,5.4,h.y));
 float cut=cutAt(p.xz) - (billow-.5)*12.-(wisps-.5)*4.;
 float smallCut=calfAt(p.xz)-(billow-.5)*3.;
 vec2 gap=(p.xz-rift.xy)*rift.wz;
 float gulf=coverBias.x+(length(gap)-1.)/max(.002,rift.w)-(billow-.5)*18.-(wisps-.5)*5.;
 vec2 farGap=(p.xz-rift2.xy)*rift2.wz;
 float gulf2=coverBias.y+(length(farGap)-1.)/max(.002,rift2.w)-(billow-.5)*18.-(wisps-.5)*5.;
 float hole=min(min(cut,smallCut),min(gulf,gulf2));
 float dissolve=smoothstep(-3.6,5.2,hole+(fine.g-.5)*2.71);
 if(dissolve<.004)discard;
 float edge=1.-smoothstep(.1,7.,hole);
 float shroud=rupture.w*exp(-abs(cut-3.)*.088)+companion.w*exp(-abs(smallCut-1.)*.34);
 float ring=exp(-abs(cut-11.-6.*billow)*.48)*rupture.w;

 vec3 norm=normalize(cross(dFdx(p),dFdy(p)));
 float diffuse=clamp(dot(norm,sunDir),0.,1.);
 float solar=pow(max(dot(-v,sunDir)*.5+.5,0.),14.);
 float dusk=1.-night*.75;
 vec2 al=normalize(sunDir.xz);
 float front=texture2D(field,(q+al*2.1)/59.+a.rg*.064).g;
 float scattering=clamp(.55+(b.g-front)*1.72+(wisps-.48)*.82,.0,1.);
 float shade=clamp(.42*(billow-.24)+.57*scattering+diffuse*.2,.0,1.);
 vec3 col=mix(seaLow*.84,seaHigh*1.16,shade*shade);
 col+=disc*(solar*.19+.016)*dusk*pow(shade,2.3);
 col*=.73+.39*wisps+.18*(fine.r-.5);
 col+=vec3(.27,.32,.51)*(.18*edge+.053*pow(max(wisps,0.),2.));
 // Darken the airy contact at the keel, cast the late long shadow to port.
 vec2 shadowPos=boat(p.xz+sunDir.xz*8.);
 float shadow=exp(-norm2(shadowPos/vec2(5.2,13.6)))*.56;
 float ao=exp(-norm2(local/vec2(3.8,11.)))*.69;
 col*=1.-max(shadow,ao);
 float glow=exp(-abs(local.x)*.31-abs(local.y)*.105);
 col+=vec3(.27,.074,.013)*glow*(.45+billow)*smoothstep(1.,3.,abs(local.x));
 col+=vec3(.067,.119,.18)*finger*(.08+.67*shade)*smoothstep(2.7,6.6,length(velocity));
 col*=1.-.47*bridge;
 vec3 foam=mix(vec3(.083,.362,.57),vec3(.46,.57,.81),clamp(.25+wisps,0.,1.));
 col+=foam*(shroud*(.014+.21*billow+.25*wisps)+.23*ring)*(.31+.68*wisps+fine.r*.29);
 col+=vec3(.18,.139,.08)*shroud*shroud*.18;
 // Sound fronts travel independently of the ship. Inner fine rings are secondary echoes.
 vec3 ping=vec3(.65,.78,.71)*reveal*(.18+.82*wisps);
 col+=ping*(.76*exp(-abs(wave+1.8*billow)*1.35)+.32*exp(-abs(wave+5.+.9*billow)*1.52)+.07*exp(-abs(wave+2.)*.13));
 col+=vec3(.025,.071,.131)*edge*(.48+.52*cos(hole*.25))*billowEdge;
 col=mix(col,fogC,1.-exp(-distanceToEye*distanceToEye*density*density*.8));
 gl_FragColor=vec4(col,dissolve);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
const vertex=cloudFuncs+`
varying vec3 p;
void main(){
 vec2 xz=position.xz+cameraPosition.xz;
 vec2 tex=drift(xz);
 float y=surface(xz,tex);
 vec4 a=textureLod(field,tex/121.,0.);
 float cut=cutAt(xz)-(a.r-.5)*7.-(a.g-.5)*2.5;
 float bump=1.-smoothstep(0.,9.,abs(cut-4.));
 float dip=1.-smoothstep(-2.,4.,cut);
 float canyon=coverBias.x+(length((xz-rift.xy)*rift.wz)-1.)/max(.002,rift.w)-(a.r-.5)*9.;
 float canyon2=coverBias.y+(length((xz-rift2.xy)*rift2.wz)-1.)/max(.002,rift2.w)-(a.r-.5)*9.;
 float wall=1.-smoothstep(-2.,5.,min(canyon,canyon2));
 float wave=length(xz-h.xz)-h.y*55.;
 float echo=smoothstep(.0,.28,h.y)*(1.-smoothstep(2.6,5.,h.y));
 y+=echo*(.51*exp(-abs(wave)*.62)-.37*exp(-abs(wave+2.)*.48));
 float small=calfAt(xz);
 float shortWave=companion.w*(1.-smoothstep(0.,2.6,abs(small-1.6)));
 float roll=sin(cut*.89-u*4.1+a.b*3.)*exp(-abs(cut-4.)*.105);
 y+=(bump*(.59+a.g*3.07+a.b*1.85)+roll*.56)*rupture.w;
 y+=shortWave*(.21+a.g*.97)-dip*2.73-wall*(1.6+a.g*2.3);
 p=vec3(xz.x,y,xz.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
export function clouds(scene:T.Scene,rig:Rig){
 const below=underworld(scene),flow=skyflow()
 const uniforms={coverBias:{value:new T.Vector2()},strata:{value:flow.field},rift:{value:new T.Vector4()},rift2:{value:new T.Vector4()},...rig.uniforms,field:{value:turbulence()},u:{value:0},bridge:{value:0},h:{value:new T.Vector3()},
  ship:{value:new T.Vector4()},rupture:{value:new T.Vector4(0,0,-100,0)},companion:{value:new T.Vector4(0,0,-100,0)}}
 const drape=vapour(scene,uniforms)
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide,transparent:true,depthWrite:true})
 material.forceSinglePass=true
 const n=242
 const geometry=new T.PlaneGeometry(2,2,n,n).rotateX(-Math.PI/2)
 const pos=geometry.attributes.position
 const expand=(x:number)=>x*49+x**3*150+x**9*845
 for(let i=0;i<pos.count;i++)pos.setXYZ(i,expand(pos.getX(i)),0,expand(pos.getZ(i)))
 const sea=new T.Mesh(geometry,material);sea.frustumCulled=false;sea.renderOrder=3.25
 scene.add(sea)
 return (g:State,height:number)=>{
  const t=time(g)
  flow.update(t)
  uniforms.u.value=t;uniforms.h.value.set(g.hx,t-g.horn,-g.hs)
  uniforms.ship.value.set(g.x,-g.s,Math.cos(g.a),Math.sin(g.a))
  uniforms.bridge.value=arch(g)
  const part=smooth(-5.2,-2.82,t)*(1-smooth(1.7,9.,t))
  const spans=[
   [8,1,22*part,31*part],
   [82,171,21,54],[-30,294,30,73],[167,503,31,67],
   [-49,637,20,72],[339,742,36,80],[110,988,24,48],
   [-45,1165,35,62],[52,1464,32,50],[18,1765,27,53],[-73,1902,55,92],
   [-16,2027,22,64]
  ].map(([x,s,a,b])=>{
   const d=Math.hypot(x-g.x,s-g.s)
   const screen=1-smooth(132,227,d)
   return [x,s,a*screen,b*screen]
  }).filter(r=>r[2]>1.)
  spans.sort((a,b)=>Math.hypot(a[0]-g.x,a[1]-g.s)-Math.hypot(b[0]-g.x,b[1]-g.s))
  for(const [i,name] of (['rift','rift2'] as const).entries()){
   const [x,s,rx,rz]=spans[i]||[0,9999,3,3]
   uniforms[name].value.set(x,-s,1/rz,1/rx)
   // The depression and its turbulent lip are wider than a newborn tear.
   // Fade those distances in together, before a slot crosses the visibility threshold.
   uniforms.coverBias.value.setComponent(i,17.5*(1-smooth(1.,6.6,rx)))
  }
  drape.visible=spans.length>0||g.mother>=0||g.child>=0
  below(g,height,drape.visible,uniforms)
  rifts(g,uniforms.rupture.value,uniforms.companion.value)
 }
}
