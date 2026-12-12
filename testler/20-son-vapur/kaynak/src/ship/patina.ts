import * as T from 'three'
import {turbulence} from '../turbulence'

export function chalked(material:T.MeshStandardMaterial){
 material.color.setHex(0x3a3641)
 material.roughness=.686
 material.onBeforeCompile=s=>{
  s.uniforms.seaSalt={value:turbulence()}
  s.vertexShader='varying vec3 rubber;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rubber=position;')
  s.fragmentShader='varying vec3 rubber; uniform sampler2D seaSalt;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float r=length(rubber.xz);
   float a=atan(rubber.z,rubber.x);
   float angle=a*0.15915494;
   vec4 salt=texture2D(seaSalt,rubber.xz*1.71+rubber.y);
   vec4 grit=texture2D(seaSalt,rubber.xz*.35);
   float water=1.-smoothstep(-.49,-.107,rubber.x);
   float grooves=pow(.5+.5*cos(168.*a),5.);
   float stamp=smoothstep(.287,.297,r)*(1.-smoothstep(.321,.334,r));
   float scuff=pow(salt.a,3.)*smoothstep(.46,.74,grit.g);
   float tread=(1.-smoothstep(.0,.22,abs(sin(a*31.+2.6*abs(rubber.y))))) * smoothstep(.419,.47,r);
   float ash=.63+.69*grit.r+.27*salt.g+.12*grooves+.25*stamp-.41*tread;
   diffuseColor.rgb*=ash;
   diffuseColor.rgb+=.036*scuff;
   diffuseColor.rgb+=vec3(.007,.008,.014)*smoothstep(.332,.427,r);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(.69+.15*(salt.g-.5)-.21*water+.18*tread,.31,.88);
  `)
 }
}
