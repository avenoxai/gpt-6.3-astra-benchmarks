from stage import *
def rain(sec):
 rng=random.Random(67);g=rng.uniform
 mat=matte('Cloudburst | silver',(.34,.57,.7),.82,.72,.16)
 # A single periodic cell of needle drops repeated above the ravine.
 v=[];faces=[]
 for j in range(8700):
  p=V((g(-7,7),g(-62,0),g(-4,11)))
  axis=V((-.061,-.022,1))*g(.012,.045);w=g(.00062,.0019)
  i=len(v);v.extend([p-axis,p+V((w,0,0)),p+V((0,w,0)),p-V((w,0,0)),p-V((0,w,0)),p+axis])
  for a in range(4):faces.extend([(i,i+a+1,i+(a+1)%4+1),(i+5,i+(a+1)%4+1,i+a+1)])
 core=mesh('Needles • rainfall',v,faces,mat,smooth=True)
 lo,hi=(0,13.75) if sec=='A' else (20,27.5)
 for j in range(-1,9):
  o=core if j==-1 else obj('Showers %02d'%j,core.data)
  for t in range(int(lo)-2,ceil(hi)+2):
   dt=t-lo;push(o,.38*dt-1.15*j,.09*dt-.17*j,j*15-7.25*dt,fr(t))
  hide_outside(o,max(lo,lo+(15*j-27)/7.25),min(hi,lo+(15*j+20)/7.25))
  if sec=='B':
   for t,a in [(24,1),(27.5,.002)]:key(o,'scale',fr(t),(1,1,a))
 # The ground is wet. Scatter rings and isolated crown spray at the water surface.
 rings=[];dots=[];spray=matte('Ricochet',(.36,.54,.57),.13,.45,.19)
 try:from forest import meander
 except ImportError: meander=lambda y:0
 for j in range(8):
  paths=[]
  for k in range(67):
   y=g(-61,-1);x=meander(y)+g(-.76,.76);p=(x,y,.133+g(0,.004));r=g(.014,.095)
   paths.append(circle(p,r,14,'XY'))
   if k%5==0:
    for z in range(5):
     a=g(0,tau);q=V(p)+V((r*cos(a),r*sin(a),g(.013,.1)))
     paths.append([q,q+V((.002,.001,.012))])
  o=lines('Ripples • phase %02d'%j,paths,.0019,spray,closed=True,res=0)
  for k in range(fr(lo)-15+j*2,fr(hi)+24,8):
   key(o,'location',k,(0,0,-.065 if (k-j*2-fr(lo)+15)%16 else .002))
  hide_outside(o,lo,hi)
def dust(name,seeds,material):
 # Octahedral specks with real depth, depth-of-field and parallax.
 v=[];faces=[]
 for p,w in seeds:
  i=len(v);x,y,z=p
  v.extend([(x+w,y,z),(x,y+w,z),(x-w,y,z),(x,y-w,z),(x,y,z+w),(x,y,z-w)])
  for j in range(4):faces.extend([(i+j,i+(j+1)%4,i+4),(i+(j+1)%4,i+j,i+5)])
 return mesh(name,v,faces,material,smooth=True)
def stars(center,radius,count=5015):
 rng=random.Random(2556);g=rng.uniform
 for idx,clr in enumerate([(.56,.76,1),(.92,.94,1),(.42,.76,.78)]):
  mat=matte('Firmament %s'%idx,clr,(2.1,5.6,1.2)[idx])
  seed=[]
  for j in range(count//3):
   a=g(0,tau);b=rng.gauss(.31*sin(a*2+.4),.104) if j%2 else g(-1.52,1.52)
   p=V(center)+radius*g(.89,1.11)*V((cos(a)*cos(b),sin(a)*cos(b),sin(b)))
   seed.append((p,radius*(.00009+.00049*rng.random()**6)))
  dust('Parallax field',seed,mat)
def threshold():
 stars((0,-20,7),172,10500)
 glow=matte('Matte gate • falloff',(.25,.59,.8),.81,.55,.13)
 trim=matte('Sixteen by nine • registrations',(.64,.88,1),1.75,.5,.27)
 def frame(y,w,z,h):
  return [V((a*w,y,z+c*h)) for a,c in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 front=frame(.07,24.04,10.5,13.52);rear=frame(-67,6.04,5,3.4);apex=V((0,-89.48,3.16))
 edges=[[p,q,apex] for p,q in zip(front,rear)]
 corners=[]
 for shape in (front,rear):
  for i,p in enumerate(shape):
   corners.append([p.lerp(shape[i-1],.064),p,p.lerp(shape[(i+1)%4],.064)])
 for i,p in enumerate(front):
  q=front[(i+1)%4]
  for k in range(1,16):
   d=.036 if k%4==0 else .011
   u=p.lerp(q,k/16)
   corners.append([u,u.lerp(V((0,.07,10.5)),d)])
 # Recognisable camera aperture, ground glass and convergence guides.
 cell=obj('Witness • the original camera')
 for j in range(8):
  y=-88.1-j*.37
  lines('Iris ring', [circle((0,y,3.16),2.0+.28*cos(j*1.2),64)],.046,glow,cell,True)
 for y,w in [(-91.5,3.25),(-96.0,3.25)]:
  lines('Body', [frame(y,w,3.16,2.2)],.059,trim,cell,True)
 lines('Shutter',[[p,q] for p,q in zip(frame(-91.5,3.25,3.16,2.2),frame(-96,3.25,3.16,2.2))],.039,glow,cell)
 for o,r in [(lines('Film gate • opening',[front,rear],.018,glow,closed=True),.018),(lines('Sight axis',edges,.011,glow),.011),(lines('Film gate • registration',corners,.046,trim),.046)]:
  for t,x in [(14.45,.0001),(16.9,r)]:key(o.data,'bevel_depth',fr(t),x)
  hide_outside(o,14.45,20)
 for o in cell.children:hide_outside(o,14,20)
