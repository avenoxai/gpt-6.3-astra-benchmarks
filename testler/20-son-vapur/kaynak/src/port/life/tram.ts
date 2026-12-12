import * as T from 'three'
import {center} from '../../route'
import {ash,gold,ink,mahogany,PI,teal} from '../blocks'
import {Toy} from './workshop'

const ruby=0xbc3021,brass=0xe4ad55,cream=0xf8ddb5,umber=0x402521
function passenger(a:Toy,x:number,z:number,id:number){
  const profile=id%2?1:-1
  const top=[2.19,1.87,2.03,1.91,2.096,1.92][id]
  const hat=id===0||id===3
  const sepia=[0x4b2824,0x653124,0x562a27,0x552827,0x643126,0x4c2525][id]
  const face=profile*.032
  a.round(sepia,x,top,z,.201,.251,.016,-face)
  a.round(sepia,x-face,top+.045,z,.199,.197,.016)
  a.round(sepia,x+face*2,top-.055,z,.093,.123,.016)
  a.round(sepia,x+face*3,top-.013,z,.058,.045,.016)
  a.round(sepia,x-face,top-.132,z,.132,.187,.016)
  a.round(sepia,x-face,top-.26,z,.422,.223,.017,.038*profile)
  a.round(sepia,x,top-.444,z,.403,.445,.019)
  if(top>2.0)a.round(sepia,x,top-.61,z,.358,.265,.014)
  if(hat){
    a.round(umber,x,top+.104,z,.34,.043,.029,.05)
    a.round(umber,x-face,top+.134,z,.239,.087,.021)
  }else if(id%3===1)a.round(sepia,x-face*3.3,top+.116,z,.112,.117,.019)
  if(!id){
    const y=top-.14
    a.rail(sepia,[x+.127,y-.085,z],[x+.267,y+.032,z],.079)
    a.rail(sepia,[x+.267,y+.024,z],[x+.238,y+.293,z],.065)
    a.round(sepia,x+.239,y+.289,z,.083,.105,.052)
    a.rail(umber,[x+.23,y+.28,z],[x+.23,2.663,z],.018)
  }
}
function car(){
  const a=new Toy('Makaslı hat • 7')
  // The two cabs share one arched canopy, with a raised ventilating roof.
  a.box(ink,0,.447,0,7.43,.28,1.83)
  a.box(umber,0,.62,0,7.83,.16,2.21)
  a.box(ruby,0,1.07,0,7.71,.89,2.144)
  a.box(brass,0,1.508,0,7.816,.075,2.226)
  a.box(ruby,0,2.816,0,7.71,.32,2.12)
  a.box(ink,0,3.03,0,8.064,.16,2.4)
  a.frustum(0x526071,0,3.161,0,8.01,.13,2.393,.87,4)
  a.box(umber,0,3.297,0,5.92,.19,1.54)
  a.frustum(0x444552,0,3.46,0,6.3,.18,1.75,.937,4)
  const bulbs=[0xffba5b,0xffd388,0xffc270]
  for(const sign of [-1,1]){
    const out=sign*1.067
    a.box(ruby,0,.673,out,7.91,.139,.085)
    for(const y of [.795,1.329,2.66,2.936])a.box(brass,0,y,out,7.74,.041,.051)
    for(const axis of [-2.53,2.53]){
      a.tube(ink,axis,.337,sign*.566,axis,.337,sign*.731,.547)
      a.tube(ash,axis,.337,sign*.731,axis,.337,sign*.769,.342)
      a.tube(0x42444c,axis,.337,sign*.77,axis,.337,sign*.826,.203)
      a.box(umber,axis,.475,sign*.917,1.272,.17,.108)
    }
    for(let j=-4;j<=4;j++){
      const x=j*.84,d=Math.abs(j)===3
      const z=sign*1.027
      // Insets carry the silhouettes. Window bars and visor project past them.
      const yaw=sign===1?0:PI
      const tone=bulbs[(j+5)%3]
      a.pane(tone,x,1.964,z,.846,.897,.848+(j%2)*.116,yaw)
      a.pane(0xffb05c,x,2.536,z,.846,.236,.524,yaw)
      a.pane(0xa45a2b,x,1.585,z*1.006,.846,.122,.29,yaw)
      const index=[3,1,-1,4,-1,0,5,-1,2][j+4]
      if(index>=0)passenger(a,x+.063*(j%2),z*1.027,index)
      a.box(umber,x-.398,2.066,out,.088,1.19,.122)
      if(j!==4)a.box(cream,x+.413,2.08,out*1.02,.049,1.064,.14)
      a.box(0xe9b360,x,2.416,out,.842,.042,.088)
      a.box(0xa3241c,x,1.066,out,.693,.428,.049)
      a.pane(0xffc084,x*.741,3.277,sign*.787,.524,.107,.367,sign===1?0:PI)
      if(d){
        a.box(umber,x,1.067,sign*1.129,.77,.926,.066)
        a.box(0x94321f,x,1.04,sign*1.17,.59,.679,.072)
        a.box(ink,x,.454,sign*1.209,.947,.104,.365)
        a.tube(brass,x-.34,.57,sign*1.195,x-.34,1.86,sign*1.195,.043)
      }
    }
    a.box(0x77171a,0,1.059,sign*1.119,1.491,.419,.103)
    a.box(brass,0,1.059,sign*1.18,1.43,.388,.053)
    a.box(0xa52f1a,0,1.059,sign*1.217,1.381,.333,.043)
    a.tube(cream,-.115,1.178,sign*1.257,.118,1.178,sign*1.257,.049)
    a.tube(cream,.118,1.178,sign*1.257,-.058,.938,sign*1.257,.043)
    const end=sign*3.856
    a.box(0xcb3b21,end,1.221,0,.169,.78,1.831)
    for(let j=-1;j<=1;j++){
      const x=j*.641
      a.pane(bulbs[j+1],end,2.122,x,.622,1.087,.84,PI*.5*sign)
      a.box(umber,end,2.12,x-.312,.071,1.09,.067)
      a.box(0xe9b360,end,2.412,x,.083,.044,.667)
      a.box(0xa6221b,end,2.862,x,.119,.147,.621)
    }
    for(const k of [-1,1]){
      a.box(cream,end,2.12,k*1.018,.159,1.156,.156)
      a.tube(brass,end+sign*.062,1.223,k*.712,end+sign*.109,1.223,k*.712,.158)
      a.tube(0xf55e2e,end+sign*.116,1.223,k*.712,end+sign*.148,1.223,k*.712,.118,1.71)
    }
    a.tube(ink,end,.992,0,end+sign*.219,.992,0,.34)
    a.tube(brass,end+sign*.217,.992,0,end+sign*.249,.992,0,.295)
    a.tube(0xffd38d,end+sign*.247,.992,0,end+sign*.267,.992,0,.227,2.7)
    a.box(ink,end+sign*.121,.491,0,.163,.276,1.32)
    // Twin hinged collectors terminate at the overhead wire.
    for(const z of [-.23,.23]){
      a.rail(ink,[sign*.327,3.515,z],[sign*1.039,4.248,z],.062)
      a.rail(ink,[sign*1.039,4.248,z],[sign*.216,4.927,z],.053)
    }
  }
  a.box(ink,0,4.932,0,.721,.071,1.042)
  return a
}

function track(){
  const a=new Toy('Çinili Kemer • duraklar')
  for(let j=-24;j<=24;j++)a.box(umber,j*.751,.012,0,.164,.061,1.92)
  for(const side of [-1,1]){
    a.box(0x826e60,0,.053,.651*side,37.55,.069,.103)
    const x=side*15.72
    a.box(0x513438,x,.149,2.231,6.74,.297,1.453)
    a.box(ash,x,.311,2.231,6.882,.105,1.53)
    for(const u of [-2.92,2.92]){
      a.box(mahogany,x+u,2.066,2.754,.144,3.67,.146)
      for(const k of [-1,1])a.rail(mahogany,[x+u,3.126,2.754],[x+u+k*.531,3.664,2.754],.114)
      a.box(gold,x+u,3.13,2.754,.196,.102,.186)
      a.box(0x423128,x+u,.536,2.754,.246,.433,.24)
      a.box(0x7c5636,x+u*.59,.799,2.451,1.438,.093,.497)
      for(const p of [-1,1])a.box(ink,x+u*.59+p*.559,.557,2.451,.091,.515,.335)
    }
    a.box(0x443331,x,3.683,2.13,7.469,.149,2.557)
    a.frustum(teal,x,4.008,2.13,7.62,.573,2.716,.632,4)
    a.box(brass,x,3.753,3.411,7.483,.07,.103)
    a.round(0xffce83,x,3.236,2.721,.329,.367,.329,0,0,1.2)
    a.tube(ink,x,3.589,2.721,x,3.382,2.721,.051)
    a.tube(0x342e29,side*18.21,0,-2.09,side*18.21,5.342,-2.09,.119)
    a.box(ink,side*18.21,5.181,-.939,.105,.117,2.571)
    a.rail(ink,[side*18.21,4.291,-2.09],[side*18.21,5.194,-.497],.062)
    a.box(brass,side*18.21,5.062,0,.304,.221,.183)
    a.box(ink,side*18.83,.479,0,.161,.945,1.813)
  }
  a.box(0x342e29,0,4.985,0,36.42,.045,.045)
  return a
}

export function tram(root:T.Group,mat:T.Material){
  const base=new T.Group()
  const at=center(510)
  base.name='İki yaka'
  base.position.set(at,20.3,-510)
  base.rotation.y=-Math.atan((center(511)-center(509))*.5)
  const coach=car().solid(mat)
  const rails=track().solid(mat)
  coach.castShadow=true
  base.add(rails,coach)
  root.add(base)
  return (t:number,x:number,s:number)=>{
    const d=Math.hypot(x-at,s-510)
    base.visible=d<358
    if(!base.visible)return
    coach.castShadow=d<95
    // One minute contains five single crossings. Two seconds of dwell at each end.
    const phase=((t+7.4)%24+24)%24
    const q=Math.min(1,(phase%12)*.1)
    const ramp=.2
    const progress=q<ramp?q*q/(2*ramp):q>1-ramp?(1-ramp)-(1-q)**2/(2*ramp):q-ramp*.5
    coach.position.x=(phase<12?1:-1)*14.25*(2*progress/(1-ramp)-1)
  }
}
