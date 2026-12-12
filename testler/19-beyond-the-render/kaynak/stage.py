import bpy as b, math, random, os, sys
from pathlib import Path
from flight import *
D=Path(__file__).resolve().parents[1]
def obj(name,data=None,parent=None,col=None):
 o=b.data.objects.new(name,data);(col if col is not None else b.context.scene.collection).objects.link(o)
 if parent is not None:o.parent=parent
 return o
def mesh(name,v,fcs,mat=None,parent=None,edges=(),smooth=False):
 d=b.data.meshes.new(name);d.from_pydata(v,edges,fcs);d.update()
 if mat:d.materials.append(mat)
 if smooth:d.polygons.foreach_set('use_smooth',[True]*len(d.polygons))
 return obj(name,d,parent)
def ball(name,p,r,m,parent=None,n=20,k=12):
 v=[];ff=[]
 for i in range(k+1):
  ph=pi*i/k
  for j in range(n):
   a=2*pi*j/n;v.append((sin(ph)*cos(a)*r[0],sin(ph)*sin(a)*r[1],cos(ph)*r[2]))
   if i: 
    h=(i-1)*n;g=(j+1)%n;ff.append((h+j,h+n+j,h+n+g,h+g))
 o=mesh(name,v,ff,m,parent,smooth=True);o.location=p;return o
def key(o,path,k,x):
 setattr(o,path,x);o.keyframe_insert(data_path=path,frame=k)
def matte(name,color,emit=0,metal=0,rough=.4):
 m=b.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
 bs=m.node_tree.nodes.get('Principled BSDF')
 for a,v in [('Base Color',(*color,1)),('Metallic',metal),('Roughness',rough),('Emission Color',(*color,1)),('Emission Strength',emit)]:bs.inputs[a].default_value=v
 return m
def lines(name,paths,r,mat,parent=None,closed=False,res=1):
 d=b.data.curves.new(name,'CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=res;d.resolution_u=1
 if mat:d.materials.append(mat)
 for path in paths:
  if len(path)<2: continue
  sp=d.splines.new('POLY');sp.points.add(len(path)-1)
  sp.points.foreach_set('co',[z for p in path for z in (*p,1.)])
  sp.use_cyclic_u=closed
 return obj(name,d,parent)
def camrig(lo,hi,hero=None,dof=True):
 sc=b.context.scene;sc.frame_start=fr(lo);sc.frame_end=fr(hi)-1;sc.render.fps=24;sc.render.fps_base=1
 cams={};prior={}
 for i,(a,z,n) in enumerate(CUTS):
  if a>=hi or z<=lo:continue
  data=b.data.cameras.new(n);o=obj(n,data);cams[i]=o
  data.dof.use_dof=dof;data.dof.aperture_blades=9;data.dof.aperture_ratio=1.22;data.clip_start=.009;data.clip_end=550
  o.rotation_mode='QUATERNION';mk=sc.timeline_markers.new(n,frame=fr(a));mk.camera=o
  if len(cams)==1:sc.camera=o
 if hero:hero.rotation_mode='QUATERNION'
 for k in range(sc.frame_start,sc.frame_end+1):
  t=tm(k);i,loc,rot,lens,dist,stop=camera(t);o=cams[i]
  if i in prior:rot.make_compatible(prior[i])
  prior[i]=rot
  key(o,'location',k,loc);key(o,'rotation_quaternion',k,rot);key(o.data,'lens',k,lens)
  key(o.data.dof,'focus_distance',k,dist);key(o.data.dof,'aperture_fstop',k,stop)
  if hero:
   p,q=fly(t);q=q.copy()
   if 'hero' in prior:q.make_compatible(prior['hero'])
   prior['hero']=q;key(hero,'location',k,p);key(hero,'rotation_quaternion',k,q)
 return cams
def light(name,typ,p,at,color,energy,size=1,parent=None):
 l=b.data.lights.new(name,typ);l.energy=energy;l.color=color
 if typ=='AREA':l.shape='DISK';l.size=size
 if typ=='SUN':l.angle=size
 if typ=='POINT':l.shadow_soft_size=size
 o=obj(name,l,parent);o.location=p;o.rotation_euler=(V(at)-V(p)).to_track_quat('-Z','Y').to_euler();return o
def push(o,x,y,z,k):
 key(o,'location',k,(x,y,z))
def hide_outside(o,lo,hi):
 for k,state in [(fr(lo)-1,True),(fr(lo),False),(fr(hi)-1,False),(fr(hi),True)]:
  key(o,'hide_render',k,state)
def circle(p,r,n=80,plane='XZ'):
 axes=[('XYZ'.index(a)) for a in plane]
 res=[]
 for j in range(n):
  u=list(p);u[axes[0]]+=r*cos(2*pi*j/n);u[axes[1]]+=r*sin(2*pi*j/n);res.append(u)
 return res
