import * as T from 'three'
import {young} from './motion'
import {type State,time} from '../sim'
import {smooth} from '../route'

// Project the rostrum and the trailing stock through the cloud deck. The split
// remains where it opened after the animal leaves, rather than following it.
export function rifts(g:State,large:T.Vector4,small:T.Vector4){
 if(g.mother>=0){
  const a=time(g)-g.mother
  const front=smooth(.46,4.85,a),close=smooth(6.4,11.75,a)
  const lift=smooth(.27,3.15,a)*(1-smooth(4.4,9.2,a))
  large.set((g.reunionX??-57)-5+27*front+5*close,-(g.reunionS??2070)-106.-5*front-3*close,
   26*front-25*close-5.1,lift)
 }else large.set(0,0,-100,0)
 if(g.child>=0){
  const p=young(g),k=smooth(0,1.6,p.age)*(1-smooth(2.23,5,p.age))
  small.set(p.x,p.z,10.45*k-4,k)
 }else small.set(0,0,-100,0)
}
export const fissure=`
 float cutAt(vec2 xz){
  if(rupture.z< -20.)return 999.;
  vec2 d=xz-rupture.xy;
  vec2 q=vec2(.966*d.x-.257*d.y,.257*d.x+.966*d.y);
  q.y+=2.38*sin(q.x*.139+u*.71)*rupture.w;
  float rear=smoothstep(11.,47.,q.x);
  return length(q*vec2(.423+.099*rear,1.+.31*rear))-rupture.z;
 }
 float calfAt(vec2 xz){
   return length((xz-companion.xy)*vec2(1.,.6))-companion.z;
 }`

