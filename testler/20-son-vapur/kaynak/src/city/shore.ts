import * as T from 'three'
import { District } from './stone'
import { pine,cliff } from './skyline'
import { center, tangent, width, smooth } from '../route'

const {PI,sin,cos}=Math
const frame=0x553734,ash=0xbca084,cream=0xe6ceab,bronze=0xb68348,lead=0x334a52
const timber=[0xb5a690,0xb58668,0xa35246,0xd2b18d,0xd6c5a3,0x8f4945]
const iron=0x35333a

function screen(a:District,x:number,y:number,z:number,shutters:boolean,dark:boolean){
  const r=a.r
  const on=r()>.38
  const paint=dark?0xd7bd99:frame
  a.box(paint,x,y,z,1.31,2.52,.13)
  a.pane(on?a.pick([0xffaf61,0xffb469,0xffdf92]):0x262c33,x,y,z+.078,1.10,2.22,on?.28+.49*r():0)
  a.box(paint,x,y-1.23,z,1.6,.13,.33)
  a.nearby=true
  a.box(paint,x,y,z+.09,.067,2.32,.061)
  a.box(paint,x,y+.49,z+.09,1.15,.072,.06)
  if(shutters){
    const c=dark?0x344948:0x45635c
    for(const side of [-1,1]){
      a.box(c,x+side*.854,y,z+.045,.37,2.38,.15,side*.14)
      if(on)a.pane(0xf2c997,x+side*.45,y-.25,z+.091,.13,1.51,.39)
    }
  }
  a.nearby=false
}

function residence(a:District,h:number,w:number,c:number,index:number){
  const r=a.r
  const z=-7.2
  const roof=a.pick([0x8a4335,0x763b34,0xa75b43,0x8d453b])
  const trim=c===0x8f4945||c===0xa35246?cream:0x67493d
  a.box(c,0,2.12+h*.5,z-5.4,w,h,10.8,0,4)
  a.box(trim,0,h+2.14,z-5.4,w+1.45,.36,12.32)
  a.frustum(roof,0,h+3.67,z-5.4,w+1.62,2.85,12.68,.42,4,2)
  for(const side of [-1,1]){
    a.box(trim,side*(w*.5-.19),h*.5+2.13,z,.41,h,.29)
    a.box(0x895042,side*w*.34,h+4.04,z-5.53,.91,3.54,.91)
    a.box(ash,side*w*.34,h+5.87,z-5.53,1.09,.24,1.09)
  }
  const floors=Math.round(h/3.7)
  const bays=Math.floor((w-6.7)/4.56)
  for(let j=0;j<floors;j++){
    const y=h+2.03-(j+.5)*h/floors
    a.box(trim,0,y-h/floors*.5,z,w+.13,.21,.42)
    for(const side of [-1,1])for(let k=0;k<bays;k++){
      screen(a,side*(4.71+k*2.17),y,z+.085,true,trim===cream)
    }
    if(j===0||j===1&&floors>2){
      a.box(c,0,y,z+.97,6.77,h/floors,2.02,0,4)
      a.box(trim,0,y-h/floors*.5,z+1,6.87,.21,2.4)
      for(const side of [-1,1])a.box(trim,side*3.27,y,z+1.98,.31,h/floors,.31)
      for(let k=-1;k<=1;k++)screen(a,k*1.84,y,z+2.07,false,trim===cream)
      if(j===0){
        a.box(frame,0,h+2.13,z+1.01,7.72,.34,3.7)
        a.frustum(roof,0,h+2.92,z+1.01,7.85,1.32,3.74,.32,4,2)
      }
    }else {
      a.box(0x3b302c,0,y-.08,z+.23,2.41,3.24,.52)
      a.pane(0xf6bf86,0,y+.34,z+.513,1.74,1.89,.42)
      a.box(frame,0,y-.08,z+.55,.13,3.21,.12)
      for(const side of [-1,1]){
        a.box(cream,side*2.68,y,z+1.58,.28,3.97,.28)
        a.rail(frame,[side*1.8,y+.38,z],[side*1.8,y+1.72,z+1.81],.17)
        a.beacon(0xffad55,side*2.68,y+.5,z+1.88,.29,.64,.96)
      }
    }
  }
  // A return facade is visible almost head-on during the first and last curve.
  for(const side of [-1,1]){
    const sideX=side*w*.5
    const turn=side*PI*.5
    for(let j=0;j<floors;j++){
      const y=h+2.03-(j+.5)*h/floors
      a.box(trim,sideX,y-h/floors*.5,z-5.33,.34,.216,10.82)
      for(let k=0;k<3;k++){
        const pz=z-2.17-k*3.06
        const open=(k+2*j+index)%4<2
        a.box(frame,sideX+side*.045,y,pz,.16,2.51,1.53)
        a.pane(open?0xffc988:0x302d35,sideX+side*.14,y,pz,1.26,2.22,open?.56:0,turn)
        a.box(trim,sideX+side*.08,y-1.25,pz,.41,.148,1.84)
        a.nearby=true
        a.box(frame,sideX+side*.16,y,pz,.066,2.27,.086)
        a.box(frame,sideX+side*.16,y+.536,pz,.067,.092,1.31)
        a.nearby=false
      }
    }
  }
  if(index%3===0){
    a.box(0x694031,0,5.61,-4.38,w*.87,.278,4.49)
    a.frustum(0x6d473a,0,6.1,-4.28,w*.88,.833,4.87,.82,4,2)
    for(let k=-3;k<=3;k++){
      a.box(trim,k*w*.132,3.97,-2.21,.21,3.61,.24)
      a.box(ash,k*w*.132,2.61,-2.21,.324,.91,.33)
    }
  }
  if(index%2===1){
    a.box(cream,0,h+1.94,-4.62,7.25,.18,1.31)
    a.box(iron,0,h+2.6,-4.06,7.23,.13,.15)
    for(let k=-5;k<=5;k++)a.box(iron,.681*k,h+2.27,-4.06,.079,.73,.08)
  }
  // A two-tier timber landing, with a wet band and narrow sheds at the cloud line.
  a.box(0x60514d,0,-1.95,-12,w+7,7.8,24,0,1)
  a.box(ash,0,2,-11.92,w+7.16,.31,24.44)
  a.box(0x534340,0,.42,.18,w+7.06,.76,.27)
  a.box(0x855d45,0,1.33,1.71,6.85,.31,3.94)
  for(let k=-1;k<=1;k++)a.box(0xb28c66,0,1.69-k*.22,.98+k*.32,5.8,.21,.38)
  for(const side of [-1,1]){
    a.box(0x614136,side*(w*.27+1.8),2.88,-.17,w*.5-1.93,.12,.12)
    for(let k=0;k<w*.5-2;k++){
      a.box(iron,side*(3.43+k),2.52,-.17,.083,.82,.085)
    }
    for(const x of [3,8,w/2+1]){
      const z=x===3?3.43:.34
      a.frustum(0x463835,x*side,.46,z,.44,5.23,.44,.87,8,1)
      a.frustum(0xd6b87d,x*side,3.05,z,.46,.13,.46,1,8)
    }
  }
}

export function waterfront(a:District,s:number,side:number,index:number){
  const angle=tangent(s,true)
  const x=center(s,true)+side*(width(s,true)+12+4*Math.abs(Math.tan(angle)))
  a.origin(x,s,-side*PI/2-angle)
  const w=[22.4,17.1,20.8,25.4,17.5,23.1][index%6]
  const c=timber[index%timber.length]
  residence(a,[8.77,11.42,7.23,7.84,10.72,8.15][index%6],w,c,index)
  cliff(a,0,1.38,-23,w+16,27,44)
  for(let j=0;j<9;j++){
    const px=(a.r()-.5)*(w+9)
    pine(a,px,1.1,-23+a.r()*7,8+a.r()*10,j%4===0)
  }
  for(const edge of [-1,1])pine(a,edge*(w*.5+1.91),2.03,-7.96,14+a.r()*4,true)
}

const lanternRise=5.12
export function lighthouse(a:District,x:number,s:number){
  a.origin(x,s,1.05)
  cliff(a,0,3.3,0,43,35,62)
  const cy=(c:number,y:number,r:number,l:number,t=1,n=12)=>a.frustum(c,0,y,0,r,l,r,t,n,1)
  const light=0xffbf62
  cy(0x7e6d60,4.8,19.4,4,.83,12)
  cy(ash,6.86,16.93,.53)
  cy(0xd0b794,12.12+lanternRise*.5,10.54,10.8+lanternRise,.72,8)
  cy(0x913726,15.19,9.11,1.14,.982,8)
  cy(0x715647,14.64,9.16,.18,1,8)
  cy(cream,15.78,9.07,.16,1,8)
  cy(0x66514b,11.87,9.96,.26,.996,8)
  for(let j=0;j<12;j++){
    const theta=(j+.5)*PI/6
    a.pane(iron,4.91*sin(theta),10.25,4.91*cos(theta),1.14,2.26,0,theta)
  }
  a.origin(x,s,1.05,lanternRise)
  cy(0x874137,13.31,9.18,1.91,.939,8)
  cy(0x874137,15.84,8.35,.29,.996,8)
  cy(0x715647,17.49,7.74,.93,1.3)
  cy(cream,18.11,10.5,.48)
  a.origin(x,s,1.05)
  cy(0xac8c72,7.27,11.62,.42,.94,8)
  cy(cream,7.81,10.89,.29,.93,8)
  a.origin(x,s,1.05,lanternRise)
  cy(0x755741,14.54,8.96,.19,.98,8)
  cy(0x755741,12.23,9.45,.19,.98,8)
  cy(0x433a3e,17.74,10.8,.16)
  a.origin(x,s,1.05)
  for(const side of [-1,1]){
    a.rail(bronze,[side*.72,7.22,4.96],[side*.72,9.7,4.63],.12)
    for(let j=0;j<7;j++)a.box(0x312a2a,side*.42,7.16+j*.28,4.94-j*.04,.81,.29,.63)
  }
  a.box(0x3d2c28,0,8.58,4.81,1.42,2.55,.16)
  a.pane(0xffc670,0,9.16,4.91,.89,.69,.67)
  a.box(0x473e39,0,9.99,4.89,2.21,.16,1.23)
  a.origin(x,s,1.05,lanternRise)
  cy(0x77352b,19.92,9.1,3.38,1,8)
  cy(lead,21.72,11.4,.58)
  cy(lead,22.74,11.2,1.71,.43)
  cy(bronze,23.52,5.86,.38)
  a.beacon(0xffd58c,0,24.99,0,3.69,2.7,4.3)
  cy(lead,26.36,5.84,.38)
  cy(lead,26.73,5.53,.41,.78)
  cy(lead,27.38,4.08,.87,.91)
  cy(lead,28.04,3.74,.72,.58)
  cy(lead,28.92,2.17,1.27,.2)
  cy(bronze,31,.29,4.6,.37,8)
  cy(bronze,30.16,.84,.51,.93,10)
  for(let i=0;i<16;i++){
    const p=i/16*2*PI,sn=sin(p),cs=cos(p)
    a.box(iron,5.07*sn,18.78,5.07*cs,.07,1.15,.07)
    a.rail(iron,[5.07*sn,19.29,5.07*cs],[5.07*sin(p+PI/8),19.29,5.07*cos(p+PI/8)],.088)
    a.box(frame,1.93*sn,25,1.93*cs,.11,2.79,.11)
    if(i%2===0){
      a.pane(light,4.22*sn,19.91,4.22*cs,2.31,2.26,.91,p)
      a.pane(0x232935,4.49*sn,10.57,4.49*cs,.9,2.27,0,p)
      a.box(cream,4.28*sn,19.91,4.28*cs,.105,2.36,.13,p)
    }
  }
  a.origin(x,s,1.05)
  a.box(0xd6c09d,-8,5.67,.65,7.6,5.13,12.65,0,1)
  a.frustum(0x874137,-8,9.24,.65,9,2.4,14,.38,4,2)
  a.box(0x7b5141,-9,9.9,-1,.89,3.18,1.09)
  for(const z of [-1,1,3,5])a.pane(0xffbe67,-11.87,5.96,z,1.15,2.18,.49,-PI*.5)
  for(const q of [-1,1])screen(a,-8+q*1.51,5.9,7.04,false,false)
  a.box(0x4f413b,3.87,2.33,15.62,6.82,1.08,13)
  for(let i=0;i<7;i++)a.box(0xafa086,3.87,3.21-i*.16,12.25+i*.43,4.22,.25,.51)
  for(const z of [13.67,17.91,21.11])for(const d of [-1,1]){
    a.frustum(iron,3.87+d*3.01,1.55,z,.36,6.55,.36,.95,7)
    a.beacon(light,3.87+d*3.01,4.8,z,.44,.52,.82)
  }
  for(let j=0;j<17;j++){
    const p=2*PI*j/17
    if(j<2||j===16)continue
    const px=sin(p)*18,pz=cos(p)*14
    a.rough(a.pick([0x63554e,0x5c5753,0x534c48]),px,1,pz,7,5.03,6.5)
    if(j%3===0)pine(a,px,2.8,pz,5+a.r()*7,j%2===0)
  }
}

function lanternFlares(){
  const side=96,data=new Uint8Array(side*side*4)
  for(let i=0;i<side*side;i++){
    const x=((i%side)+.5)/side-.5,y=(Math.floor(i/side)+.5)/side-.5
    const d=Math.hypot(x,y)
    const blend=(Math.exp(-66*d*d)*.22+Math.exp(-7*d)*.69+Math.exp(-120*Math.abs(y)-14*Math.abs(x))*.26)*Math.max(0,1-2*d)
    data.set([255,255,255,Math.min(255,Math.round(blend*255))],i*4)
  }
  const map=new T.DataTexture(data,side,side)
  map.minFilter=T.LinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
export function lampMotion(x:number,s:number){
  const lamp=new T.Group()
  lamp.position.set(x,25+lanternRise,-s)
  const flare=new T.Sprite(new T.SpriteMaterial({map:lanternFlares(),color:0xffb15c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  flare.scale.set(37,37,1)
  lamp.add(flare)
  // Only the haze inside the rotating optic scatters light. Grazing rays
  // cross less illuminated air, and a distant beam fades before its end cap.
  const geometry=new T.ConeGeometry(11.7,156,28,1,true).translate(0,-78,0).rotateX(-PI/2)
  const strength={value:0}
  const beam=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{strength},
    transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,
    vertexShader:`
      varying float along;
      varying vec3 eye;
      varying vec3 n;
      varying vec2 local;
      void main(){
        along=position.z/156.;
        vec4 q=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        local=position.xy;
        eye=q.xyz;
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`
      uniform float strength;
      varying float along;
      varying vec3 eye;
      varying vec3 n;
      varying vec2 local;
      void main(){
        float incidence=abs(dot(normalize(n),normalize(eye)));
        float chord=smoothstep(.0,.8,incidence);
        float height=abs(local.y)/(.27+along*11.7);
        float fresnel=.32+.43*exp(-3.4*height*height)+.17*exp(-39.*height);
        float air=mix(.08,.73,pow(clamp(1.-along,0.,1.),1.67))*(1.-smoothstep(.57,1.,along));
        gl_FragColor=vec4(1.,.62,.235,strength*air*fresnel*chord);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  lamp.add(beam)
  const flagGeometry=new T.PlaneGeometry(3.6,1.9,12,4).translate(1.8,0,0)
  const basis=flagGeometry.getAttribute('position').clone()
  const waving=new T.Mesh(flagGeometry,new T.MeshLambertMaterial({color:0xb72e29,side:T.DoubleSide}))
  waving.position.y=7.03
  lamp.add(waving)
  function animate(t:number,cx:number,cs:number,wx:number,wz:number){
    const dx=cx-x,dz=s-cs
    const distance=Math.hypot(dx,dz)
    lamp.visible=distance<400
    if(!lamp.visible)return
    const angle=(t-46.9)*.638-.24,dir=Math.atan2(dx,dz)
    const lampFade=1-smooth(276,393,distance)
    const pulse=Math.pow(Math.max(0,cos(angle-dir)),35)
    beam.rotation.set(.109,angle,0,'YXZ')
    strength.value=lampFade*(.48+.52*smooth(12,48,distance))
    beam.visible=strength.value>.002
    flare.position.set(2.62*sin(dir),0,2.62*cos(dir))
    flare.scale.setScalar(27+27*pulse)
    flare.material.opacity=lampFade*(.34+.58*pulse)
    waving.rotation.y=Math.atan2(-wz,wx)
    const pos=flagGeometry.getAttribute('position')
    for(let i=0;i<pos.count;i++){
      const u=basis.getX(i),v=basis.getY(i)
      pos.setXYZ(i,u,v-.11*u+.057*u*sin(u*1.44-t*3),.14*u*sin(u*2.8-t*5.41+v*.5))
    }
    pos.needsUpdate=true
    flagGeometry.computeVertexNormals()
  }
  return {lamp,animate}
}
