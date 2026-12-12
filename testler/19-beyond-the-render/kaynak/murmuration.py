"""The orrery. Hand built worlds, native flight controls and an expanding flock simulation."""
from stage import *
from weather import stars,dust
from tether import animate_line
import numpy as np
def proto(name,o):
 col=b.data.collections.new(name)
 for item in o:
  col.objects.link(item)
  for c in list(item.users_collection):
   if c!=col:c.objects.unlink(item)
 return col
def inst(name,c,p,r=1,a=(0,0,0)):
 o=obj(name);o.instance_type='COLLECTION';o.instance_collection=c
 o.location=p;o.scale=(r,)*3;o.rotation_euler=a
 return o
def vault(kind,far=False):
 r=random.Random(101+kind);g=r.uniform
 col=[(.28,.54,.71),(.35,.68,.62),(.53,.46,.72)][kind]
 bezel=matte('Crystal • '+str(kind),col,.57,.59,.245)
 ice=matte('Arc | porcelain',(.52,.83,.98),1.63,.4,.33)
 onyx=matte('Core',(.046,.093,.164),.21,.6,.31)
 objects=[]
 paths=[];spark=[]
 def arc(plane,a,b,w,n=48):
  h='XYZ'.index(plane[0]);k='XYZ'.index(plane[1]);path=[]
  for t in range(n+1):
   beta=mix(a,b,t/n);v=V((0,0,0));v[h]=cos(beta)*w;v[k]=sin(beta)*w;path.append(v)
  return path
 if far:
  paths=[circle((0,0,0),1,16,'XZ'),circle((0,0,0),.78,14,'XY')]
  objects.append(lines('Torus',paths,.018,bezel,closed=True,res=0))
  objects.append(ball('Satellite',(0,0,-.32),(.43,.34,.14),onyx,n=8,k=3))
  objects.append(dust('Firefly',[((0,0,.18),.113),((.93,0,.26),.054)],ice))
  return proto('Sphere • far '+str(kind),objects)
 # Machined latitude rings, cut lens, time index, suspended island inside each armillary sphere.
 for a in range(3):
  paths.append(arc('XZ',a*tau/3+.04,(a+1)*tau/3-.04,1.02))
  paths.append(arc('XZ',a*tau/3+.04,(a+1)*tau/3-.35,.992))
  spark.append(arc('XZ',a*tau/3-.05,a*tau/3+.09,1.02,8))
 for j in range(72):
  a=j*tau/72;u=V((cos(a),0,sin(a)))
  paths.append([u*1.017,u*(.937 if j%6==0 else .988)])
 for j in range(4):
  angle=j*pi/4
  p=arc('XZ',pi*.5,1.5*pi,.969)
  paths.append([Q((0,0,1),angle)@u for u in p])
  p=arc('XZ',-pi*.5,pi*.5,.969)
  paths.append([Q((0,0,1),angle)@u for u in p])
 ring=arc('XY',0,tau,.946,80)
 paths.append([Q((1,0,0),.29)@v for v in ring])
 objects.append(lines('Graticule',paths,.0047,bezel,res=0))
 objects.append(lines('Interference',spark,.012,ice,res=1))
 v=[];faces=[]
 sides=47
 for j,(rad,z) in enumerate([(.015,-.81),(.31,-.63),(.63,-.31),(.42,-.235),(.17,-.205),(.01,-.192)]):
  for h in range(sides):
   a=tau*h/sides;w=rad*(1+.065*sin(a*11)+.035*sin(a*19))
   v.append((w*cos(a),w*sin(a),z+g(-.066,.066)))
   if j>0:
    i=j*sides+h;k=j*sides+(h+1)%sides;faces.extend([(i-sides,k-sides,i),(k-sides,k,i)])
 objects.append(mesh('Islet',v,faces,onyx))
 spires=[];lights=[]
 for i in range(46):
  a=g(0,tau);w=g(.26,.55);x=w*cos(a);y=w*sin(a);h=g(.075,.36)
  if y<-.04:h*=.38
  base=V((x,y,-.285));top=base+V((.013,0,h))
  if kind==0:
   spires.append([base,top]);spires.extend([[top.lerp(base,.4+j*.13)+V((-.016-.007*j,0,-.018)),top.lerp(base,.22+j*.13),top.lerp(base,.4+j*.13)+V((.016+.007*j,0,-.018))] for j in range(4)])
  elif kind==1:
   spires.append([base,top,top+V((.024,0,0)),base+V((.024,0,0))])
  else:spires.append([base,top+V((x*.19,y*.19,0)),base+V((0,.009,0))])
  if i%3==1:lights.append((top,.009))
 objects.append(lines('Tableau',spires,.009,bezel,res=0))
 objects.append(dust('Beacon',lights,ice))
 return proto('Island • '+str(kind),objects)
def layout():
 # Protect the changing line of sight of the principal lens. No intersecting camera or hero.
 frames=[]
 for k in range(1201,1441,3):
  t=tm(k);p=fly(t)[0];c=camera(t)[1];frames.append((p,c))
 rng=random.Random(851);g=rng.uniform
 worlds=[]
 for j in range(3350):
  a=j*2.3999632297;h=g(-10,104)
  rad=4.4+48*rng.random()**.72
  if j>111 and j%3:a=h*.081+.014*rad+(j%2)*pi+rng.gauss(0,.29)
  if j<38:
   rad=g(3.65,11.5);h=g(5,68)
  elif j<111:rad=g(11.5,24)
  p=V((cos(a)*rad,h,sin(a)*rad*.76+1.92))
  scale=g(.92,2.33) if j<111 else g(.14,.55)
  if j%7==0 and j>=111:scale*=1.39
  safe=True
  for head,c in frames:
   dc=head-c;d=p-c
   if (p-head).length<scale+1.77 or d.length<scale*1.8+1.2:safe=False;break
   t=d.dot(dc)/max(.01,dc.length_squared)
   if t>1.02 and (d-t*dc).length<scale+.067*d.length:safe=False;break
   if (p-V((.62,24,.87))).length<scale+3.1:safe=False;break
   if 0<t<1.02 and (d-t*dc).length<scale+.63:safe=False;break
  if not safe:continue
  if j<111 and any((p-w[0]).length<(scale+w[1])*1.18 for w in worlds):continue
  worlds.append((p,scale,j%3,j<111))
 return worlds
CENTER=V((-.586,23.915,.686))
def event(p):
 return 54.+(p-CENTER).length/15.4
def wake(t,delta=0):
 # Curvilinear interpolation from the beak through its past path.
 pts=[]
 for i in range(101):
  a=i/100;h=t-a*min(4.5,1.58+.83*(t-50))
  j=max(h,50);q=marks(j)['beak'].copy()
  if h<50:q+=V((-4.1*(50-h),-5.25*(50-h),.24*(50-h)))
  phi=7.66*a-3.02*(t-50);width=.27*a+1.21*a*s(t,50.3,53)
  q+=V((cos(phi+delta)*width,0,sin(phi+delta)*width))
  if delta:q+=V((.039*a,0,.026*a))
  if t>=57.78:
   base=marks(t)['beak'];short=base+V((-1.55*a+.14*sin(7*a)*a,-1.97*a,.21*sin(a*5.4+t*4)*a+.14*a))
   if delta:short+=V((.13*delta*a,.05*delta*a,.26*delta*a))
   q=q.lerp(short,s(t,57.78,58.49))
  pts.append(q)
 return pts
def streamers(gold):
 from tether import trail
 for h in [0,.32,-.24]:
  o=animate_line('Stream | '+str(h),lambda t:wake(t,h),50,60,.009 if h==0 else .0034,gold,2,True)
  for t,w in [(50,.0044),(53,.029),(56,.058),(58.42,.022),(58.5,.004),(60,.006)]:
   key(o.data,'bevel_depth',fr(t),w*(.34 if h else 1))
def wave(gold):
 rng=random.Random(327);g=rng.uniform
 # A cascade of braided filaments. The front advances at the same speed as the release.
 for j in range(15):
  a=tau*j/15;seed=g(.1,2.1);tilt=g(-.73,.73)
  paths=[]
  for k in range(3):
   arr=[]
   for i in range(160):
    u=i/159;r=u*75
    phi=a+.87*sqrt(u)+.29*sin(u*9+seed)+k*.004+sin(21*u+k*.32)*.041
    v=V((cos(phi),tilt+.5*sin(4.75*u+seed),sin(phi)*.69))
    arr.append(CENTER+v.normalized()*r)
   paths.append(arr)
  # Avoid an eye-filling gold streak if a strand crosses the camera.
  if any((pt-camera(tm(k))[1]).length<4.15 for pt in paths[0][::3] for k in range(1315,1405,5)):continue
  o=lines('Resonance • %02d'%j,paths,.011 if j%3 else .014,gold,res=0)
  for i,sp in enumerate(o.data.splines):
   for k,p in enumerate(sp.points):p.radius=(1 if i==0 else .49)*(.28+.72*sin(pi*k/159)**.42)
  for i in range(13):
   k=fr(54.15+i*.41);u=i*.41*15.4/75
   key(o.data,'bevel_factor_end',k,cl(u));key(o.data,'bevel_factor_start',k,cl(u-.22-.054*sin(a)))
  hide_outside(o,54.15,58.5)
 # Fine shell follows; stars extinguish as they cross the outermost worlds.
 for i in range(6):
  seed=[]
  for j in range(1700):
   a=g(0,tau);h=g(-1,1);v=V((cos(a)*sqrt(1-h*h),h,sin(a)*sqrt(1-h*h)))
   seed.append((v*g(.89,1.045),g(.00012,.00086)))
  o=dust('Pressure • %d'%i,seed,gold);o.location=CENTER
  for t in [54,55,56,57,58,59,60]:
   q=.005+15.4*(t-54)*(1-i*.045);key(o,'scale',fr(t),(q,)*3)
  hide_outside(o,54,58.5)
def release(worlds):
 import fauna
 rng=random.Random(736);g=rng.uniform
 index=['silkmoth','manta','swift']
 models={(a,k):fauna.make(index[a],k*pi*.5) for a in range(3) for k in range(4)}
 cores=[vault(k) for k in range(3)]
 remote=[vault(k,True) for k in range(3)]
 for i,(p,r,kind,near) in enumerate(worlds):
  born=event(p);ang=(g(-.68,.68),g(-.28,.28),g(-.74,.74))
  o=inst('World %04d'%i,(cores if near else remote)[kind],p,r,ang)
  if born<60:
   for t,sz in [(born-.048,1),(born+.17,1.13),(born+.58,.003)]:
    key(o,'scale',fr(t),(r*sz,)*3)
   hide_outside(o,50,born+.6)
   if near:
    key(o,'rotation_euler',fr(born),ang);key(o,'rotation_euler',fr(born+.6),(ang[0]+.31,ang[1]+1,ang[2]-.65))
  if not near:continue
  animal=inst('Prisoner • '+index[kind],models[(kind,i%4)],p+V((0,0,.19*r)),r*1.1)
  radial=(p-CENTER).normalized();escape=V((g(-.78,.78),1,g(.06,.55)))+radial*.86
  escape.normalize()
  for k in range(1201,1443,4):
   t=tm(k);age=max(0,t-born);u=.5*pi*(min(t,born)-50)+ang[0]*5
   perch=p+r*V((.215*cos(u),.17*sin(u),.22+.073*sin(2*u)))
   key(animal,'location',k,perch+escape*(age*6.6*s(age,0,.74))+V((sin(age*3)*age*.66,.24*age,.46*age**1.3)))
   key(animal,'rotation_euler',k,(.25+.12*cos(u),.22*sin(2*u),mix(.48*sin(u),-atan2(escape.x,escape.y),s(age,0,.87))))
 # Foreground escapees pace the last tracking shot; maintain readable silhouettes.
 for i in range(19):
  side=1 if i%2 else -1;offset=g(1.1,4.8);ahead=g(2.32,12.0);height=g(-1.25,2.7)
  o=inst('Wild • '+str(i),models[i%3,i%4],(0,0,0),g(.43,1.02))
  drift=g(.105,.184)
  for k in range(1393,1447,3):
   t=tm(k);p=fly(t)[0] if t>=50 else CENTER;u=t-58.5
   q=V((side*(offset+.42*cos(u*2+i)),p.y+ahead+u*drift,4+height+.36*sin(u*3+i)))
   key(o,'location',k,q);key(o,'rotation_euler',k,(.17+.2*sin(1.33*u+i),.28*cos(u*2+i),-.18*side))
  hide_outside(o,58.5,60.1)
 print('ORRERY',len(worlds),'worlds',sum(w[3] for w in worlds),'full dioramas',flush=True)
def flock(worlds):
 # A true 3D flock, solved in persistent sibling groups. Loops change to heading/alignment,
 # separation and an outward/upward spiralling field at the passage of the pulse.
 rng=np.random.default_rng(3114)
 group=3
 p0=np.array([w[0][:] for w in worlds],dtype='f')[:,None,:]
 r=np.array([w[1] for w in worlds],dtype='f')[:,None,None]
 born=np.array([event(w[0]) for w in worlds],dtype='f')[:,None,None]
 phi=rng.random((len(worlds),1,1))*tau+np.arange(group)[None,:,None]*tau/group
 size=rng.uniform(.17,.44,(len(worlds),group,1))*(.74+r*.54)
 def norm(x):return np.maximum(.0001,np.sqrt(np.sum(x*x,axis=-1,keepdims=True)))
 def unit(x):return x/norm(x)
 def circle3(t):
  a=phi+3.07*(t-50)
  return p0+r*.48*np.concatenate([np.cos(a),np.sin(a)*.83,np.sin(a*2)*.25+.02],axis=2)
 def output(p,dir,t):
  forward=unit(dir);right=unit(np.cross(forward,np.array([0.,0.,1.])));up=np.cross(right,forward)
  flap=np.sin(2*phi+13.6*t)
  # Cinematic near clipping: miniatures become progressively smaller over the last
  # 6 metres of camera distance, so only the fully-rigged fauna pass the lens.
  cam=np.array(camera(min(t,tm(1440)))[1])
  weight=np.clip((norm(p-cam)-1.65)/6.25,0.,1.)
  dims=size*weight*weight*(3-2*weight)
  side=right*dims;lift=up*dims*flap;front=forward*dims
  return np.stack((p+.36*front,p-.33*front,p+.093*up*dims,p+.34*side+.18*lift,p-.34*side+.18*lift,p+.72*side+.45*lift-.11*front,p-.72*side+.45*lift-.11*front,p-.46*front-.03*up*dims),axis=2).astype('f').reshape((-1,3))
 k0=1201;pos=circle3(50);vel=(pos-circle3(50-1/24))*24;pts=output(pos,vel,50)
 ff=np.array([(0,3,2),(2,3,1),(0,2,4),(4,2,1),(0,5,3),(0,4,6),(2,1,7),(0,7,2)])
 fc=(ff[None,:,:]+np.arange(len(worlds)*group)[:,None,None]*8).reshape((-1,3))
 o=mesh('Migration • %d bodies'%(len(worlds)*group),pts.tolist(),fc.tolist(),matte('Pearl | flock',(.67,.85,1),.73,.24,.36))
 o.data.materials.append(matte('Tide',(.145,.64,.74),.55,.31,.27))
 o.data.polygons.foreach_set('material_index',np.repeat((rng.random(len(worlds)*group)>.53).astype('i'),len(ff)))
 o.shape_key_add(name='Bound',from_mix=False)
 def snap(k,t):
  sk=o.shape_key_add(name='Pulse %04d'%k,from_mix=False)
  sk.data.foreach_set('co',output(pos,vel,t).ravel())
  for kk,x in [(k-3,0.),(k,1.),(k+3,0.)]:key(sk,'value',kk,x)
 for k in range(k0+1,1442):
  t=tm(k);dt=1/24
  # One centroid, three local tangent headings, three pair forces per cell.
  radial=unit(pos-np.array(CENTER))
  delta=pos[:,:,None,:]-pos[:,None,:,:]
  repel=np.sum(delta/np.maximum(.14,norm(delta))**3,axis=2)
  u=pos.mean(axis=1,keepdims=True)-pos
  align=vel.mean(axis=1,keepdims=True)-vel
  curl=np.cross(radial,np.array([0,1.,0]))
  drift=np.concatenate([np.sin(phi+t),.5*np.cos(phi*2),.58+.76*np.cos(phi+t*1.1)],axis=2)
  desired=5.2*radial+3.04*curl+1.1*drift+np.array([0.,2.1,.7])
  acc=2.02*(desired-vel)+.81*align+.49*u+.22*repel
  newv=vel+np.minimum(28,norm(acc))*unit(acc)*dt
  attached=born>t
  prev=pos
  pos=np.where(attached,circle3(t),pos+newv*dt);vel=(pos-prev)/dt
  if (k-k0)%3==0:snap(k,t)
 keys=o.data.shape_keys
 for layer in keys.animation_data.action.layers:
  for strip in layer.strips:
   for bag in strip.channelbags:
    for fc in bag.fcurves:
     for pt in fc.keyframe_points:pt.interpolation='LINEAR'
     fc.update()
 print('MIGRATION',len(worlds)*group, 'bodies, 24 Hz; subsampled every 3 frames into native shape keys',flush=True)
def horizon():
 # The last flock travels toward a break in the sky, with hundreds of separate diffraction trails.
 rng=random.Random(560);g=rng.uniform;z=7.15
 halo=matte('Dawn | ember',(1,.534,.17),2.46,.81,.26)
 core=matte('Dawn | ivory',(1,.89,.62),4.48,.26,.29)
 warm=[]
 for j in range(4200):
  a=g(0,tau);rad=abs(rng.gauss(8,1.64))
  warm.append(((cos(a)*rad,g(93,100),z+sin(a)*rad*.95),g(.004,.044)))
 d=dust('Event horizon',warm,halo)
 rings=[]
 for j in range(16):
  a0=g(.05,6);arc=g(.38,2.58);r=g(7.4,8.94)
  rings.append([(r*cos(a0+arc*k/85),96+j*.24,z+.97*r*sin(a0+arc*k/85)) for k in range(86)])
 o=lines('Seam',rings,.016,core,res=0)
 for a in [o,d]:
  hide_outside(a,58.5,60.1)
 l=light('Dawn | farewell','AREA',(0,65,8),(0,54,3),(1,.61,.25),1980,5.)
 for t,e in [(58.44,0),(58.53,760),(59.95,2240)]:key(l.data,'energy',fr(t),e)
def build(root,draft):
 stars((0,26,3.0),135,17000)
 gold=matte('First light | thread',(1,.398,.052),5.1,.66,.27)
 worlds=layout()
 if draft:worlds=worlds[:540]
 release(worlds)
 import chrysalis
 chrysalis.build(gold)
 if not draft:
  import actias
  actias.build()
 # A dark aqua absorbing medium gives far rings scale and separates the foreground silhouettes.
 b.ops.mesh.primitive_cube_add(size=2,location=(0,30,0));fog=b.context.object;fog.name='Abyss | extinction';fog.scale=(98,107,85)
 mat=b.data.materials.new('Ink • aerial perspective');mat.use_nodes=True
 tr=mat.node_tree;tr.nodes.clear();out=tr.nodes.new('ShaderNodeOutputMaterial')
 vol=tr.nodes.new('ShaderNodeVolumeAbsorption');vol.location=(-250,20)
 vol.inputs['Color'].default_value=(.11,.24,.44,1);vol.inputs['Density'].default_value=.0105
 tr.links.new(vol.outputs[0],out.inputs['Volume']);fog.data.materials.append(mat)
 import corona
 corona.aura();corona.mist()
 streamers(gold);wave(gold)
 if draft:flock(worlds)
 else:
  import finery,awakening
  finery.flock(worlds)
  awakening.build()
 horizon()
