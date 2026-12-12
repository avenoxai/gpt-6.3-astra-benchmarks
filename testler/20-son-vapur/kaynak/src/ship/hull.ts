import * as T from 'three'
import { type Builder,type P,tau } from './craft'
import { identity } from './lettering'

const end=25.4
// The station coordinate is continuous along the side, including the elliptical counter.
// Forefoot and deadwood pull inwards towards the keel independently of sheer.
function section(d:number){
  if(d<7){
    const a=1-d/7
    return {x:3.08*Math.pow(Math.max(0,1-a**1.87),.837),z:-12+d,h:a*a*.59}
  }
  if(d>19){
    const a=(d-19)*tau*.25/6.4
    return {x:3.08*Math.cos(a),z:7+5*Math.sin(a),h:.122*Math.sin(a)**2}
  }
  return {x:3.08,z:d-12,h:0}
}
function position(s:number,d:number,y:number,beam=1):P{
  const p=section(d)
  const keel=Math.max(0,.53-y)/2
  const stem=Math.max(0,(8-d)/8),stern=Math.max(0,(d-18)/(end-18))
  return [s*p.x*beam,p.h+y,p.z+(.45*stem**2-.21*stern**2)*(1.89-y)+keel*keel*(.24*stem-1.57*stern)]
}

function shell(b:Builder){
  const {m,patch}=b
  const plate=identity(true),bow=identity(false)
  for(const s of [-1,1]){
    function strake(mat:T.Material,low:number,high:number,w1:number,w2:number,n=112){
      patch(mat,n,1,(u,t)=>{
        const d=(s>0?1-u:u)*end
        const p=position(s,d,low+(high-low)*t,w1+(w2-w1)*t)
        return [...p,s*(d-end)/5.4,t]
      })
    }
    // Keel through rubbing strip, with turned edges and a narrow gold cove line.
    strake(m.crimson,-1.47,-1.27,0,.494,68)
    strake(m.crimson,-1.27,-.97,.494,.714,68)
    strake(m.crimson,-.97,-.57,.714,.87,68)
    strake(m.navy,-.57,-.13,.87,.952)
    strake(m.navy,-.13,.32,.952,.993)
    strake(m.navy,.32,.462,.993,.999)
    strake(m.brass,.462,.507,.999,1.003)
    strake(m.navy,.507,.552,1.003,1)
    strake(m.paint,.552,1.762,1,1)
    strake(m.iron,1.762,1.785,1,1.027)
    strake(m.navy,1.785,1.917,1.027,1.027)
    strake(m.brass,1.917,1.933,1.027,1.026)
    strake(m.navy,1.933,1.956,1.026,1)
    strake(m.cream,1.956,2.025,1,1)
    strake(m.trim,2.025,2.025,1,.947)
    strake(m.trim,2.025,2,.947,.947)
    patch(bow,28,1,(u,t)=>{
      const d=4.096-s*(u-.5)*1.76
      const p=position(s,d,1.02+.332*t,1.004)
      p[2]-=.012
      return [...p,u,t]
    })
  }
  patch(m.deck,2,112,(u,v)=>{
    const [x,y,z]=position(1-2*u,v*end,2,.947)
    return [x,y,z,z/3.12,x/1.82]
  })
  // Bend the brass-edged home port plaque to the counter.
  patch(plate,44,2,(u,v)=>{
    const p=position(u<.5?-1:1,end-Math.abs(u-.5)*3.64,.676+.739*v,1.013)
    p[2]+=.016
    return [...p,u,v]
  })
}

function rails(b:Builder){
  const {m,rod,pipe}=b
  for(const s of [-1,1]){
    function post(d:number,y:number):P{
      const [x,h,z]=position(s,d,2,.966)
      return [x,h+y,z*.991]
    }
    for(let i=s===1?0:1;i<=(s===1?26:25);i++){
      const d=end*i/26
      rod(m.cream,post(d,.013),post(d,.94),.026,7)
      rod(m.navy,post(d,.013),post(d,.114),.046,8)
      rod(m.brass,post(d,.844),post(d,.921),.036,8)
    }
    for(const [height,radius,mat] of [[.363,.013,m.cream],[.647,.015,m.cream],[.938,.041,m.trim]] as const){
      const pts=Array.from({length:42},(_,i)=>post(end*i/41,height))
      pipe(mat,pts,radius,75,7)
    }
  }
}

function skylights(b:Builder){
  const {m,rod,turned,ring,box,bead}=b
  const lens=m.pane.clone()
  lens.name='Lomboz camı'
  lens.roughness=.067;lens.envMapIntensity=4.8;lens.metalness=.74
  lens.color.setHex(0x648393)
  for(const s of [-1,1]){
    for(let i=-3;i<6;i++){
      const z=-1.32+1.14*i,y=1.28
      const hero=s===1&&i===0,n=hero?72:24
      const pos:P=[s*3.08,y,z]
      // Rubber gasket, recessed lens, broad bronze flange and individual fasteners.
      turned(m.navy,pos,[[.268,-.006],[.27,.011],[.253,.018],[.17,.02]],n).rotation.z=-s*tau/4
      turned(m.brass,pos,[[.251,.016],[.251,.025],[.243,.033],[.21,.033],[.199,.038],[.195,.062],
        [.182,.066],[.173,.053],[.173,.025]],n).rotation.z=-s*tau/4
      rod(hero||i%3!==0?m.pane:m.lit[(i+4)%3],[s*3.087,y,z],[s*3.11,y,z],.18,n)
      if(s===1&&(hero||i%3!==0)){
        // A convex bull's-eye glass bends the same harbour panorama as the brass.
        const glass=b.part(new T.SphereGeometry(.171,hero?64:22,hero?16:8,0,tau,0,tau/4),lens,[s*3.111,y,z])
        glass.rotation.z=-s*tau/4;glass.scale.y=.115
        ring(m.bronze,[s*3.137,y,z],.192,.006,'x',n)
        ring(m.iron,[s*3.114,y,z],.168,.007,'x',n)
      }
      for(let j=0;j<8;j++){
        const a=tau*j/8+.22,by=y+.228*Math.sin(a),bz=z+.228*Math.cos(a)
        rod(m.bronze,[s*3.112,by,bz],[s*3.122,by,bz],.014,6)
        if(hero)box(m.iron,[s*3.1225,by,bz],[.0015,.003,.019]).rotation.x=a
      }
      box(m.bronze,[s*3.116,y+.245,z],[.056,.057,.122])
      rod(m.brass,[s*3.138,y+.24,z-.078],[s*3.138,y+.24,z+.078],.031,hero?16:7)
      if(hero){
        for(const sign of [-1,1]){
          const p:P=[s*3.158,y-.206,z+.079*sign]
          rod(m.bronze,[s*3.115,p[1],p[2]],p,.019,12)
          bead(m.brass,p,[.013,.024,.043])
        }
      }
    }
    // Hawse on the rising bow, angled out from the stem.
    const d=2.04,[x,y,z]=position(s,d,1.18)
    const ax=Math.atan2(s*.65,1)
    const a=ring(m.navy,[x,y,z],.156,.049,'x')
    a.rotation.y+=ax
    const pipe=rod(m.iron,[x-s*.028,y,z+.021],[x+s*.028,y,z-.021],.149,24)
    pipe.scale.z=.89
  }
}

function fenders(b:Builder){
  const {root,m,turned,ring,rope}=b
  const lashings=new T.Group()
  root.add(lashings)
  const wheels:{mesh:T.Mesh,s:number,phase:number}[]=[]
  for(const s of [-1,1])for(const [j,z] of [-4.166,.39,4.95].entries()){
    const x=3.215*s,h=1.092+.039*Math.cos(j*4+s)
    const f=turned(m.rubber,[x,h,z],[[.243,-.123],[.283,-.135],[.395,-.135],[.46,-.109],[.477,-.062],
      [.477,-.051],[.469,-.048],[.469,-.041],[.477,-.037],[.477,-.007],[.47,-.004],[.47,.004],[.477,.007],
      [.477,.037],[.469,.041],[.469,.048],[.477,.051],[.477,.062],[.467,.089],[.446,.119],[.423,.131],
      [.406,.138],[.399,.138],[.397,.141],[.393,.141],[.391,.138],[.366,.135],[.363,.142],[.346,.142],
      [.343,.135],[.283,.135],[.279,.141],[.274,.141],[.269,.13],[.247,.124],[.241,.119],[.241,-.123]],52,root)
    f.rotation.z=-s*tau/4
    wheels.push({mesh:f,s,phase:j*3.4+s})
    const finish:P=[s*2.975,2.939,z+.085]
    const parent=s===1?lashings:b.fixed
    rope([[s*2.975,2.926,z-.009],[s*3.062,2.445,z-.033],[s*3.181,1.883,z-.045],
      [s*3.149,h+.57,z+.07],[s*3.118,h+.347,z+.061],[s*3.159,h+.21,z+.048],
      [s*3.302,h+.21,z+.052],[s*3.371,h+.281,z+.063],[s*3.361,h+.444,z+.05],
      [s*3.194,1.877,z],[s*3.065,2.445,z+.051],finish],.032,39,parent)
    for(let i=0;i<3;i++)ring(m.rope,[s*(3.163-i*.011),1.951+i*.048,z-.013],.048,.016,'y',12,parent)
    for(let i=0;i<3;i++)ring(m.rope,[s*2.978,2.938,z+.064+i*.038],.052,.018,'z',12)
  }
  b.batch(lashings)
  const bind=(lashings.children[0] as T.Mesh<T.BufferGeometry>).geometry.attributes.position as T.BufferAttribute
  bind.setUsage(T.DynamicDrawUsage)
  const rest=bind.array.slice()
  let last=0
  return (t:number,dock:number)=>{
    const deflection=Math.max(0,Math.min(1,dock))
    if(deflection!==last){
      for(let i=0;i<bind.count;i++){
        const k=T.MathUtils.smoothstep(rest[3*i+1],1.544,1.874)
        bind.setX(i,rest[3*i]-(rest[3*i]-3.08)*.51*(1-k)*deflection)
      }
      bind.needsUpdate=true;last=deflection
    }
    for(const {mesh,s,phase} of wheels){
      const push=s===1?deflection:0
      mesh.position.x=s*(3.215-.066*push)
      mesh.scale.y=1-.49*push
      mesh.scale.x=mesh.scale.z=1+.036*push
      mesh.rotation.y=.027*Math.sin(t*1.34+phase)*(1-push)
    }
  }
}

function bollards(b:Builder){
  const {m,box,turned,rod,pipe,rope,ring}=b
  // Clamps, fairleads, paired bitts and the line left on the windward side.
  for(const s of [-1,1])for(const z of [-7,6.9,9.6]){
    const x=s*(z===9.6?2.16:z===-7?2.45:2.74),y=z===-7?2.082:z===9.6?2.055:2.016
    box(m.navy,[x,y,z],[.344,.09,.892],.028)
    for(const e of [-1,1]){
      turned(m.iron,[x,y,z+e*.23],[[.149,.03],[.148,.1],[.09,.132],[.09,.306],[.138,.33],
        [.14,.356],[.121,.382],[0,.382]],14)
      for(const w of [-1,1])rod(m.bronze,[x+w*.126,y+.034,z+e*.38],[x+w*.126,y+.061,z+e*.38],.021,6)
    }
    rod(m.brass,[x,y+.243,z-.233],[x,y+.243,z+.233],.045,10)
    if(z!==9.6)continue
    // Coil resting on the sheer, with a tail running to the nearest after bitt.
    const coil:P[]=[]
    for(let j=0;j<=125;j++){
      const a=tau*j/19+(s===1?0:.39),d=.082+.0032*j
      coil.push([s*(1.156+d*(s===1?1.3:.92)*Math.cos(a)),2.05+d*.053*Math.sin(a),8.85+s*.155+d*(s===1?.88:1.02)*Math.sin(a)])
    }
    pipe(m.rope,coil,.025,198,6)
    rope([coil[coil.length-1],[s*1.082,2.048,8.641],[s*1.65,2.063,8.905],[s*1.918,2.115,9.257],
      [x-.12*s,2.209,9.348],[x,2.22,9.231],[x+.119*s,2.23,9.34]],.03,32)
    for(let i=0;i<2;i++)ring(m.rope,[x,2.213+.052*i,z-.23],.117,.027,'y',20)
  }
  // Stern fairlead and mooring capstan at the bow.
  box(m.navy,[0,2.184,11.633],[.531,.151,.294],.037)
  for(const s of [-1,1])rod(m.brass,[.166*s,2.184,11.633],[.166*s,2.392,11.633],.064)
  turned(m.navy,[0,2.284,-9.47],[[.41,-.139],[.386,.011],[.301,.057],[.325,.178],[.233,.237],[.212,.442],
    [.319,.478],[.331,.589],[0,.608]],24)
  ring(m.brass,[0,2.799,-9.47],.327,.02,'y')
}

export function hull(b:Builder){
  shell(b)
  rails(b)
  skylights(b)
  bollards(b)
  return fenders(b)
}
