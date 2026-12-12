import {hullContact,type Touch} from './hull-contact'
import {width,fairway,course,center,tangent,wind,rocks,smooth,clip,berths} from './route'
export const DT=1/60
export const K={up:1,down:2,left:4,right:8,horn:16,rescue:32,cam:64}
export const angle=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v))
export const handling={
 old:{helm:.069,spin:.067,yaw:.6,low:.42,follow:.064,drag:.16,brake:3.1},
 heavy:{helm:.039,spin:.042,yaw:.52,low:.21,follow:.044,drag:.113,brake:2.67},
 tide:{helm:.054,spin:.062,yaw:.541,low:.244,follow:.068,drag:.143,brake:3.18},
 coast:{helm:.075,spin:.088,yaw:.554,low:.245,follow:.083,drag:.134,brake:3.29}
}
export type Response=keyof typeof handling
export function state(feel:Response='tide'){
 return {feel,rub:-1000,whistle:-1000,waiting:-1000,safe:-1000,call:-1000,impact:0 as number,obstacle:'' as Touch|'',cross:0,n:0,x:0,s:0,a:0,v:0,r:0,spin:0,follow:0,boost:0,prev:0,cam:false,horn:-1000,hx:0,hs:0,horns:0,route:0,hits:0,bump:-1000,recoil:-1000,resetThrottle:false,rescues:0,arrival:-1000,quality:0,child:-1000,childS:undefined as number|undefined,mother:-1000,reunionX:undefined as number|undefined,reunionS:undefined as number|undefined,done:false,checkpoint:0,cue:'',slip:0,alarms:[] as [number,string][],wake:[] as [number,number,number,number][]}
}
export type State=ReturnType<typeof state>
export const time=(g:State)=>g.n*DT
export const echo=(g:State)=>smooth(0,.6,time(g)-g.horn)*(1-smooth(3,5.4,time(g)-g.horn))
export const mist=(g:State)=>smooth(1070,1210,g.s)*(1-smooth(1510,1640,g.s))
export const arch=(g:State)=>g.route===1?Math.max(...berths.map(p=>1-smooth(5,25,Math.abs(g.s-p)))):0
export const next=(g:State,d=45)=>fairway(g.s+d,g.route===2)
export function bearing(g:State){
 const lead=45-21*mist(g)
 return angle(Math.atan2(next(g,lead)-g.x,lead)-g.a)
}
export const ticksSince=(g:State,at:number)=>g.n-Math.round(at*60)
export const cool=(g:State)=>Math.max(0,360-ticksSince(g,g.horn))
export const tied=(g:State)=>g.arrival>=0&&(g.child<0||ticksSince(g,g.child)<204)
export const aligned=(g:State)=>g.x> -5.8&&g.x<.86&&Math.abs(g.a)<.34
export const dockReady=(g:State)=>aligned(g)&&!g.resetThrottle&&time(g)-g.bump>.64&&g.v>=0&&g.v<=2.57&&ticksSince(g,g.recoil)>71
function fire(g:State,cue:string){
 // Preserve short, simultaneous one-shots. Playback consumes one event per tick.
 if(g.cue)g.alarms.push([g.n+1,g.cue])
 g.cue=cue
}
function rescue(g:State){
 if(!tied(g)&&g.mother<0){
  g.s=g.arrival<0?g.checkpoint:Math.max(1716,g.s)
  if(g.s<340)g.route=0
  g.x=fairway(g.s,g.route===2)
  g.wake=[]
 }
 g.a=tied(g)?0:course(g.s,g.route===2)
 g.follow=g.a;g.spin=g.r=g.v=g.slip=g.cross=g.boost=0
 g.impact=0;g.resetThrottle=false;g.bump=g.recoil=g.rub=-1000;g.rescues++
}
export function step(g:State,k:number){
 if(g.done)return
 const press=k&~g.prev
 g.prev=k; g.n++;g.cue=''
 const t=time(g)
 const due=g.alarms.findIndex(([n])=>n<=g.n)
 if(due>=0)g.cue=g.alarms.splice(due,1)[0][1]
 if(press&K.cam)g.cam=!g.cam
 if(press&K.rescue){rescue(g);g.safe=t}
 if(press&K.horn&&cool(g))g.waiting=t
 if(press&K.horn&&!cool(g)){
  g.horn=t;g.hx=g.x;g.hs=g.s;g.horns++;fire(g,'horn')
  if(g.arrival>=0&&g.child<0)g.call=t
  else if(g.arrival<0)g.alarms.push([g.n+113,'bell'])
  else if(g.child>=0&&g.mother<0&&g.s<2032){
   g.whistle=t
   g.alarms.push([g.n+98,'reply'])
  }
 }
 if(g.n%1331===300)g.alarms.push([g.n+1,'seagull'])
 if(g.n%932===600)g.alarms.push([g.n+1,'chime'])
 const outer=g.route===2
 const wall=center(g.s,outer),a0=tangent(g.s,outer)
 const w=wind(g.x,g.s,t)
 const fast=(outer&&g.s>360&&g.s<1060)?0:1
 const flow=fast*smooth(290,430,g.s)*(1-smooth(955,1090,g.s))
 const lined=1-smooth(.12,.48,Math.abs(angle(g.a-a0)))
 g.boost+=(flow*lined*(1-smooth(4,15,Math.abs(g.x-wall)))*smooth(3,8,g.v)-g.boost)*.04
 const berth=tied(g)
 const dynamics=handling[g.feel]
 if(g.resetThrottle&&!(k&K.up))g.resetThrottle=false
 const steer=Number(!!(k&K.right))-Number(!!(k&K.left))
 const opposite=steer*g.r<0
 const rate=g.feel==='tide'?(opposite?.099:steer?dynamics.helm:.079):dynamics.helm
 g.r+=(steer-g.r)*rate
 const authority=dynamics.low+(dynamics.yaw-dynamics.low)*smooth(0,8,Math.abs(g.v))
 g.spin+=(authority*g.r-g.spin)*dynamics.spin
 const push=berth||g.resetThrottle?0:k&K.down?-1:k&K.up?1:0
 const accel=push*g.v<0?dynamics.brake:push>0?1.84:push<0?1.15:0
 g.v=clip(g.v+(push*accel-g.v*(push?.068:dynamics.drag))*DT,-3.5,10.3+4.2*g.boost)
 // The engine can arrest the spring-back while the lever stays forward,
 // but it cannot pay out forward thrust until it returns to neutral.
 if(g.resetThrottle&&g.v<0)g.v=Math.min(0,g.v+1.44*DT)
 if(berth){
  g.v*=.94;g.spin*=.73;g.a*=.946;g.x+=(.37-g.x)*.042;g.cross=g.slip=0
  if(g.call>=0&&ticksSince(g,g.call)>=101&&g.child<0){g.child=t;g.childS=g.s;fire(g,'child')}
 }else{
  // A short transverse push as the last line clears the bollard. Keep the
  // stern out of the rubber fenders until the screw has steerage.
  if(g.child>=0&&ticksSince(g,g.child)===204)g.slip=-4.45
  g.a=angle(g.a+g.spin*DT)
  const factor=smooth(0,3,Math.abs(g.v))
  g.x+=(g.v*Math.sin(g.a)+w.x*.16*factor+g.slip)*DT
  g.s+=(g.v*Math.cos(g.a)-w.z*.07*factor+g.cross)*DT
  g.slip*=.954;g.cross*=.954
 }
 const touch=hullContact(g)
 g.a=angle(g.a)
 if(touch){
  const {x:dx,s:ds,kind,lever}=touch
  const dot=dx*Math.sin(g.a)+ds*Math.cos(g.a)
  const across=dx*Math.cos(g.a)-ds*Math.sin(g.a)
  const energy=Math.abs(g.v*dot)+Math.abs(lever*across*g.spin)
  const sustained=g.obstacle===kind&&t-(g.rub??-1000)<.45
  g.rub=t
  if(t-g.bump>1.16&&!sustained){
   g.impact=clip(.12+energy*.097)
   g.obstacle=kind;g.bump=t;g.hits++
   g.v*=.54-.38*Math.abs(dot)
   const impulse=1.2+3.26*g.impact
   g.slip=dx*impulse;g.cross=ds*impulse
   g.spin=g.spin*.26+lever*across*.03
   fire(g,'hit')
  }else if(g.v*dot<0){
   g.v*=1-.16*dot*dot
   if(g.spin*across*lever<0)g.spin*=.58
  }
 }
 if(g.s<340)g.route=0
 if(g.s>=377&&g.s<990){
  const inner=center(g.s),outer=center(g.s,true)
  const left=inner+width(g.s)-3.36,right=outer-width(g.s,true)+3.36
  if(!g.route)g.route=g.x>(inner+outer)*.5?2:1
  // Hold the choice through the overlap. An outside ship can still be
  // closer to the middle of the narrow channel than the centre of its own.
  if(g.x>left&&g.x>=right)g.route=2
  if(g.x<right&&g.x<=left)g.route=1
 }
 const lane=g.route===2
 const c=center(g.s,lane)
 if(g.arrival<0&&g.s>=1670&&g.s<1675.5&&ticksSince(g,g.recoil)>71){
  if(dockReady(g)){
   g.arrival=t;g.quality=Math.round(100-10*Math.abs(g.v-1)-32*Math.abs(g.a)-2*Math.abs(g.x))
   fire(g,'soft');g.alarms.push([g.n+42,'rope'])
  }else if(g.s>=1675&&g.x> -7.9&&g.x<1&&g.v*Math.cos(g.a)>=0){
   g.s=Math.min(1675,g.s);g.v=-3.4*Math.sign(Math.cos(g.a));g.bump=t;g.recoil=t
   g.impact=1;g.obstacle='quay';g.resetThrottle=!!(k&K.up);g.hits++
   g.spin=0;g.slip=g.cross=0;fire(g,'rope')
  }
 }
 if(g.arrival<0&&g.s>g.checkpoint+85&&g.s<1640&&Math.abs(g.x-c)<10&&t-g.bump>1){
  if((g.s<352||g.s>450)&&!rocks.some(([s])=>Math.abs(s-g.s)<20))g.checkpoint=g.s
 }
 if(g.s>2070&&g.child>=0&&g.mother<0){g.mother=t;g.reunionX=g.x;g.reunionS=g.s;fire(g,'mother')}
 if(g.mother>=0&&t-g.mother>13){g.done=true;fire(g,'end')}
 g.follow=angle(g.follow+angle(g.a-g.follow)*dynamics.follow)
 if(g.n%5===0){
  g.wake.unshift([g.x,g.s,g.a,g.v]);if(g.wake.length>108)g.wake.pop()
 }
}
