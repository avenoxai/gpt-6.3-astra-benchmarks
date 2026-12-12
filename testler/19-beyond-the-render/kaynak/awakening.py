"""A second, slower train of waves left by the first door. Real dust, curves and light."""
from stage import *
from weather import dust
from murmuration import CENTER
def build():
 rng=random.Random(757547);g=rng.uniform
 sun=matte('Flax • sunlit',(1,.475,.085),6.9,.54,.24)
 flame=matte('Flax • citron',(1,.805,.405),4.5,.54,.24)
 amber=matte('Flax • ember',(1,.224,.035),3.5,.54,.24)
 polar=matte('Flax • prism',(.159,.642,.91),2.49,.65,.20)
 def propagate(o,band,sc=1):
  o.location=CENTER
  for k in [1311,1315,1321,1328,1342,1358,1371,1382,1396,1404,1408]:
   t=tm(k);age=t-54
   r=sc*age*(4.53+1.52*s(t,55.,58.)+.36*sin(.81*age+band*.36))
   key(o,'scale',k,(r,r,r))
   key(o,'rotation_euler',k,(.178+.085*cos(age*.67),-.131+.081*sin(age+band*.33),(.36+band*.023)*age))
  hide_outside(o,54.75,58.5)
 def ring(theta,band,u,w=.0,z=.0):
  phi=theta
  r=.56+.074*band+.030*sin(theta*4+band*.88)+.032*cos(theta*3-.8*band)+.022*sin(theta*9+.53*band)+.036*sin(theta*2+.96*band+u*6.283)+w
  h=.067*sin(3*theta+band*.39)+.042*sin(5*theta-.4*band)+.017*cos(12*theta+.98*band)+.046*sin(theta*2+.96*band+u*tau)+z
  return V((r*cos(phi),r*sin(phi),h))
 for band in range(6):
  seeds=[];filaments=[]
  for l in range(12):
   angle=g(0,tau);sweep=g(.18,1.24);v=g(0,1);dz=g(-.007,.007);dw=g(-.007,.007)
   filaments.append([ring(angle+sweep*i/64,band,v+i*.0035,dw,dz) for i in range(65)])
   for j in range(550):
    u=rng.betavariate(2.,2.);p=angle+sweep*u
    spread=.005+.012*(.5+.5*sin(7*p))**2+.043*rng.random()**8
    q=ring(p,band,v+u*.224,rng.gauss(dw,spread),rng.gauss(dz,spread))
    seeds.append((q,.00034+.00139*rng.random()**5))
  o=dust('Reverberation %02d'%band,seeds,[amber,flame,sun,amber,sun,flame][band])
  propagate(o,band)
  o=lines('Capillary wave • %d'%band,filaments,.00033 if band%2 else .00052,[amber,sun,sun,flame,amber,sun][band],res=1)
  for j,sp in enumerate(o.data.splines):
   for i,p in enumerate(sp.points):p.radius=(.35+.65*sin(j)**2)*sin(pi*i/64)**.69
  propagate(o,band)
 for band in range(3):
  seeds=[]
  for j in range(4500):
   a=g(0,tau);u=rng.random();r=.09+1.024*u
   q=V((r*cos(a),r*sin(a),rng.gauss(.04*sin(2*a+band),.104*u)+sin(7*a+r*29)*.042))
   seeds.append((q,.00033+(.001 if band==2 else .00145)*rng.random()**4))
  o=dust('Wind on water • %02d'%band,seeds,[sun,polar,amber][band]);propagate(o,band,1.18-band*.13)
 # Fine spiral breakers fly out of the surface and curl back on themselves.
 for j in range(7):
  a=tau*j/7;start=g(.05,.18);phase=g(0,tau);strands=[]
  for h in range(4):
   arm=[]
   for i in range(150):
    u=i/149;t=a-1.64*u+.09*sin(9*u+phase)+h*.005;v=start+u*(.81-start)
    q=V((v*cos(t),v*sin(t),.113*sin(5*u+a*2+.098*h)*u+.045*sin(16*u+phase)*u))
    arm.append(q)
   strands.append(arm)
  o=lines('Tidal curl • %02d'%j,strands,.00035 if j%3 else .0007,[amber,flame,sun][j%3],res=0)
  for h,sp in enumerate(o.data.splines):
   for i,p in enumerate(sp.points):p.radius=sin(pi*i/149)**.82*(1 if h==0 else .369)
  propagate(o,2,1.0)
 coremats=[]
 for mat in [sun,amber,flame]:
  m=mat.copy()
  m.name='Core • '+mat.name
  v=m.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength']
  val=v.default_value
  for k,factor in [(1330,1),(1355,.81),(1404,.75)]:key(v,'default_value',k,val*factor)
  coremats.append(m)
 # Embers spiral out of the axial void and follow the seven breakers.
 for h in range(3):
  seeds=[]
  for j in range(8900):
   u=rng.random()**1.4;a=tau*rng.randrange(7)/7-1.64*u+rng.gauss(0,.071)+.09*sin(9*u+h*.92)
   r=(.06+.64*u)+rng.gauss(.0,.043)
   z=(.058+.06*h)*sin(5*u+a*2+.89*h)*u+rng.gauss(0,.028)
   seeds.append((V((r*cos(a),r*sin(a),z)),.00015+.00156*rng.random()**4))
  o=dust('Seven winds • '+str(h),seeds,coremats[h]);propagate(o,2,.96-h*.02)
 # The bird's independent trail survives after the original control spline recoils.
 path=[marks(54.+i*4.6/219.)['beak'] for i in range(220)]
 for h in range(3):
  pts=[]
  for j,p in enumerate(path):
   a=j/219;delta=V((.52*sin(a*7.8+h*.37),0,.64*cos(a*6.4+h*.37)))
   pts.append(p+delta*(.18+.43*sin(pi*a)**2))
  o=lines('Loose strand • '+str(h),[pts],.014 if not h else .0053,flame if h==0 else sun,res=1)
  for j,p in enumerate(o.data.splines[0].points):p.radius=.1+.9*sin(pi*j/229)**.57
  for k in range(1311,1408,4):
   age=tm(k)-54
   key(o.data,'bevel_factor_end',k,cl((age-.055)/4.6));key(o.data,'bevel_factor_start',k,cl((age-2.65)/4.6))
  hide_outside(o,54.75,58.5)
 # Warm edge on the main actor as the camera pulls away.
 rim=light('Glory • warm return','AREA',(.21,1.13,.52),(0,0,0),(1,.513,.086),0,.59,b.data.objects['RV.Corvus'])
 for k,e in [(1314,0),(1315,49),(1360,112),(1404,83),(1405,0)]:key(rim.data,'energy',k,e)
