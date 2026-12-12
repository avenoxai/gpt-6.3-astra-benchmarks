// Metres, radians. Front axle origin, travel along local -Z, rear axle steering.
export const dt=1/120, base=1.53, deck=1.91, goal={x:2.8,z:-12}, thick=.045, gap=.136
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=x=>x*x*(3-2*x)
export function ramp(a,b,x){return ease(clamp((x-a)/(b-a),0,1))}
const {sin,cos,abs,tan,atan,hypot}=Math
export function world(p,x,z){
 return {x:p.x+x*cos(p.a)+z*sin(p.a),z:p.z+z*cos(p.a)-x*sin(p.a)}
}
export function local(p,q) {
 let x=q.x-p.x,z=q.z-p.z
 return {x:x*cos(p.a)-z*sin(p.a),z:z*cos(p.a)+x*sin(p.a)}
}
export const racks=[], guards=[], obstacles=[]
const box=(p,x,z,w,d,lo,hi)=>({...world(p,x,z),a:p.a,w:w/2,d:d/2,lo,hi})
function rack(x,z,n,a=0,slot=-1){
 const r={x,z,a,n,slot}; racks.push(r)
 for(let j=0;j<=n;j++){
  const xx=(j-n/2)*2.94
  obstacles.push(box(r,xx,0,.108,1.22,0,8.1))
  if(j===0||j===n)for(let side of [-1,1]) {
   const g=box(r,xx,side*.59,.25,.26,0,.48);guards.push(g);obstacles.push(g)
  }
  if(j===n)break
  const c=xx+1.47
  if(j!==slot) obstacles.push(box(r,c,0,2.82,1.26,0,8))
  else {
   obstacles.push(box(r,c,0,2.82,1.22,0,deck),box(r,c,0,2.82,1.22,deck*2-.135,8),box(r,c,-.69,2.82,.06,deck,deck*2))
  }
 }
}
rack(2.8,-12,11,0,5)
rack(2.8,-13.42,11,Math.PI)
for(let x of [-16.6,-15.2,-10.1,-8.7,-3.5,6.05,7.47,12.65,14.07,19.2]){
 rack(x,x===-3.5?-.25:1, x===-3.5?4:5,x<0?Math.PI/2:-Math.PI/2)
}
rack(-4.8,.35,5,Math.PI/2)
rack(-11.7,14,3,Math.PI/2)
rack(12.2,14.8,3,-Math.PI/2)
rack(-9,-20,5,Math.PI/2)
rack(1,-20,5,Math.PI/2)
rack(10,-20,5,Math.PI/2)
export const extras=[[-5,10.1],[-6.45,10.15],[-5.15,11.62],[-6.5,11.68],[4.65,10.1],[3.28,10.1],[4.6,11.53],[1.85,6.4],[1.87,4.93],[3.24,6.4],[3.24,4.93],[-1.9,-4.6],[-1.87,-3.18],[8.1,16.7],[-8.2,15]]
for(let [x,z] of extras)obstacles.push(box({x,z,a:0},0,0,1.26,1.22,0,1.72))
export const pillars=[]
for(let x of [-17,-6.9,9.5,17.5]) for(let z of [-10.5,9.1,19]){
 pillars.push({x,z}); obstacles.push(box({x,z,a:0},0,0,.62,.62,0,11))
}
function hit(l,r) {
 if(l.hi<=r.lo+.00001||r.hi<=l.lo+.00001||abs(l.x-r.x)>3.8||abs(l.z-r.z)>3.8)return false
 const c=abs(cos(l.a-r.a)),s=abs(sin(l.a-r.a)),p=local(l,r),q=local(r,l)
 return abs(p.x)<l.w+r.w*c+r.d*s&&abs(p.z)<l.d+r.w*s+r.d*c&&abs(q.x)<r.w+l.w*c+l.d*s&&abs(q.z)<r.d+l.w*s+l.d*c
}
export function fresh(film=false) {
 return {x:film?-.16:0,z:16.75,a:film?-.106264:0,h:.056,t:0,v:film?1.09:0,steer:0,dist:0,hyd:0,tiltSpeed:0,
 load:{x:0,z:11.60,a:0,y:0,t:0},held:null,won:false,time:0,impact:0,contacts:[],blocked:'',err:0}
}
export function fork(s,x,z,h=0){
 const y=s.h+h-.25
 return {...world(s,x,-.45+y*sin(s.t)+z*cos(s.t)),y:.25+y*cos(s.t)-z*sin(s.t)}
}
function carrying(s){
 const {x,z,a}=s.held
 return {...fork(s,x,z,thick-gap),a:s.a+a,t:s.t}
}
export function alignment(s){
 const near=local(s,s.load),p=fork(s,0,-.84,thick-gap)
 return s.held?{x:s.load.x-goal.x,z:s.load.z-goal.z,a:s.load.a,h:s.load.y-deck}
 :{x:near.x,z:-near.z-1.29,a:s.load.a-s.a,h:p.y-s.load.y}
}
export function inside(s){
 let a=alignment(s)
 return Math.abs(a.a)<.069&&Math.abs(a.x)<.106&&a.z<.165&&a.z>-.081
}
function move(s,ds,steer,dh,da) {
 const q={...s},angle=ds*tan(steer)/base
 q.a+=angle;q.x-=ds*sin(s.a+angle/2);q.z-=ds*cos(s.a+angle/2)
 q.h=clamp(s.h+dh,.026,2.62);q.t=clamp(s.t+da,-.072,.116)
 const root=fork(q,0,-.17),tip=fork(q,0,-1.32)
 if(Math.min(root.y,tip.y)<.005)return 'Çatal zeminde'
 const arms=[-.303,.303].map(x=>({...fork(q,x,-.745),a:q.a,w:.055,d:.575,lo:Math.min(root.y,tip.y),hi:Math.max(root.y,tip.y)+thick}))
 const body=[box(q,0,.83,1.29,2.44,0,2.27),box(q,0,-.412,1.12,.204,.14,Math.max(2.43,q.h+1.1)),
 box(q,0,local(q,root).z+.06,1.19,.12,root.y,root.y+1.02)]
 let event
 if(!s.held){
  const l=s.load,y=l.y
  const deckBox=box(l,0,0,1.22,1.20,y+gap,y+1.60)
  if(body.some(b=>hit(b,deckBox)||hit(b,box(l,0,0,1.22,1.20,y,y+gap))))return 'Palet dayandı'
  for(let x of [-.548,0,.548])if(arms.some(b=>hit(b,box(l,x,0,.122,1.2,y,y+gap))))return 'Girişleri hizala'
  if(arms.some(b=>hit(b,box(l,0,0,1.22,1.2,y,y+.023))))return 'Çatalı biraz kaldır'
  if(arms.some(b=>hit(b,deckBox))){
   if(!inside(q)||dh<=0||abs(q.t)>.0005||s.h+thick>y+gap+.0001)return 'Çatalı hizala'
   const rel=local(q,l)
   q.held={x:rel.x,z:rel.z+.45,a:l.a-q.a}
   event='pickup'
  }
 }
 if(q.held){
  q.load=carrying(q)
  const l=q.load
  const onRack=abs(l.x-goal.x)<.745&&abs(l.z-goal.z)<.25&&abs(Math.sin(l.a))<.20
  const support=onRack?deck:0
  if(l.y-.60*abs(sin(l.t))<=support+.00001){
   if(abs(q.t)>.0005 || (onRack&&abs(l.z-goal.z)>.136))return 'Yükü düzle ve ortala'
   if(dh<0){
    q.held=null;l.y=support;l.t=0;event=onRack?'shelf':'floor'
   }
  }
  const cargo=box(l,0,.77*sin(l.t),1.22,1.20+1.54*abs(sin(l.t)),l.y-.60*abs(sin(l.t)),l.y+1.60+.6*abs(sin(l.t)))
  body.push(cargo)
 }
 for(const b of body.concat(arms)){
  if(abs(b.x)>20||b.z>21.5||b.z< -24)return 'Saha sınırı'
  for(const o of obstacles)if(hit(b,o))return 'Engel'
 }
 q.dist+=ds
 if(event)q.contacts.push([s.time,event,q.load.x,q.load.y,q.load.z])
 if(!q.won&&!q.held&&q.load.y===deck&&hypot(q.load.x-goal.x,q.load.z-goal.z)<=.115&&abs(sin(q.load.a))<.078&&hypot(tip.x-q.load.x,tip.z-q.load.z)>1.0){
   q.won=true;q.err=hypot(q.load.x-goal.x,q.load.z-goal.z)
 }
 Object.assign(s,q)
 return ''
}
const chase=(x,y,r)=>x+clamp(y-x,-r,r)
export function step(s,u) {
 const h=s.h,t=s.t
 let v=u.v,steer=u.steer,lift=u.lift,tilt=u.tilt
 if(u.manual){
  const max=(s.h>1?1.23:s.held?2.45:3.25)*(u.creep?.21:1)
  v=chase(s.v,u.brake?0:u.drive*max,dt*(u.brake?5.6:u.drive*s.v<0?3.6:u.drive===0?2.3:1.56))
  steer=chase(s.steer,u.turn*(u.creep?.52:.94),dt*(u.turn?2.3:3.2))
  lift=chase(s.hyd,u.lift*(u.creep?.095:.52),dt*2.2)
  tilt=u.level?clamp(-s.t/dt,-.113,.113):u.tilt*.101
 }
 s.steer=u.manual?steer:chase(s.steer,steer,dt*2.7);s.blocked=''
 if(lift||tilt)s.blocked=move(s,0,0,lift*dt,tilt*dt)
 if(v){
   const reason=move(s,v*dt,steer,0,0)
   if(reason){s.blocked=reason;s.impact=Math.max(s.impact,abs(v));v=0}
 }
 s.v=v;s.hyd=(s.h-h)/dt;s.tiltSpeed=(s.t-t)/dt;s.time+=dt;s.impact*=.955
 return s
}
// A speed profile and inverse steering for the replay driver. Only inputs reach step().
function run(t,dur,acc,dec) {
 let w=dur-(acc+dec)*.5
 return t<0?0:t>dur?1:t<acc?t*t/(2*acc*w):t>dur-dec?1-(dur-t)**2/(2*dec*w):(t-acc*.5)/w
}
function path(t) {
 let z=16.75
 if(t<=3.1)z-=1.09*t-.065*t*t
 else if(t<6.4){
   let k=(t-3.1)/3.3
   z=13.99565+(12.89-13.99565)*ease(k)- .687*3.3*k*(1-k)**2
 }else z=12.89-21.31*run(t-9,15.25,2.05,2.25)-2.29*run(t-28.4,4.05,.85,1.17)+3.05*run(t-34.6,4.98,1.3,1.4)
 const x=-.16*Math.max((z-13.75)/3,0)**2-1.61*ramp(12.68,5.18,z)+4.41*ramp(5.18,-5.37,z)
 const h=.056+.356*ramp(6.58,8.76,t)+1.688*ramp(24.25,28.24,t)-.144*ramp(32.52,34.39,t)-1.02*ramp(37.88,40.48,t)
 const tilt=.043*(ramp(8.16,9.65,t)-ramp(22.15,24.08,t))
 return {x,z,h,tilt}
}
export function driver(i){
 let t=i*dt,p=path(t),q=path(t+dt),r=path(t+dt*2)
 let dx=q.x-p.x,dz=q.z-p.z,d=hypot(dx,dz)*(t>=34.58?-1:1)
 let a0=abs(dz)>1e-11?atan(dx/dz):0,a1=abs(r.z-q.z)>1e-11?atan((r.x-q.x)/(r.z-q.z)):0
 let steer=d?atan(base*(a1-a0)/d):0
 return {v:d/dt,steer,lift:(q.h-p.h)/dt,tilt:(q.tilt-p.tilt)/dt}
}
export function replay(n=4800){
 let s=fresh(true),arr=[]
 for(let i=0;i<n;i++){
  if(!(i%2))arr.push({...s,contacts:s.contacts.slice()})
  step(s,driver(i))
  if(s.blocked)throw Error('Blocked at '+s.time+' '+s.blocked+' '+JSON.stringify(s))
 }
 return arr
}
