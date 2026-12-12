import * as T from 'three'
import {Block,PI,sin,cos,arch,cube,stone,ash,teal,mahogany,wood,green,porcelain,ink,gold,red} from './blocks'
import {S} from './surfaces'
import {type Sign} from './signs'

const cap=new T.SphereGeometry(.5,36,15,0,PI*2,0,PI*.5)
const bezel=new T.TorusGeometry(.5,.062,7,40)
const fan = new T.TorusGeometry(.785,.033,6,22,PI)
const hub = new T.TorusGeometry(.183,.025,6,15,PI)
const eave=new T.CylinderGeometry(.5,.5,1,18)
const bronzeRim=new T.LatheGeometry([[.297,-.49],[.419,-.49],[.457,-.45],[.49,-.31],[.494,-.194],[.487,-.15],[.496,-.11],[.5,.204],[.494,.299],[.478,.414],[.44,.49],[.339,.49],[.319,.42],[.0,.412]].map(([x,y])=>new T.Vector2(x,y)),36)
const nail=new T.CylinderGeometry(.5,.44,1,7).rotateX(PI*.5)
const finial=new T.LatheGeometry([[.46,-.49],[.5,.139],[.47,.256],[.39,.37],[.18,.47],[0,.487]].map(([x,y])=>new T.Vector2(x,y)),28)
const stoneArch=[0xc8a880,0xb88f6a,0xdec19c,0xbc9873,0xceb393]

// A voussoir follows the inner and outer ellipse exactly. Flat tangent blocks left
// triangular holes between stones on the facade and the intrados.
const stones=new Map<string,T.BufferGeometry>()
export function wedges(a:Block,x:number,y:number,z:number,rx:number,ry:number,thickness:number,d:number,num:number,colors=stoneArch){
  for(let i=0;i<num;i++){
    const p=(i+.5)*PI/num
    const middle=i===(num-1)/2
    const h=thickness*(middle?1.28:1)
    const cx=(rx+h*.5)*cos(p),cy=(ry+h*.5)*sin(p)
    const key=[rx,ry,h,num,i].join('/')
    if(!stones.has(key)){
      const gap=.01/Math.max(rx,ry)
      const l=i*PI/num+gap,r=(i+1)*PI/num-gap
      const shape=new T.Shape()
      shape.moveTo(rx*cos(l)-cx,ry*sin(l)-cy)
      shape.lineTo((rx+h)*cos(l)-cx,(ry+h)*sin(l)-cy)
      shape.lineTo((rx+h)*cos(p)-cx,(ry+h)*sin(p)-cy)
      shape.lineTo((rx+h)*cos(r)-cx,(ry+h)*sin(r)-cy)
      shape.lineTo(rx*cos(r)-cx,ry*sin(r)-cy)
      shape.lineTo(rx*cos(p)-cx,ry*sin(p)-cy)
      shape.closePath()
      const form=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
      stones.set(key,form)
    }
    a.stamp(stones.get(key)!,middle?porcelain:colors[(i+Math.floor(a.r()*3))%colors.length],
      x+cx,y+cy,z,1,1,d*(middle?1.25:1),0,0,S.keystone)
  }
}

function substructure(a:Block,last:boolean){
  // The quay ends at local z=0. The free half-space under the keel stays open.
  a.box(0x493934,0,.68,-9.4,40,1.66,18.54,0,S.granite)
  a.box(0x857062,0,1.41,-9.4,40.13,.41,18.65,0,S.ashlar)
  a.box(0xc7ae92,0,1.75,-9.5,40.25,.3,18.93,0,S.paving)
  a.box(0x413234,0,.99,-.14,40,.27,.25,0,S.iron)
  for(let i=0;i<5;i++){
    const x=-16+i*8
    a.stamp(arch,0x917966,x,-5.19,-8.39,4.01,4.04,15.64,0,0,S.ashlar)
    wedges(a,x,-5.18,-.54,3.98,4.02,.55,.39,17)
    a.box(0x433d3d,x,-5.8,-8.95,8.1,10,5.9,0,S.granite)
    if(!last){
      a.rod(x,-2.11,-1.49,.048,2.2)
      a.lamp(x,-3.34,-1.49,.82)
      for(const sign of [-1,1])a.pane(0xfc963c,x+sign*.52,-3.98,-5.93,.49,1.47,.41)
    }
    a.nearby=true
    for(let j=0;j<8;j++){
      a.box(a.pick(stoneArch),x+j-3.5,1.705,-.31,.971,.42,.587,0,S.keystone)
      a.stamp(eave,0xae9062,x+j-3.5,1.01,-.006,.057,.056,.057,0,0,S.brass,0,PI/2)
    }
    a.nearby=false
  }
  for(let i=0;i<6;i++){
    const x=-20+i*8
    a.frustum(0x79675f,x,-8.25,-9,2.68,11.37,15.91,.63,4,S.granite)
    a.box(ash,x,-5.21,-7.84,2.04,.41,15.37,0,S.ashlar)
    a.box(0x685549,x,-8.52,-2.5,1.72,6.97,3.66,0,S.granite)
    a.box(0x907564,x,-7.23,-2.5,2.04,.33,4.1,0,S.keystone)
    a.rail(ink,[x,-10.54,-.56],[x,-12.71,-3.94],.14)
    a.box(0x766052,x,-3.09,-.79,1.01,3.59,.69,0,S.ashlar)
    a.box(0x614b41,x,-1.21,-.8,1.43,.46,.87,0,S.ashlar)
    a.ring(x,-1.83,-.296,.35,.39)
    if(i<5){
      a.nearby=true
      a.chain(x,-1.89,-.25,8,1.48,30)
      a.nearby=false
    }
    a.basalt(x,-14.3,-6.22,7.6,16+a.r()*12,8.5)
  }
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      a.stamp(arch,0x695951,side*19.72,-4.46,-3.57-j*5.71,2.88,3.43,1.16,PI/2,0,S.granite)
      a.box(0x816c5d,side*19.72,-7.76,-.8-j*5.71,1.44,7.26,1.24,0,S.ashlar)
    }
    for(let i=0;i<10;i++){
      a.box(a.pick(stoneArch),side*19.96,1.69,-.98-i*1.88,.48,.39,1.85,0,S.ashlar)
    }
  }
  a.frustum(0x34313c,0,-21,-10,22,31,7.8,1.78,4,S.rock)
  for(let k=0;k<28;k++){
    const x=(a.r()-.5)*39,y=-12-a.r()*13,z=-7-a.r()*6
    const h=14+a.r()*25
    a.basalt(x,y,z,5+4*a.r(),h,5+a.r()*5)
    if(k%3===0)a.basalt(x-.61,y-h*.53,z,2.31,5+a.r()*6,2.68)
  }
}

function bench(a:Block,x:number,z:number,side:number){
  for(let i=0;i<4;i++){
    a.box(i%2?wood:0x955337,x+side*(i-1.5)*.151,2.394,z,.134,.063,2.27,0,S.plank)
    a.stamp(cube,wood,x+side*(.269+i*.024),2.53+i*.124,z,.066,.109,2.31,0,0,S.plank,-side*.13)
  }
  for(const dz of [-.83,.83]){
    a.box(ink,x,2.319,z+dz,.67,.092,.082,0,S.iron)
    for(const k of [-1,1]){
      a.rail(ink,[x+k*.27,1.89,z+dz],[x+k*.186,2.34,z+dz],.079)
      a.box(ink,x+k*.27,1.935,z+dz,.154,.07,.126,0,S.iron)
    }
    a.rail(ink,[x+.294*side,2.3,z+dz],[x+.414*side,3,z+dz],.071)
    a.ring(x,2.5,z+dz,.62,.45,ink)
  }
}

function station(a:Block,last:boolean,sign:Sign){
  const coping=0xceae83
  a.box(0x4d3931,0,5.59,-10.21,24,7.5,.4,0,S.plank)
  a.box(0xb69774,0,5.58,-14,24,7.53,.56,0,S.ashlar)
  a.box(teal,0,8.95,-14.31,24.41,1.41,.45,0,S.china)
  a.box(mahogany,0,3.12,-14.33,24.03,2.5,.35,0,S.plank)
  for(let i=-3;i<=3;i++){
    const x=i*4
    a.box(stone,x,4.05,-6,.626,4.32,.72,0,S.ashlar)
    a.box(0xdec6a4,x,5.68,-6,.81,.35,.97,0,S.ashlar)
    a.box(ash,x,5.95,-6,1.06,.2,1.02,0,S.keystone)
    a.box(gold,x,5.836,-6,.99,.063,1.01,0,S.brass)
    a.box(ash,x,2.24,-6,.97,.67,1.04,0,S.ashlar)
    a.box(stone,x,2.63,-6,.83,.16,.86,0,S.keystone)
    a.box(0x266266,x,4.03,-5.62,.27,2.53,.078,0,S.china)
    a.box(0x89513a,x,5.28,-14.48,.38,6.82,.42,0,S.plank)
    if(i===3)continue
    a.stamp(arch,stone,x+2,6,-6,2.013,1.85,.77,0,0,S.ashlar)
    wedges(a,x+2,6,-5.59,2,1.85,.242,.278,15)
    a.box(teal,x+2,8.04,-5.69,.23,.36,.25,0,S.china)
    for(let j=0;j<4;j++){
      const px=x+.787+j*.808
      a.glass(px,4.72,-9.975,.728,3.44,0,last?0:.24+(2-(j%3))*.11)
      a.glass(px,6.97,-9.975,.728,.85,0,last?0:.38)
      a.glass(px,5.9,-14.326,.693,2.69,PI,last?0:.28)
    }
    a.box(0x422927,x+2,3.12,-9.84,3.67,2.36,.25,0,S.plank)
    a.box(mahogany,x+2,4.33,-9.74,3.79,.196,.46,0,S.siding)
    a.box(gold,x+2,4.41,-9.72,3.83,.04,.49,0,S.brass)
    if(last){
      for(let k=0;k<8;k++)a.box(0x654d39,x+2,4.41+k*.35,-9.89,3.45,.322,.112,0,S.siding)
    }else{
      for(let k=0;k<4;k++)a.box(0x633927,x+.78+k*.82,5.04,-9.86,.048,1.35,.15,0,S.plank)
      a.box(mahogany,x+2,7.9,-9.79,3.79,.55,.22,0,S.plank)
      sign(a,i%2===0?'BİLET':'GEÇİŞ',x+2,7.91,-9.65,1.93,.449)
    }
    if(i%2===0)a.list.bells.push({at:a.at(x+2,9.47,-4.31),kind:i===0?1:0,scale:1.16})
  }
  for(const side of [-1,1]){
    a.box(stone,side*12,5.65,-10,.69,7.71,8.1,0,S.plaster)
    a.box(teal,side*12.36,8.93,-10,.18,1.32,8.22,0,S.china)
    a.box(gold,side*12.38,8.34,-10,.21,.082,8.38,0,S.brass)
    a.box(0x996f53,side*12.37,2.54,-10,.26,1.34,8.2,0,S.ashlar)
    for(let j=0;j<3;j++){
      const z=-7.48-j*2.46
      a.box(0x573a2b,side*12.37,5.45,z,.13,4,1.97,0,S.plank)
      for(const k of [-1,1])a.glass(side*12.464,5.46,z+k*.417,.771,3.71,side*PI/2,last?0:.37)
      a.box(mahogany,side*12.49,6.43,z,.18,.135,1.95,0,S.siding)
      // Side fanlights read against the sky reflected in the closed waiting hall.
      a.nearby=true
      const fx=side*12.534
      for(const form of [fan,hub])a.stamp(form,0xb89151,fx,6.51,z,1,1,1,side*PI/2,0,S.brass)
      for(let i=1;i<=5;i++){
        const t=PI*i/6
        a.rail(0x9f7444,[fx,6.51+.18*sin(t),z+.18*cos(t)],[fx,6.51+.78*sin(t),z+.78*cos(t)],.042)
      }
      a.stamp(nail,gold,fx,6.514,z,.165,.17,.129,side*PI/2,0,S.brass)
      a.nearby=false
      a.box(stone,side*12.52,3.44,z,.46,.18,2.17,0,S.keystone)
      a.box(coping,side*12.52,7.49,z,.46,.18,2.17,0,S.keystone)
    }
    a.nearby=true
    for(let i=0;i<2;i++)bench(a,side*15.47,-5.7-i*6.7,side)
    a.nearby=false
    if(!last)a.lantern(side*10,6,-2)
    a.streamer(side*14,9,last&&side===-1?-4.94:-3,1.11,side===1)
    a.box(teal,side*12.35,5,-13.98,.42,6.65,.43,0,S.plank)
  }
  a.box(teal,0,8.93,-6,25,1.29,1.2,0,S.china)
  a.box(gold,0,8.34,-5.34,25.24,.083,.149,0,S.brass)
  a.box(gold,0,9.48,-5.34,25.24,.066,.149,0,S.brass)
  a.box(0x342921,0,8.93,-5.32,9.4,1.26,.18,0,S.plank)
  sign(a,last?'BULUT İSKELESİ':'İKİ BALIK',0,8.93,-5.21,9.22,1.131)
  a.box(0x422e28,0,9.71,-10,27.18,.38,12.27,0,S.siding)
  a.frustum(0x7e4334,0,10.744,-10,27.36,1.87,12.34,.56,4,S.tile)
  a.frustum(0x855438,0,11.72,-10,15.37,.17,7,.97,4,S.tile)
  for(let i=-13;i<=13;i++)a.box(0x804937,i*.981,9.446,-5.704,.173,.23,3.14,0,S.siding)
  a.frustum(teal,0,11.71,-10,8.98,1.63,8.98,1,24,S.china)
  a.frustum(0x2e4448,0,12.44,-10,9.55,.355,9.55,1,36,S.copper)
  a.stamp(cap,0x466761,0,12.5,-10,9.42,7.61,9.42,0,0,S.copper)
  a.frustum(gold,0,12.25,-10,9.398,.068,9.398,1,36,S.brass)
  a.frustum(gold,0,16.58,-10,.63,.74,.63,.32,8,S.brass)
  a.rod(0,17.28,-10,.108,1.44,gold,S.brass)
  a.stamp(bezel,gold,0,17.9,-10,.75,.71,.76,0,0,S.brass)
  // A stopped clock above the ticket windows, ten minutes before midnight.
  a.stamp(eave,ink,0,11.58,-5.37,2.03,.48,2.03,0,0,S.iron,0,PI*.5)
  a.stamp(bezel,gold,0,11.58,-5.12,1.96,1.96,1.37,0,0,S.brass)
  sign(a,'saat',0,11.58,-5.084,1.79,1.79)
  a.box(ink,0,10.34,-5.45,1.84,.74,.39,.0,S.iron)
  // The pilot first sees the end gable. Its second dial is unlit after the last trip.
  if(last){
    a.box(mahogany,12.48,8.942,-10,.183,1.134,7.48,0,S.plank)
    sign(a,'BULUT İSKELESİ',12.586,8.943,-10,7.397,1.061,PI*.5)
    a.box(ink,11.924,10.63,-10,1.28,1.12,2.43,0,S.copper)
    a.box(mahogany,12.28,10.193,-10,.828,.23,2.73,0,S.plank)
    a.stamp(eave,0x47413a,12.09,11.31,-10,2.306,1.16,2.306,0,0,S.copper,PI*.5)
    a.stamp(bezel,gold,12.704,11.31,-10,2.106,2.106,1.52,PI*.5,0,S.brass)
    sign(a,'gece saati',12.719,11.31,-10,2.014,2.014,PI*.5)
    for(const k of [-1,1]){
      const z=-10+3.66*k
      a.box(ash,12.47,5.729,z,.347,4.84,.324,0,S.keystone)
      a.box(mahogany,12.558,5.728,z,.194,4.53,.236,0,S.plank)
      a.box(gold,12.663,5.74,z,.04,4.31,.067,0,S.brass)
    }
    for(let i=-4;i<=4;i++){
      const z=-10+i*.857
      if(Math.abs(i)===4) a.rail(wood,[12.479,8.051,-10+i*.981],[13.254,9.62,-10+i*.981],.116)
      a.box(mahogany,12.805,9.567,z,1.57,.178,.19,0,S.plank)
    }
    for(const z of [-7.48,-9.94,-12.4]){
      a.box(ash,12.593,3.432,z,.54,.117,2.249,0,S.keystone)
      for(const k of [-1,1]){
        a.box(wood,12.535,5.49,z+1.011*k,.259,4.025,.128,0,S.siding)
        a.box(gold,12.567,6.474,z+.731*k,.113,.061,.18,0,S.brass)
      }
    }
  }
  a.lantern(0,5.7,-1.45,1.9,last?1.61:1.22,last)
  a.rod(0,1.952,-1.45,.78,.117,ink)
  a.rod(0,2.04,-1.45,.713,.093,gold,S.brass)
  if(last){
    a.nearby=true
    for(const j of [-1,1]){
      a.ring(.21*j,4.56,-1.45,.28,.277,gold)
      a.rail(ink,[.043*j,4.09,-1.45],[.441*j,4.94,-1.45],.056)
    }
    // Cast eye, fluted bezel, vent pins and folded eaves on the old gas lamp.
    a.ring(0,6.99,-1.45,.223,.262,gold,1.25)
    a.rod(0,4.982,-1.45,1.041,.035,0xaf7450,S.brass)
    a.rod(0,5.078,-1.45,1.047,.023,0xad804c,S.brass)
    a.frustum(0xad8457,0,6.243,-1.45,1.402,.039,1.402,1.002,8,S.brass)
    for(let i=0;i<16;i++){
      const a0=i*PI/8
      const u=cos(a0),v=sin(a0)
      a.stamp(nail,0x845534,.516*u,5.019,-1.45+.516*v,.033,.033,.019,PI/2-a0,0,S.brass)
      a.rod(.191*u,6.641,-1.45+.191*v,.035,.084,ink)
      if(i%2===0){
       const w=cos(a0+PI/8),b=sin(a0+PI/8)
       a.rail(0x8f6946,[.683*w,6.254,-1.45+.683*b],[.279*w,6.585,-1.45+.279*b],.018)
      }
    }
    a.nearby=false
  }
  if(!last){
    a.string([-14,8.02,-3],[0,8.31,-5.16],1.34,10,1.05)
    a.string([0,8.31,-5.16],[14,8.02,-3],1.34,10,1.05)
  }
}

// The last landing is seen end-on. The maintenance ladder, protection
// piles and the tide-darkened fascia give the tiled coping a foundation.
function landingEdge(a:Block){
 const x=20.19,z=-5.48
 a.box(0x534344,20.036,-1.21,-9.41,.26,2.38,18.36,0,S.granite)
 for(let i=0;i<13;i++){
  const u=-.948-1.412*i
  a.box(i%2===0?0x756455:0x8c7260,x,.858,u,.33,.987,1.398,0,S.ashlar)
  a.box(0x433333,x,.246,u,.41,.187,1.411,0,S.siding)
 }
 for(const u of [-1.23,-8.67,-12.34,-17.64]){
  a.box(mahogany,20.466,-.96,u,.39,4.68,.457,0,S.plank)
  a.box(0x504443,20.48,1.359,u,.438,.097,.509,0,S.iron)
  for(const h of [-.32,1.126]){
   a.box(ink,20.48,h,u,.414,.16,.495,0,S.iron)
   a.stamp(nail,0xddaa6f,20.708,h,u,.089,.089,.062,PI/2,0,S.brass)
  }
 }
 const rail=new T.TubeGeometry(new T.CatmullRomCurve3([
  [19.65,1.89],[19.65,2.58],[19.79,2.84],[20.25,2.88],[20.54,2.66],
  [20.59,1.93],[20.59,1.12],[20.59,-.3],[20.59,-2.31]
 ].map(([x,y])=>new T.Vector3(x,y,0))),28,.053,9,false)
 for(const side of [-1,1]){
  const d=z+side*.38
  a.stamp(rail,0x9d7756,0,0,d,1,1,1,0,0,S.brass)
  a.rod(19.65,1.944,d,.221,.073,ink)
  for(const h of [-.89,1.1])a.box(ink,20.434,h,d,.369,.08,.099,0,S.iron)
 }
 for(let i=0;i<12;i++){
  const y=1.722-i*.338
  a.stamp(eave,i<3?0x956140:0x443635,20.59,y,z,.079,.771,.079,0,0,S.iron,0,PI/2)
 }
}

export function pier(a:Block,last:boolean,sign:Sign){
  a.origin(last?4:-4,last?1680:6,last?-PI/2:PI/2)
  substructure(a,last)
  station(a,last,sign)
  const r=a.r
  for(let i=-18;i<=18;i+=6){
    a.rod(i,.89,-.35,.384,5.18,mahogany,S.plank)
    a.rod(i,2.738,-.35,.391,1.65,red,S.mooring)
    a.stamp(bronzeRim,gold,i,3.562,-.35,.491,.129,.491,0,0,S.brass)
    a.stamp(finial,ink,i,3.692,-.35,.323,.161,.323,0,0,S.iron)
    for(const y of [.44,1.13,2.19,3.42])a.rod(i,y,-.35,.442,.087,ink)
    a.nearby=true
    a.ring(i,2.62,-.122,.166,.249)
    a.rod(i,3.64,-.35,.341,.013,0xb87e47,S.brass)
    a.rod(i,3.407,-.35,.446,.01,0x9b6b46,S.brass)
    a.rod(i,2.218,-.35,.452,.016,0x8d5a32,S.copper)
    for(let j=0;j<9;j++){
      const q=j*PI*2/9
      const x=sin(q),z=cos(q)
      a.stamp(nail,0x69472d,i+.245*x,3.569,-.35+.245*z,.021,.021,.012,q,0,S.iron)
      a.stamp(nail,0xc99c65,i+.222*x,3.43,-.35+.222*z,.024,.024,.013,q,0,S.brass)
    }
    for(let j=0;j<3;j++){
      a.ring(i,2.29+j*.067,-.35,.456,.44,ash,0,PI*.5,true)
    }
    if(i%12===0){
      for(let j=0;j<5;j++)a.ring(i+.71,1.966+j*.088,-1.13,.81-r()*.071,.724,0xb28b60,0,PI*.5,true)
    }
    a.nearby=false
  }
  for(const side of [-1,1]){
    if(last&&side===1){
      a.nearby=true
      landingEdge(a)
      a.nearby=false
    }
    for(let j=0;j<17;j++){
      const px=side*19.35,z=-1-j*.997
      a.rod(px,2.45,z,.067,1.22,ink)
      if(last&&side===1){
        a.rod(px,3.04,z,.103,.089,gold,S.brass)
        a.rod(px,1.995,z,.165,.171,ink)
        if(j===4)continue
      }
      if(j<16){
        a.box(0x433733,px,2.97,z-.51,.094,.099,1.03,0,S.siding)
        a.box(ink,px,2.26,z-.51,.058,.058,1.02)
        a.rail(ink,[px,2.25,z],[px,2.98,z-1],.04)
      }
    }
    if(!last){
      for(const x of [16.18,18.22]){
        a.box(wood,side*x,2.29,-15.83,1.49,.72,1.21,0,S.siding)
        a.bush(side*x,2.66,-15.83,1.2)
      }
    }
  }
}
