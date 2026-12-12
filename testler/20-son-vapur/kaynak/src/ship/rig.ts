import * as T from 'three'
import { type Builder,type P,tau,v } from './craft'

function funnel(b:Builder,z:number,fore:boolean){
  const {m,turned,rod,ring,pipe,box,bead}=b
  const incline=.091
  const k=(y:number)=>z+(y-4.5)*incline
  function band(mat:T.Material,y:number,profile:[number,number][]){
    const p=turned(mat,[0,y,k(y)],profile,44)
    p.rotation.x=incline
  }
  band(m.navy,4.466,[[1.03,-.12],[1.03,.12],[.993,.141],[.973,.433],[.885,.485],[.819,.617],[.74,.636]])
  band(m.bronze,4.65,[[1.011,-.028],[1.024,.018],[1.009,.052],[.95,.059]])
  band(m.ochre,4.91,[[.81,-.012],[.813,.191],[.79,.216],[.736,3.161],[.746,3.208]])
  band(m.navy,8.091,[[.748,-.045],[.746,.516],[.728,.76],[.721,1.315],[.773,1.362],[.788,1.437],[.609,1.431],[.61,.311],[0,.305]])
  band(m.cream,8.561,[[.746,-.031],[.747,.327]])
  band(m.iron,9.373,[[.776,-.027],[.807,-.011],[.812,.052],[.793,.067],[.741,.063]])
  for(const [y,r] of [[5.13,.806],[6.176,.783],[7.26,.76],[8.073,.759],[8.539,.75],[8.901,.747]]){
    const mat=y>7.9?m.iron:m.bronze
    for(const delta of [0,.04]){
      const o=ring(mat,[0,y+delta,k(y+delta)],r,.014,'y',32)
      o.rotation.x+=incline
    }
  }
  // Ladder and inspection hoops remain connected to the banded shell along the rake.
  const side=fore?1:-1
  for(const e of [-1,1]){
    rod(m.iron,[side*.921,5.002,k(5.002)+e*.174],[side*.85,9.346,k(9.346)+e*.174],.022)
    for(const y of [5.122,7.259,8.898])rod(m.iron,[side*.714,y,k(y)+e*.174],[side*.927,y,k(y)+e*.174],.02)
  }
  for(let i=0;i<=14;i++){
    const y=5.18+.288*i,x=side*(.92-.0048*i)
    rod(m.iron,[x,y,k(y)-.179],[x,y,k(y)+.179],.017,6)
  }
  // A separate steam riser with flanged joints and a turned pressure whistle.
  const x=-side*.867
  rod(m.bronze,[x,4.534,k(4.534)],[x,8.881,k(8.881)],.069,14)
  for(const h of [5.184,6.393,7.584,8.381]){
    rod(m.iron,[x,h-.046,k(h-.046)],[x,h+.046,k(h+.046)],.108,10)
    rod(m.bronze,[x,h,k(h)],[.7*Math.sign(x),h,k(h)],.034)
  }
  if(fore){
    turned(m.brass,[x,8.785,k(8.785)],[[.103,0],[.122,.058],[.097,.126],[.072,.152],
      [.147,.204],[.148,.58],[.12,.62],[.1,.624],[0,.659]],20).rotation.x=incline
  }else{
    pipe(m.bronze,[[x,8.805,k(8.805)],[x,8.987,k(8.987)],[-side*.733,9.066,k(9.066)],
      [-side*.665,9.066,k(9.066)]],.07,10,8)
  }
  for(const s of [-1,1]){
    for(const h of [-1,1]){
      const a:P=[.583*s,8.098,k(8.098)+h*.477]
      const c:P=[s*2.637,4.563,z+h*1.503]
      rod(m.navy,a,c,.014,6)
      bead(m.iron,a,[.067,.064,.062],8)
      box(m.navy,[c[0],4.534,c[2]],[.157,.095,.192])
      const lerp=(t:number):P=>v(...c).lerp(v(...a),t).toArray()
      rod(m.brass,lerp(.032),lerp(.118),.033,8)
      rod(m.bronze,lerp(.051),lerp(.097),.047,6)
    }
  }
  return v(0,9.53,k(9.53))
}

function ventilators(b:Builder){
  const {m,rod,ring,pipe,box,turned}=b
  for(const s of [-1,1]){
    for(const [z,h] of [[-1.31,5.917],[5.687,5.799]]){
      const x=s*1.636
      turned(m.cream,[x,4.488,z],[[.311,0],[.311,.097],[.28,.136],[.232,.185],[.192,.208],
        [.19,h-4.82]],16)
      ring(m.navy,[x,4.611,z],.301,.026,'y',20)
      ring(m.bronze,[x,5.075,z],.19,.019,'y',20)
      pipe(m.cream,[[x,h-.371,z],[x,h-.159,z],[x+.092*s,h-.04,z],[x+.216*s,h,z]],.19,9,12)
      turned(m.cream,[x,h,z],[[.175,.126],[.211,.193],[.221,.252],[.298,.331],[.328,.35],[.332,.381],
        [.313,.389]],24).rotation.z=-s*tau/4
      turned(m.red,[x,h,z],[[.316,.389],[.287,.368],[.23,.308],[.193,.263],[.168,.252]],24).rotation.z=-s*tau/4
      rod(m.iron,[x+.223*s,h,z],[x+.255*s,h,z],.173,20)
    }
    // Lifejacket chests with a bronze hasp, ventilating slats and raised feet.
    const x=s*1.766
    box(m.navy,[x,4.553,2.201],[.615,.136,1.896],.048)
    box(m.cream,[x,4.79,2.201],[.673,.397,1.921],.039)
    box(m.oak,[x,5.004,2.201],[.702,.077,1.96],.031)
    for(const z of [1.49,2.92]){
      box(m.brass,[x,5.048,z],[.716,.017,.071])
      box(m.bronze,[x+.338*s,4.9,z],[.029,.267,.063])
    }
    for(let i=0;i<5;i++)box(m.navy,[x+.339*s,4.659+i*.061,2.206],[.021,.022,.836])
  }
  box(m.navy,[0,4.568,6.255],[1.772,.17,1.157],.039)
  box(m.trim,[0,4.674,6.255],[1.631,.086,1.067],.015)
  for(let i=0;i<15;i++)box(m.teak,[i*.103-.721,4.724,6.255],[.045,.034,.937])
  for(let j=0;j<9;j++)box(m.oak,[0,4.726,5.844+j*.103],[1.509,.031,.031])
}

function mast(b:Builder){
  const {m,rod,ring,bead,turned}=b
  turned(m.oak,[0,7.026,-3.31],[[.169,0],[.122,.211],[.107,.36],[.044,3.312]],18)
  for(const y of [7.278,8.737,9.368,10.139])rod(m.brass,[0,y,-3.31],[0,y+.067,-3.31],y<8?.145:.093)
  rod(m.iron,[0,10.31,-3.31],[0,10.479,-3.31],.078,12)
  bead(m.lamp,[0,10.43,-3.31],[.098,.121,.098])
  ring(m.iron,[0,10.499,-3.31],.09,.018,'y',12)
  for(const s of [-1,1]){
    rod(m.oak,[0,9.332,-3.31],[1.763*s,9.388,-3.31],.059,10,b.fixed,.032)
    rod(m.brass,[s*1.631,9.386,-3.31],[s*1.698,9.387,-3.31],.051)
    rod(m.iron,[0,10.256,-3.31],[s*1.716,9.388,-3.31],.011,6)
    rod(m.navy,[0,10.218,-3.31],[s*1.812,7.047,-5.724],.014,6)
    rod(m.navy,[0,10.218,-3.31],[s*1.812,7.047,-2.389],.014,6)
    rod(m.rope,[s*1.59,9.391,-3.31],[s*1.657,7.039,-3.344],.012,6)
    rod(m.rope,[s*1.575,9.391,-3.31],[s*1.462,7.039,-3.394],.009,6)
  }
  rod(m.iron,[0,9.036,-3.31],[0,9.036,-3.586],.048)
  rod(m.iron,[0,9.02,-3.586],[0,9.097,-3.586],.134,12)
  bead(m.lamp,[0,9.178,-3.586],[.105,.128,.105])
}

function ensign(b:Builder){
  const {m,root,part,rod,ring,bead}=b
  const base:P=[0,2.131,11.394],top:P=[0,5.884,11.691]
  rod(m.oak,base,top,.064,14,b.fixed,.039)
  rod(m.brass,base,[0,2.471,11.419],.097,16)
  rod(m.brass,[0,5.754,11.68],top,.054,12)
  bead(m.brass,top,[.079,.083,.079])
  for(const y of [4.463,5.734])ring(m.brass,[0,y,11.394+(y-base[1])*.079],.067,.014,'y',12)
  rod(m.rope,[.054,2.676,11.438],[.06,5.77,11.691],.011,6)
  const nx=36,ny=11
  const cloth=part(new T.PlaneGeometry(1.92,1.28,nx,ny),m.flag,[0,5.114,11.632],root)
  cloth.name='Kıç sancağı'
  cloth.frustumCulled=false
  const xyz=cloth.geometry.attributes.position as T.BufferAttribute
  xyz.setUsage(T.DynamicDrawUsage)
  return (t:number,speed:number,wx:number,wz:number)=>{
    const x=wx+.39*Math.sin(1.41*t),z=wz+speed
    const free=Math.min(1,Math.hypot(x,z)/5.6)
    const dir=Math.atan2(x,z+.01)
    const hang=(1-free)**1.45
    // Integrate along each warp thread to keep the silk inextensible.
    // Slacking to a vertical drape hides the change of direction at zero airspeed.
    for(let j=0;j<=ny;j++){
      const v=.5-j/ny
      let px=.057,py=1.28*v,pz=v*.102
      for(let i=0;i<=nx;i++){
        xyz.setXYZ(j*(nx+1)+i,px,py,pz)
        const u=i/nx,wave=t*(4.68+free*2.32)-u*9.84
        const yaw=dir+.31*Math.sin(t*2.91-u*2.8)+.41*Math.cos(wave+v*.88)
          +.29*u*Math.cos(wave*1.92-v*1.26)
        const pitch=-hang*1.566-(.086+.094*Math.sin(wave*.85+v)+.101*u*Math.cos(wave+.45*v))*(1-hang)
        const distance=1.92/nx
        px+=Math.sin(yaw)*distance*Math.cos(pitch)
        py+=Math.sin(pitch)*distance
        pz+=Math.cos(yaw)*distance*Math.cos(pitch)
      }
    }
    xyz.needsUpdate=true
    cloth.geometry.computeVertexNormals()
  }
}

export function rigging(b:Builder){
  mast(b)
  ventilators(b)
  const stacks=[funnel(b,.13,true),funnel(b,3.97,false)]
  return {stacks,flag:ensign(b)}
}
