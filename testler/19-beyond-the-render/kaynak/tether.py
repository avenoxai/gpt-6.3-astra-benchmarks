"""A golden control lattice coupled to the animated skeleton. All channels bake to Blender."""
from stage import *
from weather import dust,stars
def animate_line(name,fn,a,z,rad,mat,step=2,taper=False):
 ks=list(range(fr(a),fr(z)+1,step))
 if ks[-1]!=fr(z):ks.append(fr(z))
 pts=list(fn(a));o=lines(name,[pts],rad,mat,res=2);sp=o.data.splines[0]
 if taper:
  for j,p in enumerate(sp.points):p.radius=.05+.95*(1-j/(len(pts)-1))**.6
 for k in ks:
  path=fn(tm(k))
  for p,v in zip(sp.points,path):
   p.co=(*v,1);p.keyframe_insert('co',frame=k)
 hide_outside(o,a,z)
 return o
def diamond(name,mat,r):
 v=[(r,0,0),(0,r,0),(-r,0,0),(0,-r,0),(0,0,r*1.35),(0,0,-r*1.35)]
 return mesh(name,v,[(i,(i+1)%4,4) for i in range(4)]+[((i+1)%4,i,5) for i in range(4)],mat)
def trail(t,seconds=1.55):
 # Free end streams back; the near end follows the true position of the bill.
 xs=[];start=marks(t)['beak'];ring=s(t,47.25,48.55)
 for j in range(51):
  h=j/50
  pp=marks(max(44.5,t-h*seconds))['beak']
  a=pp+V((.17*sin(8*h-t*4)*h,.17*sin(h*8)*h,.16*sin(h*12-t*3)*h))
  b=start+V((-h*1.04+.23*h*sin(h*8),-.83*h,.43*h+.165*sin(h*6.2)*h))
  xs.append(mix(b,a,ring))
 return xs
def chain(bone,t):
 side,k=bone
 tag=['shoulder','elbow','wrist','knuckle','tip'][k]+'.'+side
 return marks(t)[tag]+fly(t)[1]@V((0,.022,.073 if k==0 else .047))
def control(gold,hot,shell):
 # A raised, joint-by-joint model of the flight skeleton. From the underside,
 # small catenaries between control points make it read as a physical mechanism.
 for side in ('R','L'):
  for j in range(5):
   start=30.03+.115*j+(.37 if side=='L' else 0)
   node=diamond('Pivot • '+side+str(j),hot,.0125 if j!=4 else .008)
   band=lines('Ball joint',[circle((0,0,0),.023,24,'XY'),circle((0,0,0),.023,24,'XZ')],.00115,gold,closed=True)
   band.parent=node
   hide_outside(node,start,44.54);hide_outside(band,start,44.54)
   for k in range(fr(start),fr(44.55)+1):
    t=tm(k);key(node,'location',k,chain((side,j),t))
    if k%3==0:key(node,'rotation_euler',k,(.6*t,.8*t,.25*t))
   for t,a in [(start,.003),(start+.2,1.3),(start+.31,1),(44.45,1),(44.54,.006)]:key(node,'scale',fr(t),(a,)*3)
   if j==4:continue
   # open octahedral control, with wire ribs and a long tapered point
   pts=[V((.012*cos(a*pi/2),.29,.012*sin(a*pi/2))) for a in range(4)]
   paths=[[V((0,0,0)),p,V((0,1,0))] for p in pts]+[pts+[pts[0]]]
   rib=lines('Controller • '+side+str(j),paths,.00114,gold)
   rib.rotation_mode='QUATERNION';previous=None
   for k in range(fr(start),fr(44.55)+1):
    t=tm(k);p=chain((side,j),t);q=chain((side,j+1),t)
    key(rib,'location',k,p)
    quat=(q-p).to_track_quat('Y','Z')
    if previous is not None:quat.make_compatible(previous)
    previous=quat
    key(rib,'rotation_quaternion',k,quat);l=s(t,start,start+.21)*(1-s(t,44.43,44.55))
    key(rib,'scale',k,(l,(q-p).length*l,l))
   hide_outside(rib,start,44.55)
  def strings(t):
   p=chain((side,2),t);end=route(t)+V((.8 if side=='R' else -.8,.16,1.12))
   d=abs(struggle(t));return [p.lerp(end,h)+V((0,.08*sin(pi*h),-.16*sin(pi*h)/(1+4*d))) for h in [j/12 for j in range(13)]]
  bolt=diamond('Anchor • '+side,hot,.026)
  for k in range(fr(32.4),fr(40)):
   t=tm(k);key(bolt,'location',k,strings(t)[-1])
   amp=(1+.44*abs(struggle(t)))*fade(t,32.4,33,39.46,39.97);key(bolt,'scale',k,(amp,)*3)
  hide_outside(bolt,32.4,39.97)
  o=animate_line('Suspensor • '+side,strings,32.4,39.97,.00165,shell)
  for t,r in [(32.4,.00001),(33.3,.00165),(38.8,.0028),(39.97,.00001)]:key(o.data,'bevel_depth',fr(t),r)
def thread(gold,hot,shell):
 # Curved path and keyframe markers are physically fixed in the void as the subject moves.
 pts=[route(27+j*.026)+V((0,0,-.225)) for j in range(540)]
 rail=lines('F-Curve | commanded path',[pts],.0049,gold,res=2)
 hide_outside(rail,30.65,41.2)
 for t,x in [(30.65,.0001),(31.77,.0049),(39.7,.0049),(41.2,.00001)]:key(rail.data,'bevel_depth',fr(t),x)
 for i in range(20):
  t0=29+i*.636;p=route(t0)+V((0,0,-.225));o=diamond('Key %02d'%i,hot,.037);o.location=p;hide_outside(o,31,40)
  tan=(route(t0+.01)-route(t0-.01)).normalized()*.27
  l=lines('Handle',[[p-tan,p+tan],circle(p,.067,32)],.0015,shell)
  hide_outside(l,31,40)
  for t,r in [(31,.01),(31.9,1),(39.55,1),(40,.01)]:
   key(o,'scale',fr(t),(r,)*3);key(l.data,'bevel_depth',fr(t),.0015*r)
 def tether(t):
  anchor=route(t)+V((0,0,-.225));neck=marks(t)['head']+V((0,-.10,.085))
  tension=abs(struggle(t))
  return [neck.lerp(anchor,h)+V((0,.21*sin(pi*h)/(1+tension*5),-.03*sin(h*9))) for h in [j/19 for j in range(20)]]
 o=animate_line('Return spring',tether,31.5,40,.0039,hot,1)
 for t,x in [(31.5,0),(32.3,.0039),(39.38,.0039),(40,0)]:key(o.data,'bevel_depth',fr(t),x)
 # The f-curve rises into the open bill. Transverse to the camera, legible even at macro distance.
 def mouth(t,side):
  p=marks(t)['beak'].copy();factor=s(t,40,41.93)
  p+=V((0,.082,-.16))*(1-factor)
  k=s(t,42,44.5)
  end=V((-.94 if side==-1 else .89,29.8,.92 if side==-1 else -.76))
  rest=p+V((side*.27,.055*side,-.62*side))
  end=mix(rest,end,s(t,42.07,42.65))
  return [p.lerp(end,h)+V((.024*sin(6*h)*side,.081*sin(pi*h*2)*side,.032*sin(8*h)*side))*(1-k)+V((.011*sin(28*h+47*t)*sin(h*pi)*k,0,0)) for h in [j/24 for j in range(25)]]
 for side in [-1,1]:
  o=animate_line('Fate • held end',lambda t:mouth(t,side),39.65,44.5,.0027,gold,1)
  for t,x in [(39.65,.0001),(40.27,.0026),(42.5,.0031),(44.46,.0021)]:key(o.data,'bevel_depth',fr(t),x)
  marker=diamond('Tension key',hot,.019)
  for k in range(fr(40),fr(44.5)+1):key(marker,'location',k,mouth(tm(k),side)[10])
  hide_outside(marker,40,44.5)
  end=diamond('Broken tangent',hot,.034)
  for k in range(fr(40),fr(44.5)+1):key(end,'location',k,mouth(tm(k),side)[-1])
  hide_outside(end,40,44.5)
 # Broken thread, continuous with the flight in reel 4.
 tail=animate_line('Loose end',lambda t:trail(min(t,tm(1200))),44.5,50,.0033,gold,1,True)
 return tail
def paused_rain():
 r=random.Random(550);g=r.uniform;seeds=[]
 # Iridescent silver specks hang in a broad, soft helix around the performance volume.
 for j in range(24500):
  y=g(-7,50);a=g(0,tau)+y*.53;rr=g(1.45,18)
  if j%3: a=y*.43+r.gauss(0,.22)+pi*(j%2);rr=g(3,10)
  seeds.append(((rr*cos(a),y,rr*sin(a)),g(.001,.0097)*(1 if j%12 else 1.85)))
 specks=dust('Frozen air | spectral drift',seeds,matte('Distant periwinkle',(.38,.65,.88),1.9))
 for t,z in [(30,4),(44.5,0),(47.2,0),(50,-3)]:key(specks,'location',fr(t),(0,0,z))
 shine=specks.data.materials[0].node_tree.nodes.get('Principled BSDF').inputs['Emission Strength']
 for t,a in [(30,1.35),(42,1.18),(44.5,.48),(47.25,.48),(49.64,1.4)]:key(shine,'default_value',fr(t),a)
 mat=matte('Mercury • spheres',(.48,.61,.78),.042,.85,.085)
 proto=ball('Drop 0',(0,0,0),(.009,.009,.012),mat,n=12,k=7)
 for j in range(730):
  p=V((g(-3.8,3.8),g(27.4,33.4),g(-3.2,4.7)))
  if (p-fly(44.5)[0]).length<.92:continue
  o=obj('Suspension',proto.data);o.scale=(g(.36,1.24),)*3
  for t,d in [(39,11),(44.45,.046),(44.5,0),(47.24,0),(47.28,-.048),(50,-7)]:
   key(o,'location',fr(t),p+V((-.07*d,0,d)))
  hide_outside(o,39,50)
 for i,v in enumerate([(.29,.16,.41),(-.32,.58,.06),(.48,.23,-.26),(.37,.46,.27),(-.47,.27,.39),(.27,.09,-.28)]):
  o=obj('Witness droplet',proto.data);o.scale=(1.32+.25*(i%3),)*3
  for t,d in [(41,6),(44.45,.06),(44.5,0),(47.24,0),(47.29,-.07),(49,-5)]:
   key(o,'location',fr(t),marks(44.5)['beak']+V(v)+V((.11*d,0,d)))
  hide_outside(o,41,49)
 b.data.objects.remove(proto,do_unlink=True)
def flash(gold,hot):
 r=random.Random(112);p=marks(44.5)['beak']
 for j in range(4):
  seed=[]
  for i in range(225):
   v=V((r.gauss(.0,1.25),r.gauss(.0,.94),r.gauss(.0,1.3))).normalized()*r.uniform(.06,.91)
   if i%3:v.y*=.63
   seed.append((v,r.uniform(.00045,.004)))
  o=dust('Severance microshards',seed,hot if j==0 else gold);o.location=p
  for t,a in [(44.46,.00001),(44.54,.28+j*.076),(44.62,.35+.11*j),(47.22,.35+.11*j),(47.83,3.1+j*.8),(49,17)]:
   key(o,'scale',fr(t),(a,)*3)
  o.shape_key_add(name='Ignition',from_mix=False)
  end=o.shape_key_add(name='Burnout',from_mix=False)
  for i,(v,rad) in enumerate(seed):
   for l in range(6):end.data[6*i+l].co=v
  key(end,'value',fr(47.88+j*.075),0.)
  key(end,'value',fr(48.46),1.)
  hide_outside(o,44.45,48.52)
def build(root,draft=False):
 stars((0,16,0),126,7200);paused_rain()
 gold=matte('Auric braid',(1,.423,.068),4.1,.82,.26)
 shell=matte('Handle | amber',(1,.57,.18),1.7,.87,.21)
 hot=matte('Live keys',(1,.68,.26),6.7,.67,.22)
 control(gold,hot,shell);thread(gold,hot,shell);flash(gold,hot)
