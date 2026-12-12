import {time,angle,type State} from '../sim'
import {smooth,clip} from '../route'
const {cos,sin}=Math
export type Swim={x:number,y:number,z:number,heading:number,lift:number,roll:number,k:number,age:number,turn:number,phase:number}
// The routes meet at the same bluff. The matriarch's trajectory remains in the world,
// even if the player stops dead or drives on. The calf uses the actual delayed wake.
export function adult(g:State,ago=0):Swim {
 const a=time(g)-ago-g.mother,k=10.15
 const x=(g.reunionX??-57)+66-10.78*a
 const z=-(g.reunionS??2070)-127+4.05*a+8*smooth(0,5,a)-46*smooth(6,15,a)
 const climb=smooth(.2,6.95,a),fall=smooth(7.4,13.2,a)
 return {x,y:-32+75*climb-4*fall,z,heading:-2.09+.56*smooth(1,7,a)+.7*fall,lift:.42*sin((a+.91)*.379)*(1-fall)*(.97-.62*climb)+.1*fall,
  roll:.11+.44*sin(a*.39)*(1.-.83*fall),k,age:a,turn:-.24*smooth(1,8,a)-.25*fall,phase:a*1.05-.94}
}
function lag(g:State,d:number){
 const frames=g.wake,idx=Math.max(0,12*d-(g.n%5)/5),m=Math.floor(idx)
 if(!frames.length)return [g.x,g.s,g.a,g.v]
 const a=frames[Math.min(frames.length-1,m)],b=frames[Math.min(frames.length-1,m+1)]
 return [a[0]+(b[0]-a[0])*(idx-m),a[1]+(b[1]-a[1])*(idx-m),a[2]+angle(b[2]-a[2])*(idx-m),a[3]+(b[3]-a[3])*(idx-m)]
}
export function young(g:State,ago=0):Swim{
 const a=time(g)-ago-g.child,h=time(g)-ago-g.mother
 const k=1.35
 const [cx,cs,ca,v]=lag(g,.55+ago),pa=lag(g,1.47+ago)[2]
 const moving=smooth(1,6,Math.abs(ago?v:g.v))
 // The tail sweeps towards the stern in a full starboard circle.
 const wide=3.23*smooth(.203,.437,Math.abs(angle(pa-ca)))
 const d=12.72+1.9*sin(.61*a)+wide,behind=1.7+1.8*sin(.91*a)-3*moving
 const glide=smooth(.1,3.2,a)
 let x=cx-d*cos(ca)-behind*sin(ca)
 let z=-cs-d*sin(ca)+behind*cos(ca)+6*(1-glide)
 let y=-8.4+12.8*glide+1.81*sin(1.44*a+2.9)+.98*sin(a*.67)
 let heading=ca+.14*sin(.61*a)+.41*(1-smooth(0,4.6,a))
 let lift=.17*cos(1.44*a+2.6)+.37*(1-smooth(1,3.4,a))
 let roll=-.19-.32*sin(.86*a+.45)
 let turn=clip(angle(pa-ca),-.63,.63)
 // A second call in the open lifts the calf alongside the boat. The tail
 // catches up with the gesture after the head has already tilted to listen.
 const beat=time(g)-ago-(g.whistle??-1000)
 if(beat>.3&&beat<5.8){
  const reply=smooth(.37,2.22,beat)*(1-smooth(2.56,5.67,beat))
  const rise=smooth(.33,1.31,beat)*(1-smooth(1.37,2.49,beat))
  const fall=smooth(2.48,3.3,beat)*(1-smooth(3.32,5.06,beat))
  y+=reply*3.47
  lift+=.31*rise-.29*fall
  roll-=.54*reply
  heading+=.24*reply
  turn-=.17*reply
 }
 if(g.mother>=0){
  const b=adult(g,ago),m=smooth(.0,3.2,h)
  const x0=g.reunionX??-57,z0=-(g.reunionS??2070)
  const flight=smooth(.05,9.5,h),settle=smooth(6.6,11.4,h)
  let px=x0-15-63*flight,pz=z0-6.7*h-8*smooth(0,6,h)
  px+=(b.x-22-px)*settle
  pz+=(b.z+29-pz)*settle
  const py=5.+12.7*smooth(.25,4.19,h)+3.1*smooth(5.6,9.8,h)+2*sin(1.72*h)
  let course=-1.06*smooth(.0,3.6,h)+.58*smooth(3.6,8.8,h)
  course+=(b.heading-course)*settle
  heading+=angle(course-heading)*m
  x+=(px-x)*m;z+=(pz-z)*m
  y+=(py-y)*m
  lift+=.27*sin(h*.76)*m;roll+=.64*sin(h*.66)*m;turn+=.43*sin(h*.67)*m
 }
 return {x,y,z,heading,lift,roll,turn,k,age:a,phase:2.38*a-.8}
}
export function omen(t:number):Swim{
 return {x:-36*(t+1.25),y:62,z:-6-5*(t+1.2),heading:-1.34,lift:.01,roll:.09,turn:.13,k:4.28,age:0,phase:t*.83}
}
