"""Ince belli. Model coordinates in millimetres, export in metres, +Z up."""
from pathlib import Path
from math import sin,cos,pi
import bpy
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0

def material(name,color,rough=.35,metal=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple((i/255)**2.2 for i in bytes.fromhex(color))+(1.,)
    m.metallic=metal;m.roughness=rough
    m.use_nodes=True
    bsdf=m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Base Color'].default_value=m.diffuse_color
        bsdf.inputs['Metallic'].default_value=metal
        bsdf.inputs['Roughness'].default_value=rough
    return m
ceramic=material('Porcelain','eee7d4',.22)
cobalt=material('Iznik','123e69',.18)
jade=material('Leaf','258682',.22)
coral=material('Tulip','bf3527',.28)
gild=material('Gilt','e8ac47',.21,.81)
glass=material('Glass','e7f3fa',.055)
tea=material('Tea','932f07',.12)
silver=material('Silver','d8cfc3',.147,.91)
black=material('Cut','564538',.37,.8)
groups={}
def obj(name,verts,faces,mat):
    me=bpy.data.meshes.new(name)
    me.from_pydata([(x*.001,y*.001,z*.001) for x,y,z in verts],[],faces)
    me.update()
    ob=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    for f in ob.data.polygons:f.use_smooth=True
    return ob
def lathe(name,profile,mat,n=128,ridges=0,depth=0):
    verts=[];faces=[]
    for k,(r,z) in enumerate(profile):
        for i in range(n):
            a=i*pi*2/n
            radius=r+depth*cos(a*ridges)
            verts.append((radius*cos(a),radius*sin(a),z))
            if k:
                h=(k-1)*n+i;l=(k-1)*n+(i+1)%n
                faces.append((h,l,l+n,h+n))
    return obj(name,verts,faces,mat)
def ring(name,r,z,w,h,mat,n=112):
    profile=[(r+w*cos(pi*i/5),z+h*sin(pi*i/5)) for i in range(11)]
    return lathe(name,profile,mat,n)
def spline(points,steps=4):
    out=[]
    for j,(p1,p2) in enumerate(zip(points,points[1:])):
        p0=points[max(0,j-1)];p3=points[min(len(points)-1,j+2)]
        for k in range(steps):
            t=k/steps;t2=t*t;t3=t2*t
            out.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3) for a,b,c,d in zip(p0,p1,p2,p3)))
    return out+[points[-1]]
# A real annular foot, rolled lip, and a much thicker base. Total glass height 101 mm.
outer=[(16,6.8),(19.1,6.8),(20.9,7.3),(21.25,8.45),(21.3,10.8),(22.4,12.9),(26.7,18.5),
 (28.2,25.4),(27.5,31.6),(23.3,43.7),(21.55,53.3),(21.3,58.5),(22.47,70.2),(25.35,82.2),(29.2,93.4),
 (32.4,101.1),(33.27,105.3),(33.3,107.2),(33.,107.82),(32.31,108.05),(31.6,107.93),(31.28,107.38)]
inner=[(31.24,105.6),(30.5,101.7),(27.34,94.1),(23.65,82.2),(20.64,70.2),(19.38,58.45),(19.74,53.3),
 (21.45,43.7),(25.43,31.6),(26.08,25.4),(24.8,19.2),(21.53,15.6),(18,14.2),(12,13.4),(.01,13.3)]
lathe('TulipGlass',[(.01,7.47),(12,7.3)]+spline(outer+inner,3),glass)
ring('Lip',32.34,107.75,.85,.41,glass)
ring('Lip_thread',33.26,105.01,.125,.33,gild)
ring('Foot',21.1,8.6,.34,.65,glass)
# Body of tea separate from the moving mirror and its curved meniscus.
profile=[(r-.29,z+.125) for r,z in reversed(inner[2:])]
lathe('Rize',spline(profile+[(27.82,95.55),(28.37,97),(28.31,97.7)],3),tea,112)
lathe('Meniscus',[(28.31,97.7),(27.94,97.15),(27.36,96.82),(26.,96.71),(24.,96.7)],tea,128)
# Hand-painted saucer. The top between 35 and 60 mm has a fixed slope.
shell=[(.02,3),(20,2.94),(25,2.6),(26,.71),(27.2,.35),(29,.48),(29.5,2.96),(32,3.35),
 (38,4.5),(54.9,9.61),(60.1,11.84),(61.6,13.4),(61.4,14.62),(60.27,15.22),(58.5,15.25),
 (35,7.44),(29,6.65),(19,6.55),(.02,6.55)]
lathe('Saucer',shell,ceramic,144)
ring('GoldEdge',60.42,15.21,1.01,.34,gild,144)
def slope(r):return 7.45+(r-35)*.3326
for j,(r,w,col) in enumerate([(55.5,1.26,cobalt),(53.64,.23,gild),(39.7,.39,cobalt),(38.4,.34,gild),(35.62,.64,cobalt)]):
    lathe('Brush_%d'%j,[(r+w,slope(r+w)+.055),(r-w,slope(r-w)+.055)],col,144)
def paint(name,poly,mat,arms=18,phase=0):
    verts=[];faces=[]
    for i in range(arms):
        h=len(verts)
        for r,dx in poly:
            a=2*pi*(i+phase)/arms+dx/r
            verts.append((r*cos(a),r*sin(a),slope(r)+.148))
        faces.append(tuple(range(h,len(verts))))
    return obj(name,verts,faces,mat)
paint('Bud',[(42.2,0),(43,-1.4),(45.2,-2.48),(48.7,-2.5),(52,-4.2),(49.7,-.86),(52.94,0),(49.7,.86),(52,4.2),(48.7,2.5),(45.2,2.48),(43,1.4)],coral)
paint('Calyx',[(41.6,-.08),(42.9,-3.8),(46.3,-5.45),(45,-3.63),(43.3,-2.61)],jade)
paint('Bough',[(42.3,.79),(49.6,6.17),(51.1,7.07),(47,6.71),(43.53,3.15)],cobalt)
paint('GoldSeed',[(42.2,0),(44.6,-1.16),(48.86,0),(44.6,1.16)],gild,18,.5)
# Flatware. Channel-section spoon with a dished bowl and a rolled, etched handle.
def stem(name,profile,mat,n=16):
    vertices=[];faces=[]
    for j,(z,x,y,rx,ry) in enumerate(profile):
        for i in range(n):
            a=2*pi*i/n
            vertices.append((x+rx*cos(a),y+ry*sin(a),z))
            if j:
                p=(j-1)*n+i;q=(j-1)*n+(i+1)%n
                faces.append((p,q,q+n,p+n))
    return obj(name,vertices,faces,mat)
head=stem('Spoon_Bowl',spline([(15.22,1,-3,.3,.5),(16.7,1.2,-2.8,1.12,5.15),(25,2.34,-2,1.26,9.6),(30,2.3,-1.36,.91,9.06),(38,1.58,1,.92,6.11),(44,-.2,3.44,.83,2.1)],3),silver,22)
for v in head.data.vertices:
    v.co.x-=.00196*(v.co.y/.009)**2
sections=[(41.2,0,3,.62,2.6),(46.2,-.3,4,.83,2.28),(51,-.53,6.12,.91,2.37),(79,-1.13,14.97,.87,2.6),
 (98,-2.26,21.92,.93,2.8),(111,-2.21,26.46,1.07,3.27),(125,-2.01,31.36,1.31,4.26),(135,-1.,35.09,1.34,5.41),
 (140,-.28,36.39,1.31,5.),(143,.04,37.1,1.03,3.11),(144.2,.08,37.44,.37,.07)]
stem('Spoon_Handle',spline(sections,4),silver,16)
for side in [-1,1]:
    stem('Spoon_Engraving',[(z,x+rx*.76,y+side*ry*.64,.093,.17) for z,x,y,rx,ry in spline(sections[3:],4)],gild,6)
for ob in bpy.context.scene.objects:
    if ob.name.startswith('Spoon'):
        for v in ob.data.vertices:
            v.co.z-=.015
        ob.location.z=.015
# Retain the source mesh and the game asset. No sample media.
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/models/Cay.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/tea.glb'),export_format='GLB',export_yup=True,export_normals=True,export_materials='EXPORT',export_animations=False)
print('Objects',len(bpy.context.scene.objects),'faces',sum(len(o.data.polygons) for o in bpy.context.scene.objects))
