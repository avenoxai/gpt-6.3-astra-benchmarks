import {type State,K,angle,time} from '../src/sim'
import {fairway,clip,smooth} from '../src/route'
// A test driver. It can only press the same keys as the player.
export function navigate(g:State,outer=false,rough=false,soft=false){
 let s=g.s,t=time(g)
 const tagged=rough&&!g.hits&&!g.rescues
 const hold=rough&&g.resetThrottle
 const approach=s>1565&&g.arrival<0
 const mist=smooth(1085,1165,s)*(1-smooth(1520,1590,s))
 const ahead=clip(10+g.v*(1.44-.56*mist),11,27)
 const aimS=s+ahead
 const dark=s>1610&&s<1700
 let x=fairway(aimS,outer)

 if(g.arrival>=0&&g.child<0)x=.25
 const aim=angle(Math.atan2(x-g.x,ahead)-g.a)
 let turn=aim-g.spin*(soft?.41:.33)-g.r*(soft?.16:.119)
 const limit=dark?.017:.033
 const v=g.mother>=0?.12:g.arrival>=0?10:tagged&&approach?12:s>1663?1.4:s>1654?2.5:s>1635?4.7:s>1617?7:11.2-mist*3.6
 let k=(turn>limit?K.right:turn< -limit?K.left:0)|(g.v<v-.16?K.up:g.v>v+.4?K.down:0)
 if(t-g.horn>(mist?.12+6:8.13)&&t>2.37&&g.arrival<0&&s<1600)k|=K.horn
 if(g.arrival>=0&&g.child<0)k=t-g.arrival>=1.72&&t-g.horn>6?K.horn:0
 if(g.child>=0&&t-g.child<3.57)k=0
 if(hold)k=0
 if(g.mother>=0)k=g.v>1?K.down:0
 return k
}
