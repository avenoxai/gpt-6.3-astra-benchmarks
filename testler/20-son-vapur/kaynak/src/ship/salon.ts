import {coastPrint} from './trimmings'
import * as T from 'three'
import type {Builder,P} from './craft'
import {random} from '../route'
import {artwork,grain} from './surfaces'

// Between the two rows of windows is a real cabin with a narrow central service passage.
// Light gathers under the lamps. The material keeps their local coordinates as the hull rolls.
function cabin(name:string,color:number,emission:number,power:number,cloth=false){
 const canvas=cloth?artwork(192,256,(q,w,h,r)=>{
  q.fillStyle='#ffefda';q.fillRect(0,0,w,h)
  for(let i=0;i<10;i++){
   q.fillStyle='rgba(96,28,15,.16)'
   q.fillRect(i*19,0,1+r()*3,h)
  }
  for(const y of [2,h-7,h-12]){
   q.fillStyle='#f9b65e';q.fillRect(0,y,w,4)
  }
  grain(q,w,h,r,19)
 }):null
 const mat=new T.MeshStandardMaterial({color,roughness:.82,emissive:emission,emissiveIntensity:power,map:canvas,
  emissiveMap:canvas,side:T.DoubleSide})
 mat.name=name
 mat.onBeforeCompile=p=>{
  p.vertexShader='varying vec3 interior;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n interior=position;')
  p.fragmentShader='varying vec3 interior;\n'+p.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec3 d=vec3((abs(interior.x)-1.45)*.47,interior.y-3.76,mod(interior.z+6.49,1.88)-.94);
   float light=1./(.37+2.1*dot(d,d));
   float i=floor((interior.z+6.49)/1.88);
   float power=.71+.38*cos(i*3.61+sign(interior.x)*1.7);
   totalEmissiveRadiance*=power*(.19+light*.96);
   diffuseColor.rgb*=.47;
   diffuseColor.rgb+=pow(light,.77)*vec3(.21,.093,.025)*power;
  `)
 }
 return mat
}

export function lounge(b:Builder){
 const {m,rod,bead,box,patch,turned}=b
 const print=coastPrint(),rng=random(1495)
 const timber=cabin('Salon cilası',0x8d4b27,0xf38731,.14)
 const shade=cabin('Keten abajur',0xffeacd,0xffc570,2.23)
 shade.userData.noShadow=true
 const lining=cabin('Keten duvar',0xeba977,0xffae56,1.11)
 const cloth=cabin('Güneşlik',0x682426,0xff893b,.38,true)
 const glass=new T.MeshStandardMaterial({color:0x282941,transparent:true,opacity:.185,metalness:.18,
  envMapIntensity:2.44,roughness:.122,depthWrite:false,side:T.DoubleSide})
 glass.forceSinglePass=true;glass.name='Salon camları'
 glass.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     diffuseColor.a+=.47*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     #include <opaque_fragment>
   `)
 }
 // Corner mullions, kick rail, window head and sills are separate pieces.
 box(m.cream,[0,2.142,.55],[4.178,.319,13.54],.05)
 box(m.cream,[0,4.017,.55],[4.178,.279,13.54],.033)
 for(const z of [-6.151,7.25])box(m.cream,[0,3.32,z],[4.177,1.18,.138],.027)
 box(lining,[0,3.312,.54],[.722,1.494,13.32])
 box(timber,[0,2.293,.5],[4.03,.051,13.22])
 box(timber,[0,3.875,.5],[4.03,.029,13.22])
 for(const side of [-1,1]){
   const x=2.115*side
   box(m.cream,[2.014*side,2.52,.55],[.151,.516,13.454])
   box(timber,[1.971*side,2.749,.55],[.172,.048,13.443])
   box(m.oak,[side*.366,2.712,.62],[.094,.846,13.26])
   box(m.trim,[side*.382,3.117,.62],[.069,.046,13.28])
   for(let n=0;n<7;n++){
    const z=-5.62+n*1.88
    const p=.416*side
    box(timber,[p,3.495,z],[.057,.419,.57])
    box(m.brass,[p+side*.03,3.495,z],[.011,.392,.538])
    patch(print,1,1,(u,v)=>[p+side*.037,3.314+.36*v,z+side*(.5-u)*.501,u,v])
   }
   for(const z of [-6.03,7.117])box(m.cream,[side*1.993,3.314,z],[.192,1.164,.172])
   for(let i=0;i<=14;i++){
    const z=-6.02+.94*i
    box(m.cream,[2.009*side,3.311,z],[.16,1.184,.232])
    box(timber,[.399*side,3.324,z],[.091,1.17,.074])
   }
   for(let j=0;j<14;j++){
    const z=-5.55+.94*j
    const closed=side>0?[1,6,10]:[2,7,8,12]
    const open=!closed.includes(j)
    // Glass is recessed into a frame, not an opaque projection on a box.
    for(const h of [-1,1]){
     box(m.oak,[x,3.331+h*.588,z],[.073,.068,.821])
     box(m.oak,[x,3.331,z+h*.384],[.073,1.114,.058])
     box(m.brass,[x+side*.026,3.331+h*.551,z],[.007,.009,.702])
    }
    if(!open){
     box(m.pane,[2.14*side,3.33,z],[.01,1.114,.711])
    }else{
     patch(glass,1,1,(u,v)=>[2.136*side,2.775+v*1.114,z+(u-.5)*.71,u,v])
     for(const dir of [-1,1]){
      const width=.082+rng()**2*.346
      const yGather=.34+rng()*.21
      const wave=1.18+rng()*3.42
      const edge=(u:number,v:number):P=>{
       const fall=u*Math.abs(v-yGather)
       const pleat=Math.cos(u*Math.PI*6.7+.17*Math.cos(v*wave))*.029
       const inward=.004+u*(width*(.51+Math.pow(Math.abs(v-yGather),1.53)*1.09))
       return [side*(2.012+pleat-.035*fall),2.731+1.175*v,z+dir*(.388-inward)]
      }
      patch(cloth,13,7,(u,v)=>[...edge(u,v),u,v])
      const loop=edge(1,yGather)
      rod(m.brass,[side*2.058,loop[1],z+dir*.35],[side*2.058,loop[1],loop[2]-.005*dir],.008,6)
     }
    }
    if(j%2===0){
     box(timber,[side*1.136,2.535,z+.449],[1.567,.129,.45],.032)
     box(timber,[side*1.136,2.796,z+.696],[1.567,.563,.085],.026).rotation.x=.13
     box(m.trim,[side*1.136,3.057,z+.746],[1.578,.063,.081],.023)
     for(const px of [.48,1.798])box(m.iron,[side*px,2.836,z+.37],[.05,.063,.49])
     if(open){
      const a=side*1.446
      rod(m.bronze,[a,3.697,z],[a,3.917,z],.022)
      turned(shade,[a,3.702,z],[[.101,-.026],[.125,.01],[.073,.133],[0,.139]],12)
      bead(m.lamp,[a,3.681,z],[.044,.056,.044],10)
     }
    }
   }
 }
 const coat=new T.MeshStandardMaterial({color:0x242332,roughness:.94,emissive:0x1b0d0d})
 coat.name='Yolcuların paltoları'
 const face=new T.MeshStandardMaterial({color:0x593326,emissive:0x442419,roughness:.92})
 face.name='Yolcular'
 // Seated figures in half-light. A few different profiles and headwear, leaving empty benches.
 for(const [side,index,style] of [[1,2,0],[1,4,1],[1,12,2],[-1,0,1],[-1,6,2],[-1,10,0]]){
   const x=side*(style===1?1.212:1.547),z=-5.55+.94*index+.255
   const y=3.315+(style===1?-.04:style===2?.013:0)
   const fx=x+side*.036,fz=z-.082
   const profile=turned(coat,[x,2.625,z],[[.186,-.094],[.172,.267],[.216,.466],[.192,.518],[.089,.578],[.078,.627]],12)
   profile.scale.z=.69
   profile.rotation.x=-.073
   turned(face,[fx,y,fz],[[.021,-.116],[.062,-.089],[.086,-.036],[.091,.051],[.064,.094],[0,.107]],14).scale.z=1.135
   bead(face,[fx+side*.052,y-.029,fz-.079],[.025,.027,.032],8)
   turned(coat,[fx-side*.007,y,fz+.014],[[.08,-.003],[.096,.021],[.093,.076],[.075,.106],[0,.122]],16).scale.z=1.151
   bead(coat,[fx-side*.026,y-.002,fz+.064],[.081,.086,.064],11)
   turned(coat,[fx,y+.067,fz],[[.106,-.009],[.114,.001],[.093,.018]],16).scale.z=1.24
   if(style===0){
    turned(coat,[fx,y+.073,fz],[[.126,-.004],[.132,.006],[.094,.013],[.085,.086],[.053,.092],[0,.091]],16).scale.z=1.23
   }else if(style===1){
    turned(m.crimson,[fx,y+.062,fz],[[.108,-.016],[.11,.021],[.098,.065],[.059,.106],[0,.115]],14)
    bead(m.crimson,[fx,y+.184,fz],[.036,.036,.036],8)
   }
   const scarf=style===2?m.teak:m.crimson
   turned(scarf,[x,y-.118,z-.052],[[.098,-.021],[.127,.024],[.112,.059],[.08,.049]],12).scale.z=.86
   for(const arm of [-1,1]){
    rod(coat,[x+arm*.097,2.686,z+.043],[x+arm*.11,2.656,z-.39],.088,10)
    bead(coat,[x+arm*.11,2.655,z-.39],[.084,.085,.086],10)
    rod(coat,[x+arm*.11,2.656,z-.39],[x+arm*.099,2.311,z-.43],.075,9)
    bead(face,[x+.106*arm,2.726,z-.367],[.044,.043,.079],8)
    const a:P=[x+.163*arm,y-.213,z-.028],q:P=[x+.214*arm,2.827,z-.142]
    rod(coat,a,q,.069,9);bead(coat,a,[.077,.078,.074],9)
    rod(coat,q,[x+.106*arm,2.726,z-.337],.067,9)
    bead(coat,q,[.066,.068,.069],8)
   }
 }
}
