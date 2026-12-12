"""Traverse the actual forest surface, material to porcelain to topology to matter."""
from stage import *
import numpy as np
from optics import node
from weather import stars
def surface(m):
 tr=m.node_tree;L=tr.links.new
 out=next(n for n in tr.nodes if n.type=='OUTPUT_MATERIAL')
 if not out.inputs[0].is_linked:return
 old=out.inputs[0].links[0].from_socket
 out.location=(2600,50)
 pos=node(tr,'NewGeometry',-710,-630);sep=node(tr,'SeparateXYZ',-483,-436);L(pos.outputs['Position'],sep.inputs[0])
 noise=node(tr,'TexNoise',-477,-785);noise.inputs['Scale'].default_value=.63;noise.inputs['Detail'].default_value=4.8;noise.inputs['Roughness'].default_value=.647;L(pos.outputs['Position'],noise.inputs[0])
 def calc(op,x,y,*sources):
  v=node(tr,'Math',x,y);v.operation=op
  for j,u in enumerate(sources):
   if isinstance(u,(int,float)):v.inputs[j].default_value=u
   else:L(u,v.inputs[j])
  return v.outputs[0]
 field=calc('MULTIPLY_ADD',-210,-680,noise.outputs[0],9.,sep.outputs[1])
 def pass_at(name,a,b,p,q,y):
  val=node(tr,'Value',-170,y);val.label=name
  if a>20:key(val.outputs[0],'default_value',fr(a-.55),10.)
  for j in range(13):key(val.outputs[0],'default_value',fr(a+(b-a)*j/12),mix(p,q,j/12))
  diff=calc('SUBTRACT',60,y,field,val.outputs[0])
  sat=calc('MULTIPLY_ADD',288,y,diff,3.6,.5);sat.node.use_clamp=True
  rim=calc('ABSOLUTE',290,y-157,diff)
  border=calc('LESS_THAN',503,y-157,rim,.096)
  return sat,border
 def blend(f,x,y,col,row):
  mx=node(tr,'MixShader',col,row)
  for i,n in enumerate((f,x,y)):L(n,mx.inputs[i])
  return mx.outputs[0]
 a,ar=pass_at('01 • negative',20,23.99,9,-65,-440)
 b1,br=pass_at('02 • wire',23.58,26.6,-10,-62,-800)
 c,cr=pass_at('03 • displace',26,29.92,-18,-73,-1160)
 clay=node(tr,'BsdfPrincipled',910,-140);clay.inputs[0].default_value=(.588,.685,.705,1);clay.inputs['Roughness'].default_value=.63
 clay.inputs['Emission Color'].default_value=(.7,.89,1,1);clay.inputs['Emission Strength'].default_value=.021
 wire=node(tr,'Wireframe',860,-818);wire.use_pixel_size=False
 wire.inputs['Size'].default_value=.00255 if any(w in m.name.lower() for w in ('fern','blade','leaf','needle','grass','moss','herb')) else .0061
 rim=node(tr,'Emission',904,-1052);rim.inputs[0].default_value=(.62,.91,1,1);rim.inputs[1].default_value=3.17
 web=node(tr,'Emission',1112,-790);web.inputs[0].default_value=(.21,.61,.84,1);web.inputs[1].default_value=.88
 hole=node(tr,'BsdfTransparent',1059,-1262)
 inner=node(tr,'BsdfDiffuse',888,-1448);inner.inputs[0].default_value=(.004,.012,.02,1)
 cage=blend(wire.outputs[0],inner.outputs[0],web.outputs[0],1300,-604)
 soft=blend(a,old,clay.outputs[0],1319,207)
 bright=blend(ar,soft,rim.outputs[0],1550,202)
 structure=blend(b1,bright,cage,1750,101)
 rimline=calc('MAXIMUM',1610,-650,br,cr)
 reveal=blend(rimline,structure,rim.outputs[0],1980,27)
 gone=blend(c,reveal,hole.outputs[0],2250,27)
 L(gone,out.inputs[0])
def point_data(wood,total):
 """Stratified drawing directly from the vertices of the mesh instances around the visible passage."""
 b.context.view_layer.update()
 rng=np.random.default_rng(7229);coords=[];cache={}
 for o in wood.objects:
  if o.type!='MESH' or o.location.y>-.4 and abs(o.location.x)>15:continue
  if o.location.y>-14 and o.location.length>0.1:continue
  d=o.data
  if d.name not in cache:
   p=np.empty(len(d.vertices)*3,dtype='f');d.vertices.foreach_get('co',p)
   cache[d.name]=p.reshape((-1,3))
  p=cache[d.name]
  if not len(p):continue
  mat=np.array(o.matrix_world,dtype='f')
  if len(p)>15000 and o.location.length>.2:p=p[rng.integers(0,len(p),15000)]
  x=p@mat[:3,:3].T+mat[:3,3]
  x=x[(x[:,1]<-20)&(x[:,1]>-67)&(np.abs(x[:,0])<10.8)&(x[:,2]<12)]
  if len(x):coords.append(x)
 arr=np.concatenate(coords,axis=0)
 ids=rng.choice(len(arr),size=total,replace=len(arr)<total);base=arr[ids].copy()
 print('Substrate vertices',len(arr),'particles',len(base),flush=True)
 return base
def cloud(pts):
 rng=np.random.default_rng(251917);n=len(pts)
 dat=b.data.meshes.new('Lattice samples • %d'%n);dat.vertices.add(n);dat.vertices.foreach_set('co',pts.astype('f').ravel());dat.update()
 o=obj('Ash | %d vertices'%n,dat)
 # Velocity + curl determined at the exposed mesh vertex. Four streams curl toward the empty axis.
 x,y,z=pts.T;theta=1.1*y+.39*z
 v=np.empty_like(pts)
 v[:,0]=-x*.74+2.47*np.sin(theta)+rng.normal(0,1.25,n)
 v[:,2]=(4.2-z)*.62+2.2*np.cos(theta)+rng.normal(0,1.24,n)
 v[:,1]=rng.normal(-1.8,1.62,n)
 vector=dat.attributes.new('velocity','FLOAT_VECTOR','POINT');vector.data.foreach_set('vector',v.astype('f').ravel())
 scale=(.0012+.0073*(rng.random(n)**6)).astype('f')
 if n>500000:scale*=.47
 rad=dat.attributes.new('grain','FLOAT','POINT');rad.data.foreach_set('value',scale)
 mod=o.modifiers.new('Particles • indexed advection','NODES');nt=b.data.node_groups.new('Ash • trajectory solver','GeometryNodeTree');mod.node_group=nt
 nt.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
 nt.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
 def add(typ,x,y):
  n=nt.nodes.new(typ);n.location=(x,y);return n
 L=nt.links.new
 def mathnode(op,x,y,*vals):
  n=add('ShaderNodeMath',x,y);n.operation=op
  for j,v in enumerate(vals):
   if isinstance(v,(int,float)):n.inputs[j].default_value=v
   else:L(v,n.inputs[j])
  return n.outputs[0]
 def attr(label,typ,x,y):
  n=add('GeometryNodeInputNamedAttribute',x,y);n.data_type=typ;n.inputs['Name'].default_value=label;return n.outputs[0]
 a=add('NodeGroupInput',-1270,510)
 pos=add('GeometryNodeInputPosition',-1490,30);sp=add('ShaderNodeSeparateXYZ',-1255,53);L(pos.outputs[0],sp.inputs[0])
 tmnode=add('GeometryNodeInputSceneTime',-1510,-265)
 shift=mathnode('SUBTRACT',-1240,-250,tmnode.outputs['Seconds'],26.0-1/24)
 edge=mathnode('MULTIPLY_ADD',-1025,-220,shift,14.04,22.4)
 dist=mathnode('ADD',-808,20,sp.outputs[1],edge)
 gate=mathnode('GREATER_THAN',-601,181,dist,-.9)
 age=mathnode('MULTIPLY_ADD',-591,-76,dist,1/14.04,.066)
 elapsed=mathnode('MAXIMUM',-398,-83,age,0.)
 radius=attr('grain','FLOAT',-386,355)
 ash=add('GeometryNodeMeshToPoints',-86,485);ash.mode='VERTICES'
 L(a.outputs[0],ash.inputs['Mesh']);L(gate,ash.inputs['Selection']);L(radius,ash.inputs['Radius'])
 vel=attr('velocity','FLOAT_VECTOR',-343,-290)
 disp=add('ShaderNodeVectorMath',-82,-116);disp.operation='SCALE';L(vel,disp.inputs[0]);L(elapsed,disp.inputs['Scale'])
 accel=mathnode('MULTIPLY',-58,-376,elapsed,elapsed)
 gravity=add('ShaderNodeVectorMath',153,-370);gravity.operation='SCALE';gravity.inputs[0].default_value=(0,-1.8,-.53);L(accel,gravity.inputs['Scale'])
 net=add('ShaderNodeVectorMath',386,-118);net.operation='ADD';L(disp.outputs[0],net.inputs[0]);L(gravity.outputs[0],net.inputs[1])
 motion=add('GeometryNodeSetPosition',623,440);L(ash.outputs[0],motion.inputs[0]);L(net.outputs[0],motion.inputs['Offset'])
 mat=matte('Lattice | stars',(.45,.74,1),1.82,.3,.29)
 strength=mat.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength']
 for t,g in [(26.,1.26),(28.,1.37),(29.5,1.02),(30.,.49)]:key(strength,'default_value',fr(t),g)
 setm=add('GeometryNodeSetMaterial',866,440);L(motion.outputs[0],setm.inputs[0]);setm.inputs['Material'].default_value=mat
 end=add('NodeGroupOutput',1080,440);L(setm.outputs[0],end.inputs[0])
 hide_outside(o,25.95,30.01)
 return o
def peel():
 # Irregular plates lift off either side of the ravine, tumble away, expose chalk substrate.
 rng=random.Random(4429);g=rng.uniform
 mats=[matte('Plate | '+str(j),c,.034,.12,.41) for j,c in enumerate([(.047,.091,.073),(.088,.119,.093),(.66,.73,.74),(.27,.36,.39)])]
 for i in range(385):
  a=g(20.27,23.93);y=-5.-(a-20)*11.65
  side=rng.choice((-1,1));x=side*g(2.45,4.25);z=g(.4,6.7)
  base=V((x,y,z));r=g(.018,.16)
  vv=[(-r,0,-r*.5),(-r*.38,.04*r,r*.84),(r*.78,.08*r,r*.56),(r,.03*r,-r*.73),(.1*r,.21*r,-r*.42)]
  o=mesh('Membrane',vv,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],rng.choice(mats))
  o.data.materials.append(mats[2]);o.data.polygons[2].material_index=1
  spin=V((g(-3,3),g(-2,2),g(-5,5)));v=V((-side*g(.55,2.55),-g(1.6,4.1),g(.46,2.18)))
  for u in (0,.12,.42,.88,1.37,1.75):
   k=fr(a+u);key(o,'location',k,base+v*u+V((0,0,-.77*u*u)));key(o,'rotation_euler',k,spin*u)
   key(o,'scale',k,(fade(u,0,.12,1.37,1.75),)*3)
  hide_outside(o,a,a+1.75)
def build(wood,draft):
 stars((0,-41,5),137,8000)
 for m in list(b.data.materials):
  if m.name.startswith('RF · '):surface(m)
 peel();cloud(point_data(wood,145000 if draft else 2184000))
