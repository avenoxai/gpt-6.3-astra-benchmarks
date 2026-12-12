import * as T from 'three'
import {turbulence} from '../../turbulence'

const vars=`
 varying vec3 strataPoint;
 varying vec3 grainPoint;
 varying vec3 strataNormal;
 varying float stoneType;
`
const noise=`
 uniform sampler2D mineral;
 uniform vec3 beacon;
 uniform vec4 front;
 vec4 outcrop(vec3 p,vec3 weights){
   return texture2D(mineral,p.xy)*weights.z+texture2D(mineral,p.zy)*weights.x+texture2D(mineral,p.xz)*weights.y;
 }
 float bed(float x,float width){
   float filterWidth=fwidth(x);
   float seam=abs(fract(x-.5)-.5);
   return (1.-smoothstep(.0,width+filterWidth*.57,seam))*(1.-smoothstep(.158,.537,filterWidth));
 }
`
const varnish=`
 vec3 pStone=strataPoint;
 vec3 nStone=normalize(strataNormal);
 vec3 axis=pow(abs(nStone),vec3(4.));
 axis/=max(.001,axis.x+axis.y+axis.z);
 vec4 mass=outcrop(grainPoint*.023,axis);
 vec4 grains=outcrop((grainPoint+mass.agr*.267)*.165,axis);
 vec4 fine=outcrop(grainPoint*.746+grains.aga*.052,axis);
 float mottling=dot(vec3(mass.g,grains.a,fine.r),vec3(.47,.32,.21));
 float wetness=1.-smoothstep(.56,4.47,pStone.y+(mottling-.5)*3.36-2.57*(1.-abs(nStone.y)));
 vec3 direction=vec3(.254*front.w,1.,-.168);
 float fault=dot(pStone,direction);
 float bedding=.814*fault+mass.r*.92+.19*grains.g+.177*mass.b;
 float joint=bed(.356*pStone.x+.083*pStone.y+.397*pStone.z+.429*mass.b+.091*grains.r,.023);
 float gash=bed(bedding,.059);
 float flake=bed(bedding*3.16+grains.r*.28,.092);
 float salt=bed(.413*bedding+.092*mass.g,.076)*smoothstep(.409,.615,grains.r);
 float ochre=smoothstep(.488,.716,mass.r+.14*(grains.a-.5)+.037*flake);
 float lichen=smoothstep(.37,.96,nStone.y)*smoothstep(.485,.776,mottling+.257*(grains.b-.55));
 vec3 pigment=mix(diffuseColor.rgb,vec3(.113,.062,.042),.677*ochre);
 pigment=mix(pigment,vec3(.208,.178,.117),.59*lichen+.49*salt);
 float contrast=.55+1.04*mottling+.173*(mass.b-.49)+.233*(fine.g-.529);
 pigment*=contrast*(1.-.433*gash-.14*flake)*(1.-.32*wetness)*(1.-.535*joint);
 vec3 illumination=normalize(vec3(-.5,.54,.85));
 float mica=pow(max(.0,fine.g+.1*mass.a),8.)*smoothstep(.12,.91,dot(illumination,nStone));
 pigment+=vec3(.065,.077,.099)*mica;
 float cliff=1.-step(.5,stoneType);
 diffuseColor.rgb=mix(diffuseColor.rgb*(.66+.54*grains.a),pigment,cliff);
 float relief=.165*(mass.g-.5)+.058*(grains.r-.5)+.009*(fine.a-.5)-.028*gash-.009*flake-.018*joint;
 float roughnessStone=clamp(.731-wetness*.264+.213*(mass.b-.53)-.127*salt,.363,.784);
 roughnessFactor=mix(.39,roughnessStone,cliff);
 metalnessFactor=mix(.594,.12+.109*wetness,cliff);
`
const shading=`
 vec3 sdx=dFdx(-vViewPosition),sdy=dFdy(-vViewPosition);
 vec3 r1=cross(sdy,normal),r2=cross(normal,sdx);
 float det=dot(sdx,r1);
 vec3 bump=(dFdx(relief)*r1+dFdy(relief)*r2)*(sign(det)/max(.000001,abs(det)));
 normal=normalize(normal-.676*cliff*bump/(1.+.37*length(bump)));
 vec3 lampDelta=beacon-pStone;
 float redSpill=max(0.,dot(normalize(lampDelta),nStone))/
     (.24+.97*dot(lampDelta,lampDelta));
 float sunken=1.-smoothstep(.9,2.54,pStone.y+.27*(mass.g-.49));
 vec3 warm=vec3(1.,.025,.004);
 float lens=step(1.5,stoneType);
 float flare=.052+1.37*front.x;
 float glassBands=1.-.521*bed(lampDelta.y*8.4+.53,.14);
 float hot=2.61*glassBands*(1.-smoothstep(.176,.333,abs(lampDelta.y)));
 totalEmissiveRadiance+=warm*flare*(.214*redSpill+lens*hot);
 float pulseDistance=dot(strataPoint.xz,vec2(cos(front.z),sin(front.z)))-front.y;
 float reflected=exp(-abs(pulseDistance+strataPoint.y*.63)*.935);
 totalEmissiveRadiance+=cliff*vec3(.032,.052,.091)*sunken*(.34+mass.g);
 totalEmissiveRadiance+=vec3(.16,.245,.282)*cliff*reflected*(salt+.134+grains.a*.423);
`

export function mineral(light:T.Vector3,side:number){
  const response=new T.Vector4(0,0,0,side)
  const material=new T.MeshStandardMaterial({vertexColors:true})
  material.name='Islak bazalt • mika ve demir oksit'
  material.onBeforeCompile=program=>{
    Object.assign(program.uniforms,{beacon:{value:light},front:{value:response},mineral:{value:turbulence()}})
    program.vertexShader=vars+'attribute float ore;\n'+program.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      strataPoint=position;
      grainPoint=position+vec3(.427*modelMatrix[3].x,.384*modelMatrix[3].x,mod(modelMatrix[3].z,318.));
      strataNormal=normal;
      stoneType=ore;
    `)
    program.fragmentShader=vars+noise+program.fragmentShader
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+varnish)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+shading)
  }
  return {material,response}
}
