"""The first captive and the physical cause of the expanding front."""
from stage import *
from tether import animate_line,diamond
from weather import dust
H=V((.62,24,.87))
R=1.22
def latch(t):
 return H+V((-1.206,-.085,-.184))+V((-.35,.04,-.22))*s(t,54.,54.28)
def build(gold):
 import fauna
 from murmuration import wake
 silver=matte('Chrysalis | moon glass',(.32,.67,.77),.408,.71,.22)
 chalk=matte('Chrysalis | runes',(.76,.95,1),1.3,.69,.23)
 core=matte('First key | sun',(1,.67,.15),5.9,.78,.1)
 petals=[]
 for j in range(6):
  theta=pi+.151+j*pi/3
  p=V((R*cos(theta),0,R*sin(theta)))
  hinged=obj('Petal hinge %d'%j)
  axis=V((-sin(theta),0,cos(theta)))
  radial=p.normalized()
  mid=H+p;paths=[];high=[]
  for l in [-1,1]:
   high.append([axis*(R*sin(v*.49))+radial*(R*(cos(v*.49)-1))+V((0,.023*l,0)) for v in [m/20 for m in range(-20,21)]])
   for f in (0.,.105,.191):
    paths.append([axis*(R*l*sin(.51)*(1-u)**.87)+radial*R*(cos(.51*(1-u))*cos(u*pi/2)-1)+V((0,R*(.99-f)*sin(u*pi/2),0)) for u in [i/38 for i in range(39)]])
  for k in range(-15,16):
   a=k*.032
   v=axis*R*sin(a)+radial*R*(cos(a)-1)
   paths.append([v,v+radial*(.061 if k%5==0 else .024)])
  for q in [0,.52,.81]:
   paths.append([radial*(.025*cos(tau*h/22)-.021)+axis*(.025*sin(tau*h/22))+V((0,q*.075,0)) for h in range(23)])
  a=lines('Rib %02d'%j,paths,.0051,silver,hinged);c=lines('Bezel %02d'%j,high,.011,chalk,hinged,res=2)
  t0=54+.034*min(j,6-j);hinged.rotation_mode='QUATERNION'
  for t in (50,t0-.12,t0,t0+.18,t0+.47,t0+.94,t0+1.5,t0+2.15):
   q=s(t,t0,t0+.85)
   key(hinged,'location',fr(t),mid+radial*(1.81*q+.9*s(t,t0+.42,t0+1.86))+V((0,.72*q,0)))
   key(hinged,'rotation_quaternion',fr(t),Q(axis,1.45*q))
   key(hinged,'scale',fr(t),(max(.001,1-s(t,t0+.86,t0+2.08)),)*3)
  for o in [a,c]:hide_outside(o,50,t0+2.0)
 # Gold touches the lock on a downbeat. The same point seeds the outward wave.
 keyhole=diamond('The lock',core,.069);keyhole.rotation_euler.y=pi/4
 for k in range(fr(53),fr(54.76)):key(keyhole,'location',k,latch(tm(k)))
 hide_outside(keyhole,50,54.75)
 def catch(t):
  pos=wake(t)[2];v=latch(t)
  amount=s(t,53.25,54)
  return [pos.lerp(v,u*amount)+V((0,-.27*sin(pi*u),.18*sin(pi*u)))*amount for u in [j/18 for j in range(19)]]
 line=animate_line('The touch',catch,53.25,54.72,.012,gold,1)
 for t,x in [(53.25,.0001),(53.89,.012),(54.12,.016),(54.72,.0001)]:key(line.data,'bevel_depth',fr(t),x)
 for sign in (-1,1):
  pts=[H+V((R*cos(pi+.151+sign*pi*j/80),-.02,R*sin(pi+.151+sign*pi*j/80))) for j in range(81)]
  o=lines('Arc flash',[pts],.024,gold)
  for t,l in [(53.93,0),(54.17,1)]:key(o.data,'bevel_factor_end',fr(t),l)
  for t,l in [(54.04,0),(54.31,1)]:key(o.data,'bevel_factor_start',fr(t),l)
  hide_outside(o,53.93,54.34)
 # Forward tilt exposes the eye-spots to the lens. At the last cut the same moth is pacing Corvus.
 m=inst_moth= obj('First out • Actias')
 m.instance_type='COLLECTION';m.instance_collection=fauna.make('silkmoth',.45)
 for k in range(1201,1442):
  t=tm(k);u=t-54
  a=s(t,54,54.72);speed=s(t,54.1,55.16)
  v=H+V((.068*sin(t*7),-.18+.08*cos(t*4),.074*cos(t*5)))
  v+=V((-.36*a,-.47*a,.77*a))+V((-.64*speed,max(0,u)*6.4*speed,.64*speed))
  tilt=1.29-.85*speed;sz=1.19
  if t>=57.72:
   target=fly(t)[0]+V((1.04+.18*cos(t*3),.88+.29*sin(t*3),.39+.24*cos(t*4)))
   v=v.lerp(target,s(t,57.72,58.5));tilt=mix(tilt,.74,s(t,57.72,58.5));sz=mix(sz,.77,s(t,57.72,58.5))
  key(m,'location',k,v);key(m,'rotation_euler',k,(tilt,.14*sin(5*t),.21*sin(3*t)));key(m,'scale',k,(sz,)*3)
 r=random.Random(131)
 o=dust('Opening dust',[(V((r.gauss(0,1.2),r.gauss(0,.37),r.gauss(0,1.1))),r.uniform(.0012,.009)) for j in range(410)],core)
 o.location=latch(54)
 for t,q in [(53.94,.001),(54.10,.27),(54.71,1.41),(55.5,8)]:key(o,'scale',fr(t),(q,)*3)
 hide_outside(o,53.94,55.2)
 light1=light('Hatch | caustic','POINT',latch(54),(0,0,0),(1,.53,.15),0,.23)
 for t,q in [(53.41,0),(54,34),(54.14,120),(54.6,3),(55.1,0)]:key(light1.data,'energy',fr(t),q)
