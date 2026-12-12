import {landing,rearCourt} from './corners'
import {publicWalk} from './second/court'
import {gallery} from './second/masonry'
import {Block,PI,cos,sin,arch,cube,stone,teal,red,ash,gold,green,mahogany,ink,porcelain,wood} from './blocks'
import {type Sign} from './signs'
import {S} from './surfaces'
import {center,width} from '../route'
import {wedges} from './pier'

const facades=[0xd19f72,0xd9b889,0x9d5844,0xb67959,0xd09a76,0x719397,0xa67762,0xcbad92,0xbd6949,0x978574]
const trim=[0x604332,0x426359,0x4d575e,0x855047,0x2c5860]
const cafes=['SAHİL KAHVESİ','KORU','KIRK YIL','LİMAN LOKANTASI','YAKAMOZ','RÜZGAR','ÇINARALTI','MEHTAP']
const shops=['TERZİ','SAATÇİ','SİMİT FIRINI','KİTAPÇI','ANTİKA','AKŞAM POSTASI']

function cafe(a:Block,w:number,c:number,sign:Sign,id:number){
  const q=(w-1.51)/15
  a.box(0x412d28,0,5.41,-3.254,w-.54,.77,.23,0,S.siding)
  a.box(mahogany,0,4.461,-1.061,5.49,.629,.121,0,S.siding)
  sign(a,cafes[id%cafes.length],0,4.46,-.978,5.33,.551,0,id%2?'#553321':'#18443f')
  for(let i=-7;i<=7;i++){
    const dye=i%2?porcelain:c
    a.stamp(cube,dye,q*i,4.619,-2.32,q,.092,2.47,0,0,S.cloth,0,.23)
    a.box(dye,q*i,4.22,-1.113,q,.314,.078,0,S.cloth)
  }
  a.nearby=true
  for(const side of [-1,1]){
    a.rail(ink,[side*6.6*q,3.29,-3.32],[side*6.6*q,4.31,-1.091],.058)
    const x=side*w*.276
    a.rod(x,2.491,-1.751,.972,.091,wood,S.plank)
    a.rod(x,2.05,-1.751,.126,.79)
    a.rod(x,1.748,-1.751,.52,.074)
    a.rod(x,2.684,-1.75,.135,.271,0x824332,S.clay)
    for(const k of [-1,1]){
      const px=x+k*.834
      a.box(wood,px,2.127,-1.84,.46,.09,.52,0,S.siding)
      a.box(wood,px+k*.226,2.461,-1.84,.089,.42,.46,0,S.siding)
      for(const v of [-1,1])a.box(ink,px,1.95,-1.84+v*.169,.299,.49,.061)
    }
  }
  a.nearby=false
}

function vines(a:Block,x:number,y:number,z:number,h:number){
  const r=a.r
  for(let i=0;i<Math.floor(h*1.7);i++){
    const t=i*.581
    const dx=x+.13*sin(t*1.91)+.21*sin(.94*t)
    const c=a.pick([0x5b6634,0x4c583e,0x6e793a,0x3b5340])
    a.rough(c,dx,y-t,z,.86,.835,.45,true,r()-.5)
    a.rough(c,dx+(r()-.5)*1.08,y-t-.22,z+.19,.49,.43,.35,true,r())
    if(r()<.17)a.rough(0xaf374a,dx+.16,y-t-.24,z+.36,.23,.29,.22,true)
  }
}

function endWall(a:Block,side:number,w:number,n:number,h:number,c:number,sign:Sign){
  const x=side*w*.5
  a.box(c,x,h*.5,-10,.51,h,13.15,0,S.plaster)
  a.box(0x675149,x+.27*side,3.53,-10,.19,3.86,13.03,0,S.ashlar)
  a.box(stone,x+.26*side,5.53,-10,.44,.31,13.23,0,S.keystone)
  for(let row=0;row<=n;row++)for(let k=0;k<4;k++){
    const y=3.54+row*3.38,z=-5.31-k*3.11
    a.box(0x503b35,x+.365*side,y,z,.176,2.48,1.71,0,S.plank)
    a.glass(x+.47*side,y,z,1.5,2.24,side*PI*.5)
    a.box(stone,x+.386*side,y-1.247,z,.471,.15,1.93,0,S.keystone)
    if(k===2&&row===1){
      a.box(ink,x+.61*side,y-.77,z,.37,.43,2.13)
      a.bush(x+.787*side,y-.42,z,.73)
    }
  }
  sign(a,'AKŞAM POSTASI',x+side*.523,5.53,-10,4.95,.61,side*PI*.5)
  vines(a,x+side*.54,h-.36,-4.04,h*.47)
  for(let j=0;j<9;j++){
    const z=-1.39-j*2.24
    a.basalt(x-side*.81,-9.47-a.r()*3,z,3.18,17.83+a.r()*8,3.15)
    a.box(0x695950,x-side*.08,-1.1,z,.48,5.12,2.19,0,S.granite)
  }
}

export function building(a:Block,start:number,end:number,side:number,first:boolean,last:boolean,index:number,sign:Sign){
  const edge=(s:number)=>center(s)+side*width(s)
  const s=(start+end)*.5,dx=edge(end)-edge(start)
  const yaw=-side*PI/2-Math.atan2(dx,end-start)
  const w=Math.hypot(dx,end-start),r=a.r
  a.origin(edge(s)+side*.78,s,yaw)
  const levels=2+Math.floor(r()*4)
  const n=first||last?Math.min(side===1?2:3,levels):levels,h=5.17+n*3.38
  const buildingPaint=a.pick(facades),paint=a.pick(trim)
  const roof=a.pick([0x773f34,0x864334,0x683b32,0x4e4246])
  const isCafe=index%4===1
  const hasBay=r()>.31
  const woodWall=index%5===0
  const ornate=index%3===0
  const count=Math.max(3,Math.floor(w/2.86))
  const bayAt=Math.floor(count*.32)
  const spacing=w/count,bw=spacing*(count>4?1.76:.89)
  const bx=(bayAt+(count>4?1:.5))*spacing-w*.5
  const bayH=n>3?2:1
  // The stone base wraps below the cloud layer so openings reveal an inhabited cliff.
  a.box(0x584e47,0,-3.6,-11.3,w+.54,10.07,22.6,0,S.granite)
  for(let j=0;j<4;j++){
    const u=(j-1.5)*w*.246
    a.frustum(0x624e43,u,-4.35,-.577,1.268,8.7,1.43,.64,5,S.ashlar)
    a.box(0x8c6e51,u,-1.41,-.23,1.22,.38,1.06,0,S.keystone)
    a.box(ink,u,-4.35,-.05,.69,1.88,.21)
  }
  a.box(0x785e4b,0,.568,-.16,w+.44,.278,.37,0,S.granite)
  a.box(0xc7ae96,0,1.512,-10.3,w+.26,.361,20.91,0,S.paving)
  // Keep the original waterline and quay slab. Two pairs of lots open out
  // here into the public staircase and the walk beneath the clock tower.
  if(side>0?s>800.9&&s<828.5:s>827.4&&s<854.6)return
  a.box(buildingPaint,0,h*.5,-10,w+.285,h,13,0,woodWall?S.siding:S.plaster)
  a.box(ornate?0xa58267:0x745442,0,3.44,-3.49,w+.157,3.95,.321,0,S.ashlar)
  a.box(0x594437,0,5.58,-3.34,w+.139,.29,.563,0,S.siding)
  a.box(ink,0,1.932,-3.38,w+.158,.48,.498,0,S.granite)
  a.box(mahogany,0,h,-10,w+.73,.29,14.26,0,S.plank)
  a.frustum(roof,0,h+1.37,-10,w+1.01,2.73,14.17,.41,4,S.tile)
  a.box(0x805244,-w*.32,h+2.09,-8,.75,3.6,.87,0,S.ashlar)
  a.box(0x5b4038,-w*.32,h+3.92,-8,.96,.31,1.04,0,S.keystone)
  a.box(0x85503e,0,h+2.73,-10,w*.425,.178,5.761,0,S.tile)
  a.rod(w*.461,h*.47,-3.21,.137,h*.96,0x59473b,S.copper)
  a.box(0x704f43,-w*.48,(h+5.7)*.5,-3.424,.199,h-5.7,.398,0,S.plank)
  for(let j=-1;j<=1;j++){
    a.basalt(j*w*.297,-10-a.r()*4,-6.5,w*.65,17+a.r()*13,10.4)
    a.basalt(j*w*.372,-12-a.r()*6,-4.29,w*.46,15+a.r()*13,6.58)
  }
  if(hasBay){
    a.box(woodWall?paint:a.pick([0xb99067,0x526662,0xb78567,0x456368]),bx,5.324+bayH*1.69,-2.873,bw,3.38*bayH,1.39,0,S.siding)
    a.box(mahogany,bx,5.24,-2.73,bw+.38,.269,1.649,0,S.plank)
    a.box(mahogany,bx,5.38+3.38*bayH,-2.764,bw+.54,.236,1.97,0,S.plank)
    a.frustum(roof,bx,5.731+3.38*bayH,-2.764,bw+.58,.59,1.99,.59,4,S.tile)
    for(const q of [-1,1]){
      const p=bx+q*bw*.439
      a.rail(mahogany,[p,4.11,-3.22],[p,5.22,-2.15],.16)
      a.box(mahogany,p,5.31+bayH*1.69,-2.176,.161,bayH*3.38,.181,0,S.plank)
      for(let j=1;j<=bayH;j++)a.glass(bx+q*(bw*.5+.035),3.55+j*3.38,-2.81,.972,2.19,q*PI*.5)
    }
  }
  const low=(index%4===2)
  for(let j=0;j<=n;j++){
    for(let k=0;k<count;k++){
      const x=(k+.5)*spacing-w/2
      const bay=hasBay&&j>0&&j<=bayH&&Math.abs(x-bx)<bw*.42
      const y=3.55+j*3.38,z=bay?-2.14:j===0?-3.258:-3.441
      const door=k===Math.floor(count/2)&&j===0
      const ww=door?1.83:bay?1.71:ornate?1.58:1.42
      const wh=door?3.18:2.18
      const winY=door?3.32:y
      a.box(door?mahogany:paint,x,winY,z,ww+.22,wh+.24,.134,0,S.plank)
      a.glass(x,door?3.81:y,z+.079,ww,door?1.88:wh,0,isCafe&&j===0?.52+r()*.26:undefined)
      a.box(ornate?stone:ash,x,winY-wh*.5-.113,z+.017,ww+.41,.158,.338,0,S.keystone)
      a.nearby=true
      if(door){
        a.box(0xb19471,x,1.746,z+.11,2.51,.16,.74,0,S.ashlar)
        a.box(paint,x,3.37,z+.109,.1,3.06,.091)
        a.box(gold,x+.14,3.15,z+.214,.074,.48,.071,0,S.brass)
      }else if(!bay&&j&&low){
        for(const k of [-1,1])a.box(paint,x+k*(ww*.5+.337),y,z+.073,.41,2.36,.154,k*.23,S.siding)
      }else if(ornate){
        a.box(stone,x,y+1.237,z,ww+.37,.178,.36,0,S.keystone)
      }
      if(j===1&&r()<.33){
        a.box(0xa75635,x,y-.94,z+.239,1.41,.33,.311,0,S.clay)
        a.bush(x-.17,y-.8,z+.333,.81)
        a.bush(x+.41,y-.75,z+.39,.58)
      }
      a.nearby=false
    }
  }
  if(ornate&&bayH===1){
    const bx=w*.17,b=3.55+2*3.38
    a.box(stone,bx,b-1.289,-2.85,w*.42,.258,1.61,0,S.keystone)
    a.box(ink,bx,b-.36,-2.18,w*.42,.106,.087,0,S.iron)
    a.nearby=true
    for(let j=-7;j<=7;j++)a.box(ink,bx+j*w*.029,b-.74,-2.18,.047,.88,.06)
    a.nearby=false
  }
  if(isCafe)cafe(a,w,a.pick([red,green,teal,0x9c662c]),sign,(index>>2)+(side<0?3:0))
  else if(index%3===2)sign(a,shops[Math.floor(r()*shops.length)],0,5.341,-3.047,4.28,.578,0,'#5d3224')
  if(r()<.72){
    a.nearby=true
    vines(a,-w*.46,h-.64,-3.21,3.45+r()*(h-5.92))
    a.nearby=false
  }
  if(r()<.59)a.lantern(-w*.33,5.32,-.844,1.692,.91)
  if(first||last||index%6===3)a.streamer(-w*.21,9.7,-.937,1.07,side<0)
  if(index%6===2){
    for(const p of [-1,1])a.rod(p*w*.43,4.042,-1.28,.106,5.23)
    a.string([-w*.43,6.5,-1.28],[w*.43,6.5,-1.28],.71,Math.floor(w/1.2),.95)
  }
  if(first)endWall(a,side,w,n,h,buildingPaint,sign)
  if(last)endWall(a,-side,w,n,h,buildingPaint,sign)
  const seed=Math.round(start*79)
  if(first||last)landing(a,first?side:-side,w,seed)
  if((side>0&&(s>744||s>430&&s<553))||s>153&&s<225)rearCourt(a,w,n,h,buildingPaint,index,seed)
}

export function bridge(a:Block,s:number,second:boolean){
  const yaw=-Math.atan((center(s+1)-center(s-1))*.5)
  a.origin(center(s),s,yaw)
  const pale=second?0xb27862:0xb09277
  const span=second?18.926:17.83
  a.stamp(arch,pale,0,4,0,span,12.8,8,0,0,S.ashlar)
  a.box(stone,0,20.03,0,38,.54,8.64,0,S.keystone)
  for(const side of [-1,1]){
    a.box(pale,side*(span+1.17),6,0,2.97,28,9.13,0,S.granite)
    a.box(0x715e50,side*(span+.94),3.85,0,3.42,.75,9.73,0,S.keystone)
    a.box(0x735e4c,0,19.65,side*4.16,37.71,.31,.52,0,S.keystone)
    a.box(teal,0,19.27,side*4.08,37.59,.39,.27,0,S.china)
    a.box(stone,0,21.64,side*4,38,.22,.38,0,S.keystone)
    wedges(a,0,4,side*4,span,12.8,1.22,1,45)
    for(let x=-18;x<=18;x+=1.2){
      a.box(stone,x,20.92,side*4,.24,1.32,.28,0,S.keystone)
      a.box(pale,x,21.38,side*4,.39,.13,.39,0,S.keystone)
    }
    if(second)a.lantern(side*12.66,23.08,3.69,20.29,1.02)
    else a.lantern(side*11,24.92,3.23,20.29,1.16)
    for(const v of [-1,1]){
      a.rail(ink,[side*16.4,13.21,v*4.04],[side*15.64,14.64,v*5.49],.112)
      a.rail(ink,[side*16.4,14.01,v*4.04],[side*15.64,14.64,v*5.49],.119)
      a.lamp(side*15.64,15.1,v*5.49,1.15)
    }
    a.rail(ink,[side*16.69,9.38,-3],[side*16.22,9.17,-2.93],.079)
    a.lamp(side*16.22,9.67,-2.93,.86)
  }
  a.nearby=true
  for(const side of [-1,1]){
    const z=(second?4.428:4.18)*side
    a.box(ash,0,17.89,z,1.01,1.96,.52,0,S.keystone)
    a.ring(0,18.04,z+.29*side,.88,.88,gold)
    a.stamp(cube,teal,0,18.04,z+.281*side,.57,.57,.13,0,0,S.china,PI/4)
    if(!second)for(const col of [-1,1]){
      for(let k=0;k<5;k++){
        const px=col*(12+k*1.1)
        a.stamp(cube,teal,px,17.55,z,.59,.59,.24,0,0,S.china,PI/4)
      }
    }
  }
  for(const z of [-2.23,0,2.23])wedges(a,0,4,z,span-.24,12.61,.41,.49,43)
  a.nearby=false
  if(second){
    publicWalk(a)
    gallery(a)
  }else{
    a.string([-11,24.14,3.23],[11,24.14,3.23],1.64,19,1.19)
    a.streamer(6,25.6,1.91,1.36,true,20.2)
  }
}
