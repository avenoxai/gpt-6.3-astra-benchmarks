import {lifebelts} from './trimmings'
import * as T from 'three'
import { type Builder, type P,tau } from './craft'
import {lounge} from './salon'
import { identity } from './lettering'

function lifering(b:Builder,side:number,z:number,stern=false){
  const {m,ring,pipe,box,part}=b
  const x=stern?side*1.453:side*2.883, y=3.381
  const axis=stern?'z':'x'
  const cord:P[]=[]
  ring(m.red,[x,y,z],.35,.085,axis,64,b.fixed,18)
  for(let i=0;i<4;i++){
    const a=tau/8+i*tau/4
    const strap=part(new T.TorusGeometry(.35,.089,16,9,.418),m.cream,[x,y,z])
    if(stern)strap.rotation.z=a-.209
    else strap.rotation.set(0,tau/4,a-.209,'YXZ')
    for(let j=0;j<6;j++){
      const t=a+j*tau/24,d=.418+.085*Math.sin(j*tau/12)**2,u=d*Math.cos(t)
      cord.push([x+(stern?u:side*.037),y+d*Math.sin(t),z+(stern?.037:-u)])
    }
  }
  pipe(m.rope,cord,.014,78,7,b.fixed,true)
  for(const sign of [-1,1]){
    box(m.navy,[x+(stern?sign*.186:-side*.12),y+.28,z+(stern?-.107:sign*.186)],
      stern?[.038,.258,.086]:[.076,.26,.044])
  }
}

function saloon(b:Builder){
  const {m,box,rod,pipe,bead}=b
  lounge(b)
  const mark=lifebelts(b)
  // Protected edges, sill and a dark shadow line where the woodwork meets the deck.
  box(m.teak,[0,2.123,.55],[4.24,.219,13.618],.04)
  box(m.trim,[0,2.698,.55],[4.268,.081,13.646],.025)
  box(m.oak,[0,3.969,.55],[4.26,.095,13.658],.02)
  for(const side of [-1,1]){
    for(let j=0;j<14;j++){
      const z=-5.55+.94*j
      box(m.teak,[2.179*side,3.689,z],[.036,.047,.771])
      box(m.trim,[2.174*side,3.792,z],[.031,.208,.038])
      box(m.brass,[2.171*side,2.797,z],[.03,.043,.099])
      box(m.cream,[side*2.827,3.049,z-.43],[.074,2.136,.087])
      box(m.navy,[side*2.827,2.126,z-.43],[.111,.225,.119])
      box(m.brass,[side*2.827,3.897,z-.43],[.092,.051,.117])
      for(const dz of [-1,1])pipe(m.cream,[[side*2.827,3.75,z-.43],[side*2.827,3.954,z-.43+dz*.137],
        [side*2.827,4.112,z-.43+dz*.361]],.031,6,5)
    }
    box(m.cream,[side*2.827,3.049,7.18],[.074,2.136,.087])
    box(m.trim,[side*2.827,4.043,.598],[.131,.125,13.379])
    for(const z of [-4.098,4.367]){lifering(b,side,z);mark(side,z,false)}
    for(let i=0;i<3;i++){
      const x=side*(.317+i*.656)
      box(m.oak,[x,3.34,-6.244],[.59,1.23,.067])
      box(i?m.lit[i]:m.pane,[x,3.342,-6.285],[.507,1.117,.04])
      box(m.trim,[x,3.72,-6.31],[.549,.044,.022])
    }
    for(let i=0;i<2;i++){
      const x=side*(.983+i*.674)
      box(m.oak,[x,3.317,7.36],[.617,1.264,.078])
      box(m.lit[(i+(side>0?1:2))%3],[x,3.314,7.421],[.531,1.159,.066])
      box(m.trim,[x,3.686,7.463],[.56,.055,.037])
    }
    lifering(b,side,7.558,true);mark(side,7.558,true)
    // Aft saloon doors, fluted lower panels, long brass pulls and paired door lamps.
    const x=.301*side
    box(m.oak,[x,3.07,7.421],[.585,1.934,.132],.032)
    box(m.teak,[x,2.518,7.496],[.473,.572,.057],.017)
    for(let j=-2;j<=2;j++)box(m.trim,[x+j*.082,2.517,7.526],[.059,.488,.018])
    box(m.lit[side>0?2:1],[x,3.421,7.503],[.431,.977,.053],.026)
    box(m.trim,[x,3.713,7.54],[.453,.04,.036])
    for(const y of [2.781,3.025])rod(m.brass,[side*.062,y,7.486],[side*.062,y,7.613],.019)
    rod(m.brass,[side*.062,2.781,7.618],[side*.062,3.025,7.618],.021)
    box(m.trim,[side*.614,3.024,7.441],[.063,1.946,.188],.016)
    for(const dz of [7.645,-6.709]){
      const x=side*2.48
      rod(m.cream,[x,2,dz],[x,4.092,dz],.046)
      rod(m.navy,[x,2,dz],[x,2.243,dz],.078)
      rod(m.brass,[x,3.791,dz],[x,3.853,dz],.067)
      for(const dx of [-1,1])pipe(m.cream,[[x,3.72,dz],[x+dx*.145,3.973,dz],[x+dx*.31,4.123,dz]],.037,6)
      if(dz>0){
        rod(m.iron,[x,3.674,dz],[x,3.716,dz],.133,12)
        bead(m.lamp,[x,3.554,dz],[.105,.143,.105])
        rod(m.brass,[x,3.398,dz],[x,3.457,dz],.101,12)
      }
    }
  }
  box(m.trim,[0,4.038,7.645],[5.59,.126,.126])
  box(m.trim,[0,4.038,-6.709],[5.59,.126,.126])
  box(m.navy,[0,2.072,7.613],[1.431,.122,.583],.023)
  box(m.brass,[0,2.139,7.844],[1.403,.014,.063])
  for(const s of [-1,1]){
    // Timber bench below the after windows.
    for(let j=0;j<4;j++)box(m.trim,[s*1.435,2.457,7.522+j*.098],[1.241,.048,.081],.009)
    for(const x of [1.047,1.824]){
      box(m.navy,[s*x,2.251,7.65],[.053,.431,.4])
      box(m.brass,[s*x,2.404,7.65],[.056,.05,.421])
    }
  }
}

function boatDeck(b:Builder){
  const {m,box,patch,pipe,rod}=b
  // Rounded gallery corners and a slightly cambered aft fascia.
  const start=-7.31,finish=8.567
  function curve(z:number){
    const inset=Math.max(0,start+.942-z,z-finish+.942)
    return 2.98-.944+Math.sqrt(.944**2-inset**2)
  }
  for(const [y,mat] of [[4.079,m.teak],[4.495,m.deck]] as const){
    patch(mat,2,48,(u,v)=>{
      const z=start+v*(finish-start),x=(1-u*2)*curve(z)
      return [x,y,z,z/3.12,x/1.82]
    })
  }
  for(const [y0,y1,w,mat] of [[4.079,4.163,.982,m.navy],[4.163,4.361,1,m.cream],
    [4.361,4.393,1.006,m.brass],[4.393,4.503,1,m.trim]] as const){
    for(const s of [-1,1]){
      patch(mat,48,1,(u,v)=>{
        const z=start+(finish-start)*(s===1?1-u:u)
        return [s*w*curve(z),y0+(y1-y0)*v,z,z/1.7,v*.11]
      })
      box(mat,[0,(y0+y1)/2,s>0?finish:start],[4.187*w,y1-y0,.024])
    }
  }
  const sign=identity(false)
  for(const s of [-1,1]){
    patch(sign,1,1,(u,v)=>[(u-.5)*s*1.56,4.151+v*.241,s>0?finish+.028:start-.028,u,v])
    const edge:P[]=[]
    for(let i=0;i<=16;i++)edge.push([2.815*s,4.5,-6.34+.869*i])
    const last=edge[edge.length-1]
    for(const j of [1,2,3,4]){
      const a=tau*j/16
      edge.push([s*(2.043+.772*Math.cos(a)),4.5,last[2]+.8*Math.sin(a)])
    }
    const back=edge[edge.length-1][2]
    for(let i=1;i<=3;i++)edge.push([s*(2.043-i*.681),4.5,back])
    for(const f of [1,2,3,4]){
      const a=tau*f/16
      edge.unshift([s*(2.043+.772*Math.cos(a)),4.5,-6.34-.8*Math.sin(a)])
    }
    for(let i=1;i<=3;i++)edge.unshift([s*(2.043-i*.681),4.5,-7.14])
    for(const [j,[x,y,z]] of edge.entries()){
      if((j%2||j===0||j===edge.length-1)&&Math.abs(x)>1.99&&Math.abs(x)<2.81)continue
      if(x===0&&s<0)continue
      rod(m.cream,[x,y,z],[x,5.444,z],.023,6)
      rod(m.bronze,[x,y,z],[x,y+.078,z],.037,7)
    }
    for(const [level,mat,radius] of [[4.841,m.cream,.012],[5.112,m.cream,.014],[5.449,m.trim,.038]] as const){
      pipe(mat,edge.map(([x,,z])=>[x,level,z]),radius,74,6)
    }
    // Two unoccupied slatted benches at the after rail.
    const x=s*1.305
    for(const dx of [-.619,.619]){
      box(m.iron,[x+dx,4.713,7.42],[.062,.422,.466])
      box(m.iron,[x+dx,5.051,7.641],[.062,.694,.063]).rotation.x=.124
    }
    for(let j=0;j<4;j++){
      box(m.trim,[x,4.934,7.191+j*.127],[1.747,.042,.114],.008)
      box(m.oak,[x,5.026+j*.124,7.642+.019*j],[1.743,.103,.057])
    }
  }
}

export function promenade(b:Builder){
  saloon(b)
  boatDeck(b)
}
