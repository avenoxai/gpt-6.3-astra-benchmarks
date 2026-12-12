"""Flight path & lens plot. Film time in seconds, world units in metres."""
from math import *
from mathutils import Vector as V, Euler, Quaternion as Q
from functools import lru_cache
from raven import landmarks
def cl(q):return max(0.,min(1.,q))
def f(t,a,b):return cl((t-a)/(b-a))
def s(t,a,b):
 u=f(t,a,b);return u*u*(3-2*u)
def fade(t,a,b,c,d):return s(t,a,b)*(1.-s(t,c,d))
def mix(x,y,q):return x*(1-q)+y*q
def interp(t,*pts):
 if t<=pts[0][0]:return pts[0][1]
 for (a,x),(b,y) in zip(pts,pts[1:]):
  if t<=b:return mix(x,y,s(t,a,b))
 return pts[-1][1]
def fr(t):return 1+round(t*24)
def tm(k):return (k-1)/24
def clock(t):return t-min(2.7,max(0,t-44.5))
def struggle(t):return -1.33*fade(t,33.62,35.23,35.23,35.53)+.17*fade(t,35.48,35.62,35.62,36.15)+1.75*fade(t,36.85,38.8,38.8,39.19)-.23*fade(t,39.16,39.35,39.35,39.9)
def route(t):
 return V((.45*sin(t*1.28),2.45*(t-30),.24*cos(t*1.74)))
@lru_cache(maxsize=12000)
def fly(t):
 w=clock(t)
 if t<30:
  turn=s(t,10.85,15.45);r=s(t,10,13.5)
  x=(.65*sin(t*1.32)+.175*sin(t*2.51))*(1-r)+3.9*sin(pi*turn)+.72*sin(t*1.14)*turn
  y=-50+5*t if t<10 else 11*(1-exp(-.455*(t-10)))-.59*max(0,t-14.2)**2+.59*max(0,t-19)**2
  z=3.62+(.47*cos(t*1.31)+.15*sin(t*2.62))*(1-r)+4.3*s(t,10,15)-4.2*s(t,15,21)+.31*sin(t*1.53)*turn
  yaw=-.168*cos(t*1.32)*(1-r)-pi*turn+.13*sin(1.14*t)*turn
  roll=.23*sin(t*1.32)*(1-r)+.88*sin(turn*pi)+.25*cos(t*1.14)*turn
  pitch=-.12*sin(1.31*t)*(1-r)+.35*sin(pi*s(t,9.85,15))-.25*sin(pi*s(t,15,21))
  return V((x,y,z)),Euler((pitch,roll,yaw)).to_quaternion()
 if t<50:
  p=route(w); d=struggle(t);hold=s(t,40.2,42.0)
  p.x+=d
  p.z+=.49*abs(d)+.4*s(t,42.,44.48)-.27*fade(t,42.3,43.,43.,44.5)
  p.y-=1.55*max(0,w-41.5)+.55*s(t,42.,44.5)
  p+=V((-.7,3,1.15))*s(t,47.2,50)
  yaw=-.18*cos(w*1.28)*(1-hold)-.35*d+.08*sin(w*5)*fade(w,42,42.7,43.6,44.5)+.32*s(t,47.2,50)
  return p,Euler((.11*cos(w*2)*(1-hold)+.22*s(w,43.55,44.5),.31*d+.15*sin(w*2)*(1-hold)-.55*fade(t,47.3,48.5,48.5,50),yaw)).to_quaternion()
 u=t-50
 return V((.95*sin(u*1.1),u*6,1.3*cos(.94*u)+.36*u)),Euler((.19*cos(.94*u),.32*sin(1.1*u),-.17*cos(1.1*u))).to_quaternion()
@lru_cache(maxsize=3000)
def marks(t):
 p,q=fly(t);return {k:p+q@V(x) for k,x in landmarks(t).items()}
# first frame inclusive, last exclusive
CUTS=[(0,2.75,'I   Undertow'),(2.75,5.75,'II  Port wing'),(5.75,10.75,'III  The ledge'),(10.75,13.5,'IV  No horizon'),(13.5,20,'V   Frustum'),(20,24,'VI  Porcelain'),(24,27.5,'VII  Negative'),(27.5,30,'VIII  Atoms'),(30,33.5,'IX  Skeleton'),(33.5,36.5,'X  The return'),(36.5,40,'XI  Counterpull'),(40,42.5,'XII  Mandible'),(42.5,44.5,'XIII  Tension'),(44.5,47.25,'XIV  Still'),(47.25,50,'XV  Volition'),(50,52.5,'XVI  Orbits'),(52.5,54.75,'XVII  The captive'),(54.75,58.5,'XVIII  Cascade'),(58.5,60,'XIX  To air')]
def camera(t):
 i=next((j for j,(a,b,_) in enumerate(CUTS) if a<=t<b),len(CUTS)-1)
 a,b,n=CUTS[i];u=f(t,a,b);h=s(t,a,b)
 p,q=fly(t);m=marks(t);head=m['head'];target=p;roll=0;stop=3.5;focus=None
 def rel(x,y,z):return p+q@V((x,y,z))
 if i==0:
  loc=p+V((-.28+.69*u,-1.99-.86*h,.17+.57*h));target=p+V((.03,.14,.075+.15*u));lens=34+5*h;roll=.048*cos(2*t)
 elif i==1:
  loc=rel(1.05+.38*h,1.02-.85*u,-.02+.16*u);target=mix(head,p,.09+.37*h);lens=63-17*u;stop=3.1;focus=head
 elif i==2:
  loc=p+V((.46*sin(1.85*t),-3.35+.83*h-2.45*s(t,7.75,9.72),.69*cos(t*1.13)+.62-.59*u));target=p+V((.03,.36,.04-.24*s(t,8,9.8)));roll=-.09*sin(t*1.32);lens=35+3*h-8*s(t,7.9,10.0)
 elif i==3:
  loc=rel(.83+.72*u,.65+.45*h,.06+.27*u);target=mix(head,p,.08+.53*h);lens=67-23*h;stop=4.2;focus=head
 elif i==4:
  # Camera pulls out of the feather plane to expose the cut edges of the entire forest.
  ang=.38+.67*h;dist=3.1+81*(u**1.72)
  loc=p+V((sin(ang)*dist,cos(ang)*dist,(.15+.46*h)*dist))
  target=mix(p,V((0,-28,7)),h);roll=-.125*sin(h*pi);lens=35-7*h;stop=7
 elif i==5:
  loc=p+V((.51*sin(t*2.5),3.06+.74*h,.33+.57*cos(t*1.53)));target=p+V((0,-.62,.1));lens=33;roll=.087*sin(t*2.32);stop=5
 elif i==6:
  loc=p+V((-1.63-.37*h,-1.3+.5*u,.43-.63*h));target=p+V((.1,-.16,0));lens=39;roll=-.13*h
 elif i==7:
  loc=p+V((1.55*(1-h),2.3-.7*h,.5-.28*h));target=p+V((.02,-.05,0));lens=34;roll=.43*sin(pi*u)
 elif i==8:
  loc=rel(.98+.42*h,.72+.96*h,.29+.55*u);target=mix(m['wrist.R'],p,.46+.54*h);lens=49-11*h;focus=mix(m['eye.R'],p,h)
 elif i==9:
  loc=route(t)+V((.81-.75*u,-3.57-.42*h,1.6+.73*h));target=mix(route(t),p,.52);lens=36;roll=.1*struggle(t)
 elif i==10:
  loc=route(t)+V((-1.58+.77*u,3.6+.44*h,.47-.43*u));target=mix(route(t),p,.56);lens=38;roll=-.13*struggle(t)
 elif i==11:
  loc=rel(.52-.16*h,.48-.075*h,.114-.042*h);target=mix(m['eye.R'],m['beak'],.24+.38*h);lens=73-13*h;focus=target;stop=6.3
 elif i==12:
  loc=rel(1.55+.65*u,.8+.51*u,.24-.36*h);target=mix(p,m['beak'],.57);lens=36+4*h;roll=.13*u
 elif i==13:
  ang=1.49-1.12*h;loc=rel((2.4-.3*h)*sin(ang),(2.4-.3*h)*cos(ang),-.05+.67*h);target=mix(p,head,.23)+V((0,0,.108));lens=35.5;stop=5.6
 elif i==14:
  loc=p+V((.8*cos(2*u),2.66+.5*h,-.37+.75*u));target=p+V((0,.05,.05));lens=40;roll=-.215*sin(pi*u)
 elif i==15:
  loc=p+V((1.2+9*h,-2.74-24*u*u,.79+13*u*u));target=p+V((0,2*h,1.7*h));lens=41-12*h;stop=6.3
 elif i==16:
  c=V((.62,24,.87))
  loc=c+V((-1.67+2.37*h,-4.55+.98*h,1.02-.74*h));target=c+V((-.46+.42*h,0,.11+.39*s(t,54,54.75)))
  lens=39+5*h;stop=1.05
 elif i==17:
  ang=-.29+1.12*h;d=9+57*(u**.8)
  loc=p+V((sin(ang)*d,-cos(ang)*d,3+18*h));target=p+V((0,-3.92-8*h,0));lens=33-6*h;roll=.104*sin(pi*h);stop=5.6
 else:
  loc=p+V((-.23+.32*u,-3.28-.35*u,.37+.05*u));target=p+V((0,.48,.443));lens=32;stop=3.7
 rot=(target-loc).to_track_quat('-Z','Y')@Q((0,0,1),roll)
 # The eye lies off the optical axis. Project its actual distance onto the camera normal.
 if i in (8,11):
  axis=rot@V((0,0,-1))
  depth=lambda label:(m[label]-loc).dot(axis)
  if i==8:
   # The joint and the nearer iris stay readable as the rig unfolds.
   value=mix(depth('eye.R')-.001,depth('shoulder.R'),.17*s(t,30.44,32.3))
   return i,loc,rot,lens,value,4.4+1.24*s(t,30.4,31.8)
  # Resolve the iris first. A small pull follows the thread into the mandibles.
  hold=s(t,41.46,41.97)
  value=mix(depth('eye.R')-.0014,depth('beak'),.30*hold)
  return i,loc,rot,lens,value,6.3+5.5*s(t,40.44,41.9)
 # On the two forest portraits the focal plane passes through the near iris.
 if i in (1,3):
  dist=(m['eye.R']-loc).dot(rot@V((0,0,-1)))-.002
  return i,loc,rot,lens,dist,stop
 return i,loc,rot,lens,((focus if focus is not None else target)-loc).length,stop
