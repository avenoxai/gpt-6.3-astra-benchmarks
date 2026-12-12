import {speedPlate} from './trimmings'
import * as T from 'three'
import { chart, dials } from './lettering'
import { center } from '../route'
import { type Builder, type P, tau } from './craft'

function instrument(b:Builder,speed:boolean,glass:T.Material){
  const {fixed,root,part,m,rod,ring,turned,box,bead}=b
  const x=speed?.634:-.634,y=5.762,z=-5.148
  const drive=new T.Group()
  drive.position.set(x,y,z)
  root.add(drive)
  drive.name=speed?'Sürat ibresi':'Manyetik pusula'
  // Spun brass case, foot and front flange.
  box(m.teak,[x,5.558,-5.253],[.336,.037,.251],.011)
  box(m.bronze,[x,5.582,-5.242],[.29,.029,.203],.008)
  rod(m.iron,[x,y,z-.214],[x,y,z-.039],.194,40)
  turned(m.brass,[x,y,z],[[.191,-.177],[.199,-.163],[.208,-.062],[.218,-.055],[.222,-.043],
    [.221,-.011],[.216,.001],[.203,.004],[.196,.001],[.191,-.014],[.189,-.029]],64).rotation.x=tau/4
  ring(m.bronze,[x,y,z-.052],.216,.005,'z',64)
  ring(m.brass,[x,y,z+.003],.204,.003,'z',64)
  ring(m.iron,[x,y,z-.014],.19,.005,'z',64)
  const face=new T.CircleGeometry(.19,72)
  part(face,dials(speed),speed?[x,y,z-.023]:[0,0,-.023],speed?fixed:drive)
  for(let i=0;i<8;i++){
    const a=i*tau/8+tau/16,u=x+.212*Math.cos(a),v=y+.212*Math.sin(a)
    rod(m.bronze,[u,v,z-.001],[u,v,z+.005],.007,10)
    box(m.iron,[u,v,z+.005],[.009,.00145,.001]).rotation.z=a+.7
  }
  if(speed){
    const shape=new T.Shape()
    shape.moveTo(-.006,-.062);shape.lineTo(-.009,.013);shape.lineTo(0,.176)
    shape.lineTo(.009,.013);shape.lineTo(.006,-.062);shape.closePath()
    part(new T.ShapeGeometry(shape),m.crimson,[0,0,-.01],drive)
    rod(m.bronze,[0,-.061,-.015],[0,-.061,-.007],.015,12,drive)
  }else{
    const index=new T.Shape()
    index.moveTo(-.012,.192);index.lineTo(.012,.192);index.lineTo(0,.159);index.closePath()
    part(new T.ShapeGeometry(index),m.red,[x,y,z-.006])
  }
  rod(m.bronze,[x,y,z-.02],[x,y,z-.001],.021,24)
  bead(m.brass,[x,y,z-.002],[.015,.009,.012])
  // Convex thin front lens. Single shell to avoid double reflections.
  const lens=part(new T.SphereGeometry(.189,48,12,0,tau,0,tau/4),glass,[x,y,z-.001])
  lens.scale.y=.086;lens.rotation.x=tau/4
  return drive
}

export function bridge(b:Builder){
  const {root,m,box,rod,turned,bead,ring,pipe,batch}=b
  box(m.oak,[0,4.99,-5.49],[3.72,.99,.5],.024)
  box(m.oak,[0,4.99,-2.38],[3.72,.99,.14],.025)
  // Open aft lights: the actual stacks, rigging and evening sky can be seen from the helm.
  box(m.oak,[0,6.123,-2.34],[1.048,1.38,.132],.018)
  box(m.oak,[0,6.66,-2.34],[3.661,.229,.14],.019)
  box(m.trim,[0,5.5,-2.367],[3.636,.132,.197],.021)
  box(m.teak,[0,5.988,-2.417],[.896,1.101,.11],.017)
  box(m.brass,[0,5.993,-2.481],[.81,1.077,.038],.011)
  b.patch(chart(center),1,1,(u,v)=>[(.5-u)*.774,5.474+v*1.042,-2.504,u,v])
  for(const s of [-1,1]){
    for(const x of [.571,1.176,1.742]){
      box(m.trim,[x*s,6.079,-2.359],[.091,1.172,.124],.011)
      for(const y of [5.613,6.492])box(m.brass,[x*s,y,-2.39],[.101,.062,.119],.008)
    }
    box(m.teak,[1.193*s,6.326,-2.351],[1.167,.046,.114],.008)
    for(let i=0;i<3;i++){
      const x=s*(.318+i*.6)
      box(m.teak,[x,4.999,-2.471],[.53,.826,.047],.015)
      box(m.trim,[x,5.006,-2.503],[.451,.755,.023])
      box(m.oak,[x,5.006,-2.518],[.419,.701,.019])
    }
    rod(m.bronze,[s*.394,6.623,-2.407],[s*.394,6.623,-2.718],.019)
    rod(m.brass,[s*.358,6.542,-2.482],[s*.358,6.607,-2.482],.012)
    for(const y of [5.498,6.48])rod(m.bronze,[s*.389,y,-2.494],[s*.389,y,-2.51],.009)
  }
  rod(m.brass,[-.47,6.618,-2.709],[.47,6.618,-2.709],.059,20)
  rod(m.lamp,[-.399,6.582,-2.663],[.399,6.582,-2.663],.034,16)
  box(m.cream,[0,6.89,-4.05],[4.26,.21,3.97],.075)
  box(m.navy,[0,7.02,-4.05],[4.32,.08,4.04],.03)
  box(m.brass,[0,6.946,-4.05],[4.277,.025,3.992],.01)
  // Planked ceiling and lintels.
  box(m.teak,[0,6.78,-4.05],[3.8,.04,3.58])
  box(m.trim,[0,6.724,-5.718],[3.76,.095,.153],.015)
  for(const z of [-5.42,-4.72,-4.02,-3.32,-2.62])box(m.oak,[0,6.728,z],[3.64,.081,.085],.015)
  for(const s of [-1,1]){
    box(m.oak,[s*1.8,4.99,-3.82],[.12,.99,2.87])
    for(const z of [-5.72,-3.44,-2.35]){
      box(m.oak,[s*1.82,6.14,z],[.121,1.38,.12],.017)
      box(m.brass,[s*1.82,5.61,z],[.135,.134,.132],.009)
    }
    // Keep the outboard opening and the tea shelf unobstructed.
    box(m.trim,[s*1.07,6.14,-5.72],[.093,1.37,.115],.012)
    box(m.teak,[s*1.07,6.151,-5.653],[.053,1.183,.017],.006)
    for(const y of [5.61,6.638]){
      box(m.brass,[s*1.07,y,-5.71],[.102,.069,.148],.008)
      for(const side of [-1,1])
        rod(m.bronze,[s*1.07+side*.026,y,-5.637],[s*1.07+side*.026,y,-5.629],.008)
    }
    box(m.brass,[1.84*s,5.511,-4],[.13,.095,3.55],.016)
    box(m.lit[s===1?0:2],[1.83*s,6.106,-2.92],[.052,1.116,.93])
    box(m.teak,[1.86*s,6.448,-2.92],[.032,.044,.96])
    box(m.oak,[1.67*s,7.16,-5.43],[.41,.19,.41],.05)
    const nav=m.lamp.clone()
    nav.name=s===1?'Sancak feneri':'İskele feneri'
    nav.emissive.setHex(s===1?0x3bff9a:0xff2713);nav.color.setHex(s===1?0x007744:0x881807)
    turned(nav,[1.67*s,7.255,-5.43],[[.14,0],[.14,.204],[.115,.27],[0,.28]],16)
    for(const y of [7.27,7.501])rod(m.iron,[1.67*s,y,-5.43],[1.67*s,y+.035,-5.43],.158,16)
    for(let i=0;i<7;i++){
      const z=-5.57+i*.492
      box(m.trim,[s*1.88,5.023,z],[.026,.775,.44])
      box(m.oak,[s*1.899,5.023,z],[.019,.723,.395])
    }
    for(let i=0;i<3;i++){
      const x=s*(.3+i*.59)
      box(m.trim,[x,4.976,-5.756],[.54,.78,.042])
      box(m.oak,[x,4.976,-5.783],[.473,.715,.032])
      box(m.trim,[x,5.009,-2.287],[.547,.783,.06])
      box(m.oak,[x,5.009,-2.25],[.462,.681,.045])
    }
  }
  box(m.brass,[0,5.512,-5.71],[3.8,.094,.14],.012)
  box(m.trim,[0,5.47,-5.38],[3.58,.145,.67],.018)
  box(m.teak,[0,5.406,-5.056],[3.57,.055,.07],.014)
  box(m.brass,[0,5.493,-5.044],[3.534,.011,.011],.004)
  box(m.brass,[0,5.541,-5.103],[3.52,.0036,.008])
  for(let i=-6;i<=6;i++){
    const x=.255*i
    rod(m.bronze,[x,5.452,-5.052],[x,5.452,-5.041],.009,10)
  }
  // Three inset switches on the low coaming.
  for(const s of [-1,1]){
    const x=s*1.092
    box(m.teak,[x,5.197,-5.194],[1.05,.33,.148],.025)
    box(m.bronze,[x,5.197,-5.115],[.899,.256,.025],.014)
    box(m.navy,[x,5.197,-5.096],[.866,.234,.022],.012)
    for(let i=-1;i<=1;i++){
      const a=x+.25*i
      rod(m.brass,[a,5.22,-5.086],[a,5.22,-5.067],.056,20)
      rod(m.iron,[a,5.22,-5.075],[a,5.22,-5.053],.039,16)
      const p:P=[a,5.22+(i===s?.04:-.04),-5.002]
      rod(m.brass,[a,5.22,-5.057],p,.012)
      bead(i?m.teak:m.red,p,[.02,.02,.021])
    }
  }

  const lens=new T.MeshStandardMaterial({color:0x9cc2cd,transparent:true,opacity:.115,
    depthWrite:false,roughness:.09,metalness:.51,envMapIntensity:2.8})
  lens.name='Bombeli saat camı'
  const compass=instrument(b,false,lens),speedometer=instrument(b,true,lens)
  const wheel=new T.Group()
  wheel.name='Dümen'
  root.add(wheel)
  wheel.position.set(0,5.43,-4.954)
  rod(m.bronze,[0,5.43,-5.35],[0,5.43,-4.981],.085,24)
  ring(m.oak,[0,0,0],.314,.039,'z',80,wheel,14)
  ring(m.brass,[0,0,.037],.314,.0053,'z',80,wheel)
  ring(m.bronze,[0,0,.031],.297,.004,'z',80,wheel)
  for(let i=0;i<8;i++){
    const a=i*tau/8,x=Math.sin(a),y=Math.cos(a)
    turned(m.trim,[0,0,0],[[.03,.072],[.03,.112],[.021,.119],[.029,.129],[.018,.169],
      [.015,.214],[.02,.247],[.026,.267],[.021,.277],[.021,.312],[.018,.381],
      [.023,.408],[.029,.445],[.025,.454],[.013,.463],[0,.465]],14,wheel).rotation.z=-a
    for(const [d,e,r] of [[.246,.27,.024],[.34,.371,.031],[.375,.384,.024]]){
      rod(m.brass,[x*d,y*d,0],[x*e,y*e,0],r,16,wheel)
    }
    rod(m.brass,[x*.313,y*.313,.036],[x*.313,y*.313,.045],.012,12,wheel)
    if(i===0)rod(m.red,[x*.392,y*.392,0],[x*.406,y*.406,0],.023,16,wheel)
  }
  turned(m.brass,[0,0,0],[[.094,-.055],[.101,-.044],[.101,.035],[.094,.055],[.08,.058],
    [.073,.05],[.07,.055],[.062,.064],[0,.064]],56,wheel).rotation.x=tau/4
  rod(m.teak,[0,0,.06],[0,0,.071],.059,40,wheel)
  rod(m.brass,[0,0,.065],[0,0,.093],.037,6,wheel)
  for(let i=0;i<8;i++){
    const a=tau*i/8,x=.086*Math.sin(a),y=.086*Math.cos(a)
    rod(m.bronze,[x,y,.055],[x,y,.063],.0076,6,wheel)
  }
  batch(wheel)

  // Engine order handle follows speed and reverses on astern.
  speedPlate(b)
  const lever=new T.Group()
  root.add(lever)
  lever.position.set(1.24,5.761,-5.326)
  box(m.oak,[1.24,5.604,-5.326],[.193,.097,.265],.028)
  rod(m.bronze,[1.166,5.761,-5.326],[1.315,5.761,-5.326],.135,32)
  ring(m.brass,[1.24,5.761,-5.326],.136,.015,'x',36)
  pipe(m.brass,[[0,0,0],[0,.15,0],[0,.29,.034]],.017,9,8,lever)
  rod(m.teak,[-.097,.29,.034],[.097,.29,.034],.032,16,lever)
  for(const x of [-.099,.099])bead(m.brass,[x,.29,.034],[.013,.034,.034],12,lever)
  rod(m.crimson,[-.093,0,0],[-.093,.106,0],.005,9,lever)
  b.bead(m.brass,[-.093,.099,0],[.006,.009,.009],10,lever)
  for(const s of [-1,1])ring(m.brass,[s*.076,.29,.034],.032,.0025,'x',20,lever)
  batch(lever)
  return (speed:number,rudder:number,heading:number)=>{
    wheel.rotation.z=-rudder*2.61
    compass.rotation.z=heading
    speedometer.rotation.z=2.24-4.48*T.MathUtils.clamp(Math.abs(speed)*3600/(1852*32),0,1)
    lever.rotation.x=-T.MathUtils.clamp(speed/14,-.6,1)*.85
  }
}
