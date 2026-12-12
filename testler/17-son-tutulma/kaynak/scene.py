# -*- coding: utf-8 -*-
"""SON TUTULMA   /   The court of the hollow sun
A six-second miniature made entirely at build time. Run as a script in Blender.
Distances are metres, poses use degrees, timing is on the 30 Hz picture clock.
"""
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)

import os
import math
import random
import wave
from math import pi, sin, cos, sqrt, radians as rad, atan2
from mathutils import Vector as V, Matrix, Euler
import numpy as np

HERE = os.path.dirname(os.path.realpath(__file__))
FPS = 30
LAST = 180
R = random.Random(416083)
C = bpy.context.scene
C.name = "Son Tutulma"
C.frame_start, C.frame_end, C.render.fps, C.render.fps_base = 1, LAST, FPS, 1.0
C.render.resolution_x, C.render.resolution_y, C.render.resolution_percentage = 1920, 1080, 100
C.render.pixel_aspect_x = C.render.pixel_aspect_y = 1
C.render.film_transparent = False

def opt(obj, key, val):
    if obj is not None and hasattr(obj, key):
        try:
            setattr(obj, key, val)
        except (ValueError, AttributeError, TypeError):
            pass

try:
    C.render.engine = 'BLENDER_EEVEE'
except TypeError:
    C.render.engine = 'BLENDER_EEVEE_NEXT'
ee = C.eevee
ee.taa_render_samples = 4
for k,v in (('taa_samples',4), ('use_shadows',True), ('use_raytracing',False),
            ('shadow_ray_count',1), ('shadow_step_count',3), ('shadow_pool_size','512'),
            ('use_volumetric_shadows',False), ('use_gtao',True), ('gtao_distance',2.0)):
    opt(ee,k,v)
opt(C.render, 'use_motion_blur', False)
opt(C.view_settings,'view_transform','AgX')
opt(C.view_settings,'look','AgX - Medium High Contrast')
C.view_settings.exposure = 0.15
C.world = bpy.data.worlds.new('Deep blue skylight')
C.world.use_nodes=True
bg = next(n for n in C.world.node_tree.nodes if n.type=='BACKGROUND')
bg.inputs[0].default_value = (.135,.215,.32,1)
bg.inputs[1].default_value = .48

def collection(name):
    co=bpy.data.collections.new(name)
    C.collection.children.link(co)
    return co

SKY=collection('01    Syzygy')
LAND=collection('02    Drowned procession road')
BODY=collection('03    The kneeling court')
HEAD=collection('04    Palace of six witnesses')
ARMS=collection('05    Hands of the mason')
HUM=collection('06    Last petitioner')
AIR=collection('07    Scree and ash')
CINE=collection('08    Photography')

def link(name, data=None, parent=None, p=(0,0,0), co=BODY):
    o=bpy.data.objects.new(name,data)
    co.objects.link(o)
    if parent is not None:
        o.parent=parent
    o.location=p
    if data is None:
        o.empty_display_type='PLAIN_AXES'
        o.empty_display_size=.45
    return o

def xyz(ax=0,ay=0,az=0):
    return Euler(tuple(map(rad,(ax,ay,az))),'XYZ')

def sat(x):
    return max(0.,min(1.,x))

def ease(a,b,x):
    t=sat((x-a)/(b-a))
    return t*t*(3.-2.*t)

def track(f,*pairs):
    for i in range(0,len(pairs)-2,2):
        if f<=pairs[i+2]:
            return pairs[i+1]+(pairs[i+3]-pairs[i+1])*ease(pairs[i],pairs[i+2],f)
    return pairs[-1]

def key(o,f,*paths):
    for path in paths:
        o.keyframe_insert(data_path=path,frame=f)

def pose(o, f, pos=None, rot=None, scale=None):
    if pos is not None:
        o.location=pos
        key(o,f,'location')
    if rot is not None:
        o.rotation_euler=xyz(*rot)
        key(o,f,'rotation_euler')
    if scale is not None:
        o.scale=(scale,)*3 if isinstance(scale,(float,int)) else scale
        key(o,f,'scale')

def transform(pos,ang):
    return Matrix.Translation(V(pos)) @ xyz(*ang).to_matrix().to_4x4()

# Material construction. All erosion is sampled in the object's rest coordinates.
def node(nt,kind):
    return nt.nodes.new('ShaderNode'+kind)

def plug(nt,port,val):
    if isinstance(val,bpy.types.NodeSocket):
        nt.links.new(val,port)
    else:
        port.default_value=val

def material(name):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nt=m.node_tree
    nt.nodes.clear()
    out=node(nt,'OutputMaterial')
    out.location=(950,0)
    return m,nt,out

def glow(name,col,power=1):
    m,nt,out=material(name)
    sh=node(nt,'Emission')
    sh.inputs[0].default_value=(*col,1)
    sh.inputs[1].default_value=power
    nt.links.new(sh.outputs[0],out.inputs[0])
    m.diffuse_color=(*[min(1,x) for x in col],1)
    return m

def noise(nt,vec,size,octaves=4,rough=.62):
    t=node(nt,'TexNoise')
    for k,v in [('Vector',vec),('Scale',size),('Detail',octaves),('Roughness',rough)]:
        plug(nt,t.inputs[k],v)
    return t.outputs['Fac']

def ramp(nt,fac,stops):
    r=node(nt,'ValToRGB')
    g=r.color_ramp
    g.elements.remove(g.elements[1])
    g.interpolation='EASE'
    for i,(p,c) in enumerate(stops):
        a=g.elements.new(p) if i else g.elements[0]
        a.position=p
        a.color=(*c,1)
    plug(nt,r.inputs[0],fac)
    return r.outputs['Color']

def mathn(nt,op,a,b=0):
    t=node(nt,'Math')
    t.operation=op
    plug(nt,t.inputs[0],a)
    plug(nt,t.inputs[1],b)
    return t.outputs[0]

def vecn(nt,op,a,b):
    t=node(nt,'VectorMath')
    t.operation=op
    plug(nt,t.inputs[0],a)
    plug(nt,t.inputs[1],b)
    return t.outputs['Value' if op in ('DISTANCE','DOT_PRODUCT') else 'Vector']

def mix(nt,fac,a,b,mode='MIX'):
    t=node(nt,'MixRGB')
    t.blend_type=mode
    for p,v in zip(t.inputs,(fac,a,b)):
        plug(nt,p,v)
    return t.outputs[0]

def stone(name,color,metal,rough,scale=1.,micro=.045,em=None):
    m,nt,out=material(name)
    p=node(nt,'BsdfPrincipled')
    p.location=(610,0)
    nt.links.new(p.outputs[0],out.inputs[0])
    m.diffuse_color=(*color,1)
    tex=node(nt,'TexCoord')
    tex.location=(-710,0)
    q=tex.outputs['Object']
    grain=noise(nt,q,scale,4)
    colors=ramp(nt,grain,[(.23,tuple(x*.25 for x in color)),(.54,color),
                          (.81,tuple(x*1.85 for x in color))])
    plug(nt,p.inputs['Base Color'],colors)
    plug(nt,p.inputs['Metallic'],metal)
    plug(nt,p.inputs['Roughness'],mathn(nt,'ADD',rough-.15,mathn(nt,'MULTIPLY',grain,.30)))
    if micro:
        b=node(nt,'Bump')
        b.location=(350,-360)
        b.inputs['Strength'].default_value=.32
        b.inputs['Distance'].default_value=micro
        plug(nt,b.inputs['Height'],noise(nt,q,scale*8,3))
        plug(nt,p.inputs['Normal'],b.outputs[0])
    if em:
        p.inputs['Emission Color'].default_value=(*em,1)
        p.inputs['Emission Strength'].default_value=1
    return m

glass=stone('Vitrite | polished fracture',(.033,.057,.079),.69,.205,.62,.018)
iron=stone('Blue meteoric iron',(.075,.112,.15),.65,.345,.95,.042)
slate=stone('Columnar basalt',(.043,.055,.069),.26,.5,1.7,.087)
pitch=stone('Cold joint',(.009,.012,.019),.4,.41,2,.023)
edge=stone('Broken silver edge',(.235,.274,.287),.78,.23,1.6,.019)
gold=stone('Weathered electrum',(.49,.255,.071),.79,.282,2.2,.041,(.032,.010,.001))
gilt=stone('Fire gilding',(.85,.49,.145),.73,.23,2,.016,(.11,.038,.003))
porcelain=stone('Calcined porcelain',(.43,.383,.26),.34,.31,1.5,.028)
cinder=glow('Sleeping embers',(1,.176,.022),2.9)
honey=glow('Sun inside the keys',(1,.4,.075),6.8)
white=glow('Porcelain arc',(1,.87,.64),17)
sunhot=glow('The sixth morning',(1,.94,.78),36)
velvet=stone('Cochineal velvet',(.40,.011,.009),.13,.56,4,.009,(.069,.001,.0004))
red=stone('Vermilion | sun-facing folds',(.72,.038,.008),.08,.46,5,.008,(.135,.006,.001))
maroon=stone('Funeral braid',(.111,.006,.009),.25,.45,3,.011)
road=stone('Tide-polished basalt',(.084,.105,.124),.42,.26,.65,.035)
mud=stone('Ash and silt',(.085,.077,.076),.12,.7,1.5,.08)
water=stone('Black water',(.047,.082,.09),.63,.145,.47,.008)
ruin=stone('Ruin | cooled lava',(.108,.115,.129),.21,.54,.87,.117)
mistrock=stone('Far escarpment',(.06,.083,.10),.05,.8,.2,0,(.10,.151,.176))
haze=stone('Last escarpment',(.04,.061,.074),.0,.94,.1,0,(.205,.263,.285))

# Batch each rigid or deformable part into one mesh. Wound sections, no booleans.
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
TAU=2*pi
class Geo:
    def __init__(self):
        self.v=[]
        self.f=[]
        self.codes=[]
        self.mats=[]
        self.smooth=[]
    def face(self,ids,mat,soft=False):
        if mat not in self.mats:
            self.mats.append(mat)
        self.f.append(tuple(ids))
        self.codes.append(self.mats.index(mat))
        self.smooth.append(soft)
    def obj(self,name,parent=None,pos=(0,0,0),co=BODY,bev=0):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f)
        for m in self.mats:
            mesh.materials.append(m)
        mesh.polygons.foreach_set('material_index',np.asarray(self.codes,dtype=np.int32))
        if any(self.smooth):
            mesh.polygons.foreach_set('use_smooth',np.asarray(self.smooth,dtype=np.bool_))
        mesh.update()
        ob=link(name,mesh,parent,pos,co)
        if bev>0:
            md=ob.modifiers.new('Light-catching arris','BEVEL')
            md.width=bev
            md.segments=1
            md.limit_method='ANGLE'
            md.angle_limit=.59
            opt(md,'harden_normals',True)
        return ob
    def join(self,a,b,n,m,soft=False):
        for j in range(n):
            k=(j+1)%n
            self.face((a+j,a+k,b+k,b+j),m[j%len(m)] if isinstance(m,(tuple,list)) else m,soft)
    def shell(self,points,sides,m,cap=True,soft=False):
        start=len(self.v)
        for i,row in enumerate(points):
            a=len(self.v)
            self.v.extend(row)
            if i:
                self.join(a-sides,a,sides,m,soft)
        if cap:
            c=m[0] if isinstance(m,(tuple,list)) else m
            self.face(range(start+sides-1,start-1,-1),c)
            self.face(range(len(self.v)-sides,len(self.v)),c)
    def loft(self,sections,m,n=12,phase=0,soft=False):
        # rows of (height, x radius, y radius, optional offsets x,y)
        rows=[]
        for row in sections:
            z,w,d,*shift=row
            x,y=shift if shift else (0,0)
            rows.append([(x+w*cos(TAU*i/n+phase),y+d*sin(TAU*i/n+phase),z) for i in range(n)])
        self.shell(rows,n,m,True,soft)
    def tube(self,path,radii,m,n=7,ref=None,soft=False):
        path=[V(p) for p in path]
        if isinstance(radii,(float,int)):
            radii=[radii]*len(path)
        if len(path)!=len(radii):
            raise ValueError('Section count differs from path length')
        rings=[]
        u=ref
        for i,p in enumerate(path):
            t=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
            if u is None or abs(u.dot(t))>.998:
                u=X if abs(t.x)<.91 else Y
            u=(u-t*u.dot(t)).normalized()
            v=t.cross(u)
            r=radii[i]
            w,d=r if isinstance(r,(tuple,list)) else (r,r)
            rings.append([p+u*(cos(TAU*j/n)*w)+v*(sin(TAU*j/n)*d) for j in range(n)])
        self.shell(rings,n,m,True,soft)
    def bar(self,a,b,w,m,n=8,end=None):
        self.tube([a,b],[w,w if end is None else end],m,n)
    def orb(self,p,r,m,n=10,k=6,soft=False):
        x,y,z=p
        w,d,h=r if isinstance(r,(tuple,list)) else (r,r,r)
        rows=[]
        for j in range(k+1):
            a=pi*(j/k-.5)
            t=max(.012,cos(a))
            rows.append((z+h*sin(a),w*t,d*t,x,y))
        self.loft(rows,m,n,0,soft)
    def ring(self,p,r,w,m,plane='XZ',n=48,sides=6,a=0,b=TAU,aspect=1):
        u,v={'XZ':(X,Z),'XY':(X,Y),'YZ':(Y,Z)}[plane]
        self.tube([V(p)+r*(cos(t)*u+sin(t)*v*aspect) for t in
                   [a+(b-a)*j/n for j in range(n+1)]],w,m,sides,soft=True)
    def plate(self,outline,front,back,m,rim=None,inset=.0,cut=.0):
        # A custom bevel on a convex polygon facing the lens, in the XZ plane.
        pts=list(outline)
        if sum(x*b-z*a for (x,z),(a,b) in zip(pts,pts[1:]+pts[:1]))<0:
            pts.reverse()
        n=len(pts)
        sx=sum(x for x,z in pts)/n
        sz=sum(z for x,z in pts)/n
        start=len(self.v)
        if inset:
            self.v.extend([(x+(sx-x)*inset,front-cut,z+(sz-z)*inset) for x,z in pts])
        k=len(self.v)
        self.v.extend([(x,front,z) for x,z in pts])
        self.v.extend([(x,back,z) for x,z in pts])
        self.face(range(start,start+n),m)
        self.face(range(k+2*n-1,k+n-1,-1),m)
        for j in range(n):
            l=(j+1)%n
            if inset:
                self.face((start+l,start+j,k+j,k+l),rim or m)
            self.face((k+l,k+j,k+n+j,k+n+l),rim or m)
    def rock(self,p,r,m,n=6):
        w,d,h=r
        a=R.random()*TAU
        x,y,z=p
        points=[]
        radii=[R.uniform(.68,1.25) for j in range(n)]
        for i,(t,s) in enumerate(((-.8,.63),(0,1),(.83,.54))):
            row=[]
            for j,rr in enumerate(radii):
                th=a+TAU*j/n+.19*i
                row.append((x+w*(cos(th)*rr*s+.15*t),y+d*sin(th)*rr*s,z+h*(t+R.uniform(-.22,.22))))
            points.append(row)
        self.shell(points,n,m)

def lance(g,x,y,z,w,h,m,tip=0):
    g.plate([(x-w,z+h*.18),(x-w*.68,z+h*.70),(x+tip,z+h),
             (x+w*.68,z+h*.70),(x+w,z+h*.18),(x,z)],y,y+w*.68,m,gold,.18,w*.21)

def arch(x,y,z,w,h):
    return [(x+u*w,y,z+v*h) for u,v in ((-1,0),(-1,.55),(-.95,.68),(-.78,.795),
            (-.47,.891),(0,1),(.47,.891),(.78,.795),(.95,.68),(1,.55),(1,0))]

def lancet(g,x,y,z,w,h,light,trim=gold):
    path=arch(x,y,z,w,h)
    g.plate([(p[0],p[2]) for p in path],y,y+.12*w,light)
    g.tube(path,.108*w,trim,6)
    g.bar((x-w,y,z),(x+w,y,z),w*.12,trim,5)
    g.bar((x,y-.05*w,z),(x,y-.05*w,z+h*.96),.071*w,trim,5)
    for s in (-1,1):
        g.bar((x,y-.04*w,z+.49*h),(x+s*.87*w,y-.05*w,z+.7*h),.058*w,trim,5)

def tower(g,x,y,z,w,h,lit=True,rich=True):
    def section(t,r):
        return (z+h*t,w*r,w*r,x,y)
    g.loft([section(t,r) for t,r in ((0,1.31),(.13,1.06),(.53,.87),(.57,1.02),
            (.61,.79),(.73,.6),(.81,.37),(1,.018))],(glass,iron,glass,slate),8,pi/8)
    for t,r in ((.13,1.09),(.55,1.06),(.61,.89),(.79,.48)):
        g.loft([section(t,r),section(t+.015,r)],gold,8,pi/8)
    if rich:
        for s in (-1,1):
            a=x+s*.82*w
            g.tube([(x+s*1.27*w,y-.48*w,z),(a,y-.48*w,z+h*.45),(a,y-.48*w,z+h*.69)],
                    [.21*w,.118*w,.008*w],iron,5)
        lancet(g,x,y-w*.98,z+.22*h,w*.38,.295*h,cinder if lit else pitch)
        g.bar((x,y,z+h*.91),(x,y,z+h*1.045),w*.086,gilt,6,.008)
    elif lit:
        g.bar((x,y-w,z+h*.29),(x,y-w,z+h*.49),w*.085,honey,4)

def chain(g,a,b,sag,n=16,w=.07):
    a,b=V(a),V(b)
    p=[a.lerp(b,t/n)-Z*(sag*4*(t/n)*(1-t/n)) for t in range(n+1)]
    g.tube(p,w,gold,6)
    for j in range(1,n,2):
        g.orb(p[j],w*1.81,gilt,6,3)
    return p[n//2]

def drop(g,p,l,w):
    v=V(p)
    g.bar(v,v-Z*(l*.52),w*.14,gilt,6)
    g.tube([v-Z*(l*t) for t in (.38,.62,.71,1)],[w*.19,w,w*.71,.005],(gold,iron,gilt),6)
    g.orb(v-Z*l*.66-Y*w,(w*.29,w*.26,w*.39),honey,6,4)

# Eclipse and copper cirrus, evaluated with the ray direction for true infinity.
# Only the inner limb is clean. The corona has a separate angular turbulence field.
def heavens():
    m,nt,out=material('Annularity | high ash')
    ray=vecn(nt,'MULTIPLY',node(nt,'NewGeometry').outputs['Incoming'],(-1,-1,-1))
    split=node(nt,'SeparateXYZ')
    plug(nt,split.inputs[0],ray)
    alt=split.outputs[2]
    sun=tuple(V((.038,1,.527)).normalized())
    delta=vecn(nt,'SUBTRACT',ray,sun)
    radius=vecn(nt,'DISTANCE',ray,sun)
    unit=node(nt,'VectorMath')
    unit.operation='NORMALIZE'
    plug(nt,unit.inputs[0],delta)
    def mul(a,b): return mathn(nt,'MULTIPLY',a,b)
    def add(a,b): return mathn(nt,'ADD',a,b)
    rays=noise(nt,unit.outputs[0],14,5,.65)
    jet=noise(nt,unit.outputs[0],72,2)
    flow=vecn(nt,'MULTIPLY',ray,(2.9,3.9,10.2))
    bank=noise(nt,flow,1.66,6,.65)
    mist=noise(nt,flow,4.1,4,.67)
    cloudy=add(mul(bank,.79),mul(mist,.21))
    sky=ramp(nt,add(alt,mul(bank,.22)),[
        (.0,(.32,.38,.41)),(.161,(1.21,.91,.56)),(.26,(.5,.586,.57)),
        (.48,(.106,.214,.269)),(.79,(.02,.053,.095)),(1,(.009,.016,.042))])
    clouds=ramp(nt,cloudy,[(.22,(.06,.088,.115)),(.4,(.32,.413,.45)),(.51,(.71,.79,.82)),
                          (.59,(1.32,1.31,1.17)),(.715,(2.27,1.92,1.41))])
    sky=mix(nt,.88,sky,clouds,'MULTIPLY')
    radius2=add(radius,add(mul(add(rays,-.5),.074),mul(add(jet,-.5),.032)))
    corona=ramp(nt,radius2,[(0,(3.5,1.94,.55)),(.117,(5.1,2.41,.75)),
        (.146,(2.43,1.05,.26)),(.18,(1.28,.53,.144)),(.257,(.49,.186,.049)),
        (.44,(.119,.051,.021)),(.67,(0,0,0))])
    sky=mix(nt,add(.09,mul(cloudy,1.36)),sky,corona,'ADD')
    edgeglow=ramp(nt,radius,[(0,(0,0,0)),(.126,(.34,.102,.024)),
        (.1345,(3.9,1.52,.286)),(.136,(31,22,9)),(.1385,(16,8,2)),
        (.141,(3.3,1.25,.28)),(.154,(0,0,0))])
    disk=ramp(nt,radius,[(0,(.004,.007,.014)),(.084,(.014,.021,.031)),
              (.12,(.056,.043,.042)),(.136,(.18,.082,.032))])
    disk_mask=mathn(nt,'MINIMUM',1.,mathn(nt,'MAXIMUM',0.,mul(add(radius,-.1365),1500)))
    sky=mix(nt,disk_mask,disk,sky)
    sky=mix(nt,1.,sky,edgeglow,'ADD')
    sh=node(nt,'Emission')
    plug(nt,sh.inputs[0],sky)
    nt.links.new(sh.outputs[0],out.inputs[0])
    g=Geo()
    g.orb((0,0,0),650,m,48,26,True)
    sphere=g.obj('The captive star',co=SKY)
    opt(sphere,'visible_shadow',False)
    opt(m,'use_transparent_shadow',False)
heavens()

def landscape():
    for j,(r,mu) in enumerate(((265,haze),(162,mistrock),(104,ruin))):
        g=Geo()
        for i in range(94):
            ang=-1.57+i*.034+R.uniform(-.023,.023)
            rr=r+R.uniform(-r*.07,r*.07)
            x,y=rr*sin(ang),rr*cos(ang)-42
            w=r*R.uniform(.025,.084)
            h=rr*(.038+.084*(sin(ang*7+j*2)**2)+.072*abs(ang))*R.uniform(.52,1.29)
            if j==2:
                h*=.68
            g.rock((x,y,-1),(w,w*.83,h),mu,8)
            for k in range(3):
                u=x+R.uniform(-w,w)
                top=R.uniform(.4,1.3)*h
                g.tube([(u,y,-4),(u+w*.13,y,top*.8),(u+w*.15,y,top)],
                       [w*.21,w*.12,.15*w],mu,5)
        g.obj('Petrified choir %d'%j,co=LAND)
    g=Geo()
    g.plate([(-180,-4),(180,-4),(180,-.46),(-180,-.46)],-123,182,mud)
    g.plate([(-102,-.43),(102,-.43),(102,-.24),(-102,-.24)],-98,104,water)
    for i in range(-8,9):
        for j in range(33):
            w=2.13
            x=i*4.34
            y=-89+j*3.71
            if abs(i)>2 and R.random()<.31: continue
            d=1.81-R.random()*.05
            z=R.uniform(-.069,.02)-max(0,abs(i)-2)*.027
            a=R.uniform(.05,.41)
            ring=[(x+u,y+v,z+R.uniform(-.02,.02)) for u,v in
                  ((-w+a,-d),(w-.12,-d),(w,-d+.18),(w,d-a),(w-a,d),(-w,d),(-w,-d+a))]
            g.shell([[(xx,yy,-.59) for xx,yy,_ in ring],ring],len(ring),
                    road if abs(i)<3 or R.random()<.44 else ruin)
    for s in (-1,1):
        for x,w in ((2.12,.037),(6.37,.07),(6.61,.038),(10.8,.11)):
            g.bar((s*x,-87,.027),(s*x,8,.027),w,gold,6)
    for r,w in ((17,.126),(17.54,.046),(29.8,.087),(31.4,.051),(32,.119),(34.8,.049),
                (35.2,.085),(44,.05),(45,.09),(58,.07)):
        g.ring((0,0,.028),r,w,gold,'XY',180,6,pi,TAU)
    for j in range(128):
        t=TAU*j/128
        v=V((cos(t),sin(t),0))
        g.bar(v*32+Z*.025,v*(33.6 if j%4==0 else 32.58)+Z*.025,.055,gold,5)
    g.obj('The drowned meridian',co=LAND)
    g=Geo()
    for i in range(1460):
        x,y=R.uniform(-39,39),R.uniform(-69,22)
        if abs(x)<7.2 and R.random()<.88: continue
        w=.024+R.random()**4*(.18 if abs(x)<8.2 else (.55 if abs(x)<16 else 1.45))
        g.rock((x,y,-.06),(w,w*R.uniform(.45,1.79),w*R.uniform(.43,1.38)),R.choice([mud,slate,ruin]),5)
    g.obj('Fragments of the pavement',co=LAND)
    for s in (-1,1):
        g=Geo()
        for i in range(10):
            x=s*(31+R.uniform(-2,2))
            y=-37+i*8.8
            h=R.uniform(4,16)
            if i in (0,1): h=R.uniform(2,6)
            g.tube([(x,y,-1),(x,y,.7),(x,y,1.2),(x,y,h)],
                   [2.5,2.48,1.53,1.36],(ruin,slate,ruin),9)
            for k in range(6):
                a=k*pi/3
                u,v=x+1.4*cos(a),y+1.4*sin(a)
                g.bar((u,v,.5),(u,v,h+R.uniform(-1,2)),.32,ruin,6,.24)
            if i in (2,5,7,9):
                tower(g,x,y,h-.6,1.68,8+i*.41,False)
                g.tube(arch(x+s*6,y,h*.49,5.96,h),.56,ruin,6)
            if i%3==1:
                chain(g,(x,y,h*.75),(s*31,y+8.8,4),2.8,21,.113)
        for i in range(17):
            x=s*(12.58+.082*i)
            y=-68+i*4.5
            h=R.uniform(.33,1.25)
            if i%4==0: h+=1.16
            g.loft([(-.32,1.04,.95,x,y),(.31,.9,.91,x,y),(h,.58,.58,x,y)],ruin,8)
            if i%4==0:
                g.ring((x,y,h),.65,.086,gold,'XY',18)
                g.orb((x,y,h+.1),(.38,.38,.12),honey,10,4)
        g.obj('Broken aqueduct',co=LAND)
landscape()

# Articulated torso. The head keeps its own horizon while the neck uncoils.
hips=link('01 / Sacrum')
lumbar=link('02 / Six seals',parent=hips)
chest=link('03 / Cathedral nave',parent=lumbar,p=(0,0,6))
head=link('04 / Vault',parent=chest,p=(0,-2.65,13.9),co=HEAD)
sides=(-1,1)

def fracture(g,a,b,width,mat,depth=2):
    a,b=V(a),V(b)
    def crack(p,q,mag,level):
        if level==0:
            return [p,q]
        mid=p.lerp(q,R.uniform(.35,.65))
        mid.x+=R.uniform(-mag,mag)
        mid.z+=R.uniform(-mag*.56,mag*.56)
        return crack(p,mid,mag*.52,level-1)[:-1]+crack(mid,q,mag*.52,level-1)
    pts=crack(a,b,(b-a).length*.092,3)
    g.tube(pts,[width*R.uniform(.54,1.34)*(1-.78*i/8) for i in range(9)],mat,5)
    if depth>0:
        for i in (3,6):
            v=(b-a)*R.uniform(.22,.44)
            v.x+=R.choice([-1,1])*(b-a).length*.18
            v.y=0
            fracture(g,pts[i],pts[i]+v,width*.54,mat,depth-1)

def astrolabe(g,p,r,inner=True):
    x,y,z=p
    for j,(k,w,m) in enumerate(((1.,.056,gold),(.89,.016,gilt),(.72,.038,edge),(.38,.028,gilt))):
        g.ring((x,y-.038*r*j,z),r*k,w*r,m,'XZ',48,6)
    for i in range(24):
        a=i*TAU/24
        u=V((cos(a),0,sin(a)))
        q=V(p)-Y*(r*.047)
        g.bar(q+u*(r*.93),q+u*(r*(1.19 if i%6==0 else 1.044)),r*.032,gilt,5,r*.011)
        if i%3==0:
            g.bar(q+u*(r*.38),q+u*(r*.72),r*.032,gold,5)
    if inner:
        g.orb((x,y-.12*r,z),(.31*r,.18*r,.31*r),glass,16,9)
        g.ring((x,y-.24*r,z),r*.27,.023*r,honey,'XZ',32,5)

def make_face():
    g=Geo()
    g.loft([(-5.63,1.04,1.4,0,-1.73),(-3.62,3.24,2.5,0,-.94),
            (-1.48,4.85,3.35,0,-.08),(1.94,5.22,3.43),(4.3,4.62,3.18),
            (5.61,3.43,2.61),(6.61,1.33,1.64)],(pitch,slate,glass,pitch),16)
    # A single long, faceted keystone, with a lipped central ridge.
    g.plate([(0,-6.66),(-.68,-4.25),(-.57,.51),(-1.11,3.48),(0,5.63),
             (1.11,3.48),(.57,.51),(.68,-4.25)],-4.77,-2.62,glass,gold,.16,.24)
    g.tube([(0,-5.05,-6.32),(0,-5.38,-2.38),(0,-5.14,1.28),(0,-5.01,4.41)],
           [.021,.27,.11,.028],(gold,edge,iron),5)
    lance(g,0,-5.32,-3.16,.19,3.34,gilt)
    astrolabe(g,(0,-5.17,3.72),1.016)
    g.obj('The long countenance',head,co=HEAD)
    for s in sides:
        pivot=link('Temple',parent=head,p=(0,-4.52,0),co=HEAD)
        pivot.rotation_euler.z=rad(s*13.4)
        g=Geo()
        def mirror(points): return [(s*x,z) for x,z in points]
        g.plate(mirror([(.33,-5.58),(1.38,-5.94),(3.38,-3.18),(5.39,-.12),
                        (5.35,4.6),(3.65,5.58),(.28,4.68)]),.01,1.95,pitch,iron,.055,.08)
        for j in range(3):
            x=s*(1.36+1.47*j)
            z=-.49+.67*j
            w=.59-.066*j
            h=3.18-.34*j
            path=arch(x,-.41,z,w,h)
            g.plate([(u,t) for u,v,t in path],-.39,-.022,pitch)
            for q,b,ma in ((.99,.092,gilt),(1.24,.125,iron),(1.42,.041,gold)):
                g.tube(arch(x,-.51,z-.09,w*q,h*(.87+.13*q)),b,ma,7)
            for k in sides:
                a=x+w*k*1.14
                g.bar((a,-.52,z-.24),(a,-.52,z+h*.57),.102,gold,8)
                for zz in (z-.12,z+h*.54):
                    g.bar((a,-.52,zz),(a,-.52,zz+.103),.157,gilt,8)
            g.tube([(x-w,-.54,z+.14),(x,-.55,z-.21),(x+w,-.54,z+.14)],.105,edge,6)
            # Each witness has a luminous lancet, a black spindle and two solid hinged doors.
            iris=Geo()
            ip=arch(0,-.028,0,w*.94,h*.958)
            iris.plate([(a,c) for a,_,c in ip],-.027,0,white)
            iris.orb((0,-.105,h*.42),(w*.86,.085,h*.265),sunhot,14,8)
            iris.plate([(0,h*.095),(-w*.236,h*.406),(0,h*.771),(w*.236,h*.406)],
                       -.218,-.174,pitch,gold,.052,.01)
            iris.orb((w*.24,-.241,h*.52),.074,sunhot,7,4)
            ob=iris.obj('Witness %d | slit'%(j+1),pivot,(x,-.423,z),HEAD)
            when=25+(2-j)*10+(2 if s==1 else 0)
            for f,val in ((1,.003),(when,.014),(when+5,.21),(when+9,.19),
                          (when+17,1.0),(when+26,.92),(101,.96),(119,1),(149,.87),(180,.94)):
                pose(ob,f,scale=(val,1,1))
            for k in sides:
                lid=Geo()
                outline=[(k*(u-1)*w,v*h) for u,v in ((0,0),(1,0),(1,.53),
                         (.95,.68),(.78,.795),(.47,.89),(0,1))]
                lid.plate(outline,-.015,.07,glass,gold,.092,.036)
                lid.bar((-k*w,-.055,0),(-k*w,-.055,h*.94),.041,gold,5)
                leaf=lid.obj('Shutter',pivot,(x+k*w,-.7,z),HEAD)
                for f,ang in ((1,0),(when,0),(when+5,28),(when+9,23),
                              (when+18,103),(when+25,88),(when+33,94),(180,94)):
                    pose(leaf,f,rot=(0,0,k*ang))
            # Steep roof above each eye, and an overlapping mandibular blade below.
            g.plate(mirror([(abs(x)-.82,z+h*.76),(abs(x),z+h*1.13),(abs(x)+.84,z+h*.82),
                         (abs(x)+.59,5.01+.37*j),(abs(x)-.63,5.23+.37*j)]),
                    -.32,.17,iron,edge,.14,.19)
            u=abs(x)
            g.plate(mirror([(u-.71,z-.09),(u+.77,z+.34),(u+.54,z-1.62),
                            (u-.49,-6.32+1.19*j),(u-.85,-2.95+.73*j)]),
                    -.45,.7,glass,iron,.105,.228)
            g.bar((s*(u+.56),-.72,z-.28),(s*(u-.49),-.74,-6.15+1.19*j),.069,gold,5,.016)
            g.orb((x,-.718,z-.59),(.127,.09,.159),gilt,8,5)
            cracks=Geo()
            fracture(cracks,(x,-.767,z-.87),(s*(u-.49),-.767,-5.95+1.19*j),.059 if j!=1 else .091,white,2)
            co=cracks.obj('White fault',pivot,co=HEAD)
            # Light travels down the mask, with no Python callbacks on playback.
            pivotz=z-.87
            for v in co.data.vertices:
                v.co.z-=pivotz
                v.co.x-=x
            co.location.z=pivotz
            co.location.x=x
            for f,k in ((1,.001),(when+7,.003),(when+19,.56),(when+26,.73),(93,.75),(115,1.0)):
                pose(co,f,scale=(min(1,k*1.85),1,k))
            tower(g,x,.37,4.21+.19*j,.802,5.45-j*.746,j!=1)
        g.obj('Apse | cheek and arcade',pivot,co=HEAD)
        g=Geo()
        # Suspended bell weights. The hinge stays under the temple through the bow.
        g.ring((0,0,-.4),.585,.119,gold,'XZ',28)
        for t in range(6):
            g.ring((0,0,-1.14-.497*t),.184,.056,gilt,'XZ' if t%2 else 'YZ',14,5,aspect=1.66)
        drop(g,(0,0,-3.76),2.396,.496)
        bell=g.obj('The mute bell',head,(s*5.21,-1.76,-.5),HEAD)
        for f in range(1,LAST+1,3):
            pose(bell,f,rot=(-17+15*ease(20,66,f)-16*ease(113,145,f)+7*sin(f*.147+s)*ease(28,88,f),
                              s*(5.7*sin(.125*f+1.3)+6),0))
make_face()

def diadem():
    g=Geo()
    for j in range(15):
        a=pi*j/14
        x,y=5.22*cos(a),3.4*sin(a)
        h=5.45+1.23*cos(j*pi*.5)+1.7*sin(a)
        tower(g,x,y,2.19,.8,h,j%2==0,False)
    for r,z,w in ((5.17,2.72,.32),(5.23,3.49,.122),(4.98,4.17,.1)):
        g.ring((0,0,z),r,w,gold,'XY',56,7,aspect=.768)
    # The open belfry and a chained, empty solar instrument at its summit.
    for j,(w,h,d,m) in enumerate(((2.46,9.7,.422,iron),(2.02,9.21,.146,gilt),(1.71,8.84,.087,gold))):
        g.tube(arch(0,-1.72,4.97,w,h),d,m,8)
    for s in sides:
        tower(g,s*2.54,-1.53,5.43,.63,6.84,True)
        g.tube([(s*4.3,-.62,5.4),(s*3.1,-.62,9.44),(s*.06,-1.63,14.67)],
               [.62,.26,.011],(gold,iron),7)
        g.bar((s*.84,-1.76,12.04),(s*.11,-1.76,14),.053,gilt)
    astrolabe(g,(0,-1.87,10.89),1.42,False)
    drop(g,(0,-1.88,11.33),1.46,.28)
    tower(g,0,-3.07,4.16,1.12,5.28,True)
    g.obj('The crown was a city',head,co=HEAD)
    for s in sides:
        g=Geo()
        # Flying buttresses curl up in two sweeps. A row of shrines bridges the gap.
        def curve(t):
            return V((s*(4.26+7.91*t+.82*sin(t*pi)),.38+1.46*t,1.02+2.4*t+9.66*t**3))
        path=[curve(i/16) for i in range(17)]
        g.tube(path,[(1.23*(1-t/16)**.72+.013,1.38*(1-t/16)+.026) for t in range(17)],
               (glass,iron,glass,gold,glass,slate),10,ref=Z)
        g.tube([p-Y*(1.22*(1-i/16)+.038) for i,p in enumerate(path)],.081,gilt,6)
        path2=[curve(i/16)+Z*(sin(i*pi/16)*2.15) for i in range(17)]
        g.tube(path2,[.42*(1-i/16)+.02 for i in range(17)],gold,7)
        for j in range(1,9):
            t=.088+j*.094
            a=curve(t)
            b=a+Z*(2.15*sin(pi*t))
            g.bar(a,b,.25*(1-t)+.067,iron,6)
            if j%2==0:
                tower(g,b.x,b.y,b.z-.89,.486,3.64-.17*j,True,False)
        for j in range(4):
            a=curve(.45+j*.113)
            g.tube([a,a+V((s*1.31,0,.774)),a+V((s*(3.1-j*.28),.5,2.9+j*.54))],
                   [.61,.31,.013],(iron,gold,glass),6)
        p=chain(g,curve(.805),V((s*5.1,-1.,5.37)),3.76,26,.067)
        drop(g,p,1.7,.283)
        for j in range(4):
            p=curve(.32+j*.128)
            drop(g,p-Z*.72,1.43+.32*j,.192)
        ob=g.obj('Cantilevered sanctuary',head,co=HEAD)
        for f,a in ((1,10),(34,11),(61,7),(82,-2),(98,-.6),(125,-6),(143,1),(156,-2),(180,-1)):
            pose(ob,f,rot=(0,s*a,0))
diadem()

# Relative-key sampling for wind and particle islands. Only two neighbouring
# samples contribute at any time, and the original mesh holds the bind pose.
def morph(obj,samples,func):
    obj.shape_key_add(name='Rest',from_mix=False)
    for j,f in enumerate(samples):
        dst=obj.shape_key_add(name='t%03d'%f,from_mix=False)
        dst.data.foreach_set('co',np.asarray(func(f),dtype=np.float32).reshape(-1))
        for k in range(max(j-1,0),min(j+2,len(samples))):
            dst.value=1. if k==j else 0.
            dst.keyframe_insert(data_path='value',frame=samples[k])
        dst.value=0
    action=obj.data.shape_keys.animation_data.action
    if hasattr(action,'layers'):
        for layer in action.layers:
            for strip in layer.strips:
                for bag in getattr(strip,'channelbags',()):
                    for fc in bag.fcurves:
                        for pt in fc.keyframe_points:
                            pt.interpolation='LINEAR'

def pennant(name,parent,origin,length,width,lean,small=False,phase=0):
    cols,rows=(26,28) if small else (12,20)
    def state(f):
        dots=[]
        beat=ease(78,115,f)*(1-ease(126,172,f))
        gust=.5+.5*sin(f*.127+phase)
        for j in range(rows+1):
            t=j/rows
            for i in range(cols+1):
                v=2*i/cols-1
                a=phase+v*6-t*4+f*.108
                if small:
                    x=v*width*(.37+1.04*t)+t**1.6*(lean+.29*gust+.48*beat)+.085*sin(a)*t
                    y=-.125-t*(.3+beat*.35)+(.042+.076*t)*sin(a+v*5)
                    z=-t*length+.12*abs(v)*t+.045*t*sin(2.6*a)+(.069+.165*beat)*t*t*(1+v)
                else:
                    x=v*width*(1-.21*t)+lean*t+t*t*(.68*sin(f*.092+phase)+beat*1.56)
                    y=-t*.66+(.12+.15*t)*sin(a+v*3)+.49*t*sin(phase-.096*f+7*t)
                    z=-length*t+t*(1.07*abs(v)+.235*sin(2.65*a)+t*beat*.36)
                dots.append((x,y,z))
        return dots
    g=Geo()
    g.v=state(1)
    for j in range(rows):
        for i in range(cols):
            a=j*(cols+1)+i
            if j==rows-1 and i%5==0 and not small: continue
            mat=red if small else maroon
            if i in (0,cols-1) or j==rows-3:
                mat=gold
            elif i in (2,cols-3) or j==rows-2:
                mat=velvet
            g.face((a,a+cols+1,a+cols+2,a+1),mat,True)
    o=g.obj(name,parent,origin,HUM if small else BODY)
    morph(o,list(range(1,180,6))+[180],state)
    return o

def trunk():
    g=Geo()
    g.loft([(-3.7,1.64,1.78),(-1.78,4.91,3.15),(.41,5.73,3.37),(2.32,3.67,2.96)],
           (pitch,slate,glass,iron),14)
    for z in (.34,1.09,1.61):
        g.ring((0,0,z),5.26-z*.42,.19,gold,'XY',38,7,aspect=.634)
    for s in sides:
        for i in range(3):
            u=2.4+i*1.19
            g.plate([(s*x,z) for x,z in ((u-1.34,1.32),(u+.48,1.58),(u+1.91,-1.24),
                     (u+.25,-5.64+i*.57),(u-.97,-2.12))],-3.01+.2*i,-.89,
                    glass if i%2 else iron,gold,.104,.4)
    astrolabe(g,(0,-3.51,.05),1.39)
    g.obj('Cincture of the sun',hips)
    for i in range(3):
        pennant('Votive cloth',hips,((i-1)*1.53,-3.25,-.44),8.24-abs(i-1)*2.07,
                1.04,(i-1)*1.09,False,i*1.4)
    g=Geo()
    g.loft([(-.78,3.48,2.64),(3,3.16,2.67),(7.4,4.36,2.82)],pitch,14)
    for j in range(6):
        w=3.42+.041*(j-1)**2
        z=.45+j*1.14
        g.loft([(z,w,2.61),(z+.09,w+.18,2.84),(z+.88,w+.26,2.98)],(glass,iron,glass),14)
        g.ring((0,0,z+.82),w+.21,.085,gold,'XY',26,5,aspect=2.94/(w+.21))
        g.plate([(-1.3,z+.73),(0,z-.46),(1.3,z+.73),(0,z+1.38)],-3.22,-1.2,iron,edge,.17,.25)
    g.obj('Coursework | abdomen',lumbar)
    g=Geo()
    g.loft([(-1.6,3.42,2.66),(2.2,5.83,3.57),(6.53,9.16,4.74),
            (8.86,10.53,4.41),(10.06,6.6,3.29),(11.18,3.68,2.64)],(slate,pitch,iron,pitch),20)
    g.tube([(0,0,8),(0,-1.5,11.9),(0,-2.57,14.3)],[3.74,3.02,2.45],pitch,12)
    for s in sides:
        for i in range(5):
            z=.53+1.47*i
            width=5.49+i*1.18
            path=[(s*.63,-4.61,z-.63),(s*3.25,-4.13,z+.36),
                  (s*width*.82,-3.49,z+1.92),(s*width,-1.78,z+3.26),(s*width,.59,z+3.96)]
            g.tube(path,[(.45,.36),(1.04,.59),(.93,.73),(.73,.61),(.11,.26)],
                   (glass,iron,glass,edge,slate,glass),8,Z)
            g.tube([V(p)+V((0,-.57,-.3)) for p in path],[.08,.16,.14,.09,.036],gold,6)
            g.tube([V(p)+V((0,-.52,.21)) for p in path],.042,cinder if i%2 else gold,5)
        for j in range(3):
            p=chain(g,(s*(2.3+j*.13),-4.93,7.22-j*.27),
                    (s*(9.2+j*.31),-3.13,9.73+j*.29),2.03+j*.7,25,.078)
            drop(g,p,1.01+.45*j,.196)
    g.orb((0,-4.25,5.69),(2.97,.98,3.28),pitch,16,10)
    astrolabe(g,(0,-5.19,5.69),2.63)
    for s in sides:
        g.ring((0,-5.54,5.69),1.87,.123,honey,'XZ',28,6,
               .24 if s==1 else pi+.24,pi-.24 if s==1 else TAU-.24)
    lance(g,0,-5.59,-.78,.594,4.47,glass)
    g.obj('Flying ribs and pectoral clock',chest)
    g=Geo()
    for j in range(8):
        w=1.19+.102*j
        g.loft([(1.73*j,w,w*.87,0,3.36),(1.73*j+1.43,w*1.16,w,0,3.51)],(iron,gold,slate),8)
    g.obj('Central stack',chest)
    # Six detached ribs ratchet towards the stack in paired, staggered beats.
    for s in sides:
        for j in range(3):
            g=Geo()
            h=10.4-j*.74
            w=1.06-.078*j
            g.tube([(0,0,-1.68),(0,0,.31),(0,0,h*.67),(0,0,h*.83)],
                   [w*.67,w,w*.81,w*1.25],(iron,glass,slate),10)
            for k in range(6):
                a=TAU*k/6
                u,v=cos(a)*w,sin(a)*w
                g.bar((u,v,.3),(u*.86,v*.86,h*.77),.132,gold if k%2 else edge,5,.089)
            for z in (0,h*.14,h*.65,h*.78):
                g.ring((0,0,z),w*1.04,.144,gold,'XY',16,5)
            tower(g,0,0,h*.76,1.282,h*.87,True)
            g.tube([(0,0,2),(-s*1.54,.82,1),(-s*3.58,1.28,.17)],
                   [.94,.71,.16],(iron,gold,slate),7)
            o=g.obj('Locking pier %d'%(j+1),chest)
            lock=63+j*10+(1 if s>0 else 0)
            for f,t in ((1,0),(lock-17,-.038),(lock-6,.44),(lock,1.06),(lock+4,.97),(lock+11,1),(180,1)):
                pose(o,f,(s*(9.33+j*1.86-(6.2-.14*j)*t),3.23-.39*j,4.46+j*.82+1.24*t),
                     (-23+19*t, s*(46+j*6-35*t),s*(9-8*t)))
        # A fortified shoulder cap, with smaller, broken ranks trailing off the edge.
        g=Geo()
        g.orb((0,0,0),(4.64,4.1,3.79),slate,14,8)
        for i in range(3):
            a=i*1.3
            g.plate([(s*x,z) for x,z in ((-3.44+a,2.76-.51*i),(-.73+a,3.64-i*.76),
                    (2.78+a,1.67-i*.93),(2.03+a,-1.84-1.28*i),(-1.19+a,-.55-i*.79))],
                    -3.87+.32*i,-.38,glass if i!=1 else iron,gold,.098,.426)
            g.bar((s*(-.58+a),-4.37+.32*i,2.92-i*.76),(s*(1.99+a),-4.37+.32*i,-1.53-1.28*i),
                  .107,gilt,6,.033)
        for i in range(5):
            x=s*(i*1.51-2.64)
            tower(g,x,.1+i*.17,1.56-i*.41,.945,(4.46,6.22,8.59,5.16,3.68)[i],i!=1)
        for i in range(3):
            g.tube([(s*2.93,.48,-i),(s*(5.62+.74*i),.59,1.38-i),
                    (s*(7.63+1.24*i),.21,5.44-i*1.58)],
                   [1.47,.84,.012],(iron,glass,edge,glass),7)
        for j in range(2):
            p=chain(g,(-s*2.81,-3.14,2.37),(s*4.37,-3.26,-1.68),1.54+j*.82,21,.075)
            drop(g,p,1.4,.24)
        o=g.obj('Westwork',chest,(s*10.2,0,8.26))
        for f,a,v in ((1,21,8),(36,24,10),(69,6,3),(86,-4,0),(104,3,-4),
                       (131,-9,-5),(144,5,2),(155,0,0),(180,1,1)):
            pose(o,f,rot=(-a*.88,s*(v+5),s*(3+v)))
trunk()

# The shafts have local +Z along the bone. A separate distal frame allows
# the joint swivel and the fitted plates to keep different orientations.
def shaft(name,parent,width,length,distal,arm):
    g=Geo()
    w=width
    g.orb((0,0,0),(w*1.1,w*.98,w*1.1),iron,12,7)
    profile=[(0,.71),(.17,.93),(.29,1.18),(.56,1.00),(.82,.713),(1,.68)]
    if not distal:
        profile=[(0,.91),(.13,1.09),(.38,1.18),(.67,.91),(.94,.72),(1,.71)]
    g.loft([(t*length,w*r,w*.91*r) for t,r in profile],(glass,slate,pitch,iron),12)
    for t,r in ((.12,.98),(.26,1.168),(.31,1.18),(.78,.84),(.86,.78),(.93,.79)):
        g.loft([(length*t,w*r,w*r),(length*t+.16,w*(r+.036),w*(r+.036))],
               gold if t not in (.26,.93) else edge,12)
    for k in range(10):
        a=k*TAU/10
        u=V((cos(a),sin(a),0))
        path=[u*(w*r)+Z*(t*length) for t,r in ((.09,.82),(.26,1.18),(.62,.985),(.91,.773))]
        g.tube(path,[.06*w,.128*w,.107*w,.069*w],gold if k%3==0 else iron,6)
    for s in sides:
        g.plate([(s*w*x,z*length) for x,z in ((-.04,.17),(.59,.061),
                 (1.21,.34),(.91,.6),(.05,.886))],-w*1.03,-w*.411,glass,gold,.12,.19*w)
        g.bar((s*.17*w,-w*1.23,.32*length),(s*.33*w,-w*1.23,.678*length),
              .072*w,edge,5,.025)
    if distal:
        g.plate([(-.82*w,.02*length),(0,-w*1.46),(.82*w,.02*length),
                 (w*.64,w*.88),(0,1.6*w),(-w*.64,w*.88)],-w*1.13,-w*.43,
                 iron,gold,.186,w*.32)
        astrolabe(g,(0,-1.47*w,0),.54*w)
        for i in range(3):
            g.tube([(0,.5*w,length*(i*.186+.27)),(0,w*1.38,length*(i*.186+.21)),
                    (0,w*(2.24-.23*i),length*(i*.186-.023))],
                    [.59*w,.35*w,.021],(iron,glass,gold),6)
    ob=g.obj(name,parent,co=ARMS if arm else BODY)
    ob.rotation_mode='QUATERNION'
    return ob

def support_wrist(f):
    def curve(*args): return track(f,*args)
    palm=V((curve(-7,-13.5,82,-13.5,98,-13.86,126,-23.6,149,-20.2,181,-21.3),
            curve(-6,-19.85,85,-19.85,101,-19.02,133,-9.1,150,-12.3,184,-11.56),
            curve(-6,5.46,81,5.46,95,6.14,105,8.88,132,21.46,148,18.46,169,19.96,192,19.5)))
    handang=(curve(-4,0,82,0,100,14,126,71,146,55,171,61,191,60),
             curve(1,-2,79,-2,121,-18,150,-9,181,-13),curve(1,9,80,9,122,-19,147,6,181,2))
    return palm,handang

def gauntlet(s):
    # -Y runs from cuff to fingertips, +Z is the back of the hand.
    hand=link('Five vaults | carpus',co=ARMS)
    g=Geo()
    g.tube([(0,0,0),(0,-1.71,-.52),(0,-3.63,-1.19),(0,-4.64,-1.45)],
           [(1.95,1.74),(3.28,1.73),(3.68,1.31),(3.36,.91)],(pitch,slate,glass,iron),12,X)
    for i in range(4):
        x=(i-1.5)*1.84
        g.tube([(x*.48,.1,1.18),(x*.76,-1.39,1.24),(x,-3.82,.207),(x,-4.69,-.57)],
               [.38,.83,.87,.53],(glass,iron,glass,gold),7)
        g.tube([(x*.48,0,1.64),(x*.78,-1.41,2.04),(x,-3.82,1.02),(x,-4.65,.15)],
               [.047,.103,.095,.034],gold,6)
    for y,r in ((0,2.24),(-.47,2.39)):
        g.tube([(0,y,0),(0,y-.27,-.14)],[(r,2.03),(r+.14,2.14)],gold,12,X)
    g.obj('Groined palm',hand,co=ARMS)
    for i in range(5):
        thumb=i==4
        x=(i-1.5)*1.814
        row=i if s<0 else 3-i
        base=(-s*2.68,-1.91,-.87) if thumb else (x,-4.34,-1.38)
        w=.91 if thumb else (.79,.936,1.01,.912)[row]
        lengths=(2.34,1.96,1.65) if thumb else ((2.18,1.81,1.48),(2.73,1.91,1.59),
                                                (2.96,2.11,1.74),(2.75,2.06,1.68))[row]
        group=hand
        bones=[]
        for j,L in enumerate(lengths):
            g=Geo()
            r=w*(1-.128*j)
            g.orb((0,0,0),(r,r,r*.97),iron,10,6)
            g.tube([(0,-.12,0),(0,-L*.37,0),(0,-L*.88,.12),(0,-L,.092)],
                   [r*.94,r*1.04,r*.77,.72*r if j!=2 else .11],(slate,glass,iron),9,X)
            g.tube([(0,.26,r*.52),(0,-.36*L,r*.756),(0,-.91*L,r*.59)],
                   [(r*.69,.26),(r*.96,.366),(r*.63,.17)],(glass,gold,iron,glass),6,X)
            g.tube([(0,-L*.58,0),(0,-L*.68,0)],[r*1.077,r*1.028],gold,9,X)
            for k in sides:
                g.bar((k*r*.78,-.04,0),(k*r*1.079,-.04,0),r*.411,edge,8)
                g.bar((k*r*1.06,-.04,0),(k*r*1.15,-.04,0),r*.20,gold,7)
            if j==2:
                g.tube([(0,-L*.4,r*.57),(0,-L*.86,r*.46),(0,-L*1.12,0)],
                       [(r*.74,r*.43),(r*.53,r*.28),(.052,.043)],(porcelain,gilt,edge),7,X)
            ob=g.obj('Keystone %s.%d.%d'%('L' if s<0 else 'R',i,j),group,
                     base if not j else (0,-lengths[j-1],.05),ARMS)
            # Phalanges curl with a delay, outside to inside, then hang under load.
            yaw=(-s*53 if thumb else x*5.22) if j==0 else (s*8 if thumb else -x*.78)
            down=(18,21,14)[j] if thumb else ((25,19,17),(18,22,18),(14,21,18),(16,22,16))[row][j]
            delay=(i%4)*2+j*2
            bones.append((ob,down,yaw,delay,np.asarray([tuple(v) for v in g.v],dtype=np.float64)))
            group=ob
        # Solve against the actual pad and nail vertices. Before the release,
        # all three phalanges must remain on or above the basalt.
        release=90+(i%4)*2
        for f in ([1,20,33,54,73,79]+list(range(81,113,2))+[118,124,130,137,144,150,156,167,180]):
            angles=[]
            for j,(ob,down,yaw,delay,_) in enumerate(bones):
                t=track(f,1,0,33,.016,73,.032,88+delay,0,104+delay,.32,
                        120+delay,.98,137+delay,.63,149+delay,.87,180,.73)
                if s>0: t=.29+.79*t
                a=down+t*((4,24,25)[j] if thumb else (-14,15,26)[j])
                angles.append([a,s*31 if thumb and j==0 else 0,yaw*(1-t*.46)])
            if s<0 and f<=107:
                wp,wa=support_wrist(f)
                world=transform(wp,wa)
                def clearance(pitch):
                    frame=world
                    low=100.
                    for j,(bone,_,_,_,points) in enumerate(bones):
                        ang=angles[j] if j else (pitch,angles[0][1],angles[0][2])
                        frame=frame@transform(bone.location,ang)
                        height=np.array((frame[2][0],frame[2][1],frame[2][2]))
                        low=min(low,float(np.min(points@height))+frame[2][3])
                    return low
                lo,hi=-14.,54.
                for _ in range(12):
                    mid=.5*(lo+hi)
                    if clearance(mid)>.056:
                        lo=mid
                    else:
                        hi=mid
                raw=angles[0][0]
                angles[0][0]=lo+(min(raw,lo)-lo)*ease(release,release+8,f)
            for j,(bone,_,_,_,_) in enumerate(bones):
                pose(bone,f,rot=angles[j])
    return hand

def sabaton(s,ankle):
    g=Geo()
    g.loft([(-2.42,3.076,4.86,0,-1.94),(-1.64,3.23,5.03,0,-1.94),
            (-.62,3.07,4.3,0,-1.41),(1.28,2.48,2.85),(2.12,2.18,2.2)],(slate,iron,pitch),12)
    for i in range(4):
        x=(i-1.5)*1.56
        l=7.91-.15*x*x
        g.tube([(x*.67,-2,-.42),(x,-4.39,-.89),(x,-l,-1.69),(x,-l-.26,-1.95)],
               [(1.03,1.49),(.93,1.38),(.79,.73),(.65,.37)],(iron,glass,slate,gold),9,X)
        g.tube([(x*.67,-2,1.16),(x,-4.5,.47),(x,-l,-.94)],[.24,.22,.076],gold,6)
    g.obj('Foundation stones',None,ankle).rotation_euler.z=rad(s*13)

rig={}
for s in sides:
    thigh=shaft('Thigh | vault',None,3.24,11.35,False,False)
    shin=shaft('Greave',None,2.81,11.12,True,False)
    arm=shaft('Upper arch',None,2.71,10.86,False,True)
    fore=shaft('Pier | forearm',None,2.39,12.24,True,True)
    wrist=gauntlet(s)
    ankle=V((s*9.27,-10.34 if s<0 else 7.19,2.39))
    sabaton(s,ankle)
    rig[s]=(thigh,shin,arm,fore,wrist,ankle)

lastrot={}
def aim_bone(ob,a,b,length,front,f):
    axis=(b-a).normalized()
    u=axis.cross(front).normalized()
    v=axis.cross(u).normalized()
    q=Matrix((u,v,axis)).transposed().to_quaternion()
    if ob in lastrot and q.dot(lastrot[ob])<0:
        q.negate()
    lastrot[ob]=q.copy()
    ob.location=a
    ob.rotation_quaternion=q
    ob.scale.z=(b-a).length/length
    key(ob,f,'location','rotation_quaternion','scale')

def solve(a,c,pole,L,M):
    d=(c-a).length
    u=(c-a).normalized()
    v=(pole-u*pole.dot(u)).normalized()
    along=(d*d+L*L-M*M)/(2*d)
    return a+u*along+v*sqrt(max(.12,L*L-along*along))

heads={}
shoulders={}
for f in range(1,LAST+1):
    def curve(*args): return track(f,*args)
    breath=sin(f*.091)
    lift=ease(79,135,f)
    h=curve(-9,10.76,27,9.94,66,10.36,79,10.21,132,21.32,146,20.12,163,20.91,187,20.76)
    hp=V((curve(-6,.91,44,.48,80,-.19,108,-1.37,140,.55,172,.02,195,-.13),
          curve(-5,4.31,54,4.18,111,-1.89,135,-.21,146,-.91,180,-.66),h))
    hy=curve(-7,-6,57,-3,105,7,132,-2,156,1,190,-1)
    lean=curve(-12,56,29,60,73,51,83,52,135,-3,146,8,166,3,191,4)
    thor=curve(-9,65,23,68,78,51,86,52,129,2,146,15,164,9,194,10)
    roll=curve(-11,-4,41,-2.2,79,1,101,-5.3,133,3.3,149,-1.28,188,-.69)
    skull=curve(-11,18,27,23,55,7,72,-1,88,5,130,-6,146,17,162,11,189,13)
    glance=curve(-7,-6,41,-3,67,12,80,9,108,-4,131,0,156,-5,197,-3.6)
    a0=(0,0,hy)
    a1=(lean,roll*.36,0)
    a2=(thor-lean,roll*.64,5.4*sin(f*.049+.075))
    m0=transform(hp,a0)
    m1=m0@transform((0,0,0),a1)
    m2=m1@transform((0,0,6),a2)
    local_neck=V((0,-2.65+.22*breath,13.9+.27*lift))
    target=xyz(skull,.65*roll,glance).to_matrix()
    a3=(m2.to_3x3().transposed()@target).to_euler('XYZ')
    pose(hips,f,hp,a0)
    pose(lumbar,f,rot=a1)
    pose(chest,f,rot=a2)
    head.location=local_neck
    head.rotation_euler=a3
    key(head,f,'location','rotation_euler')
    heads[f]=Matrix.Translation(m2@local_neck)@target.to_4x4()
    shoulders[f]=[]
    for s in sides:
        thigh,shin,arm,fore,wrist,ankle=rig[s]
        hip=m0@V((s*3.47,0,0))
        knee=solve(hip,ankle,V((s*.51,-1,.38 if s<0 else -.52+.56*lift)),11.35,11.12)
        for ob,a,b,l in ((thigh,hip,knee,11.35),(shin,knee,ankle,11.12)):
            aim_bone(ob,a,b,l,V((s*.21,-1,.04)),f)
        shoulder=m2@V((s*10.24,.22,8.22))
        shoulders[f].append(shoulder)
        if s<0:
            palm,handang=support_wrist(f)
        else:
            palm=V((curve(-9,14.63,55,15.03,91,17.68,125,20.33,149,17.42,185,18.74),
                    curve(-5,-7.92,53,-8.26,88,-12.57,129,1.96,145,-.91,186,-.2),
                    curve(-11,7.22,37,6.36,78,10.29,130,19.16,146,16.16,180,17.03)))
            handang=(curve(-4,7,35,3,81,23,121,72,148,64,184,68),17+5*breath,-16+8*breath)
        elbow=solve(shoulder,palm,V((s*1.08,.831,-.23)),10.86,12.24)
        aim_bone(arm,shoulder,elbow,10.86,V((s*.23,-1,.18)),f)
        aim_bone(fore,elbow,palm,12.24,V((s*.38,-1,.54)),f)
        pose(wrist,f,palm,handang)

# The only human-scale measurement in the shot. A narrow split cloak streams
# across the back of the pilgrim, which is the side visible to the cameras.
pilgrim=link('A petitioner without a name',p=(-5.91,-33.66,.074),co=HUM)
pilgrim.rotation_euler.z=rad(-12)
g=Geo()
for s in sides:
    p=V((s*.138,-s*.128,0))
    g.tube([p+V((0,.12,.635)),p+Z*.26,p+Z*.071,p+Y*.249+Z*.055],
           [.115,.078,.115,.077],pitch,8)
g.loft([(.355,.36,.252),(.83,.198,.157),(1.265,.265,.167),(1.467,.223,.142)],maroon,12)
g.ring((0,0,.94),.23,.039,gold,'XY',18,5,aspect=.73)
g.obj('Travelling boots',pilgrim,co=HUM)
person=link('Turning',parent=pilgrim,p=(0,0,1.32),co=HUM)
g=Geo()
g.loft([(-.164,.33,.211),(.043,.391,.259),(.179,.243,.19)],velvet,12)
g.loft([(.07,.26,.24),(.21,.226,.233),(.412,.184,.196,0,.041),
        (.527,.087,.137,0,.038),(.558,.026,.081,0,.032)],red,11)
g.tube([(-.214,.027,.2),(-.193,-.158,.347),(0,-.14,.536),
        (.193,-.158,.347),(.214,.027,.2)],.022,gilt,6)
g.orb((0,.137,.288),(.165,.113,.223),pitch,10,7)
g.ring((0,-.273,.026),.099,.018,gilt,'XZ',18)
for s in sides:
    g.tube([(s*.257,0,.01),(s*.332,.022,-.31),(s*.405,.021,-.58)],[.134,.108,.074],pitch,8)
    g.orb((s*.405,.021,-.58),.086,gold,7,5)
g.obj('Unmarked hood',person,co=HUM)
for f,a in ((1,.5),(21,4),(49,9),(81,4),(110,-6),(143,13),(161,7),(180,8)):
    pose(person,f,rot=(a,1.4*sin(f*.12),2.1*cos(f*.07)))
pennant('Saffron hem',person,(0,-.116,.014),1.27,.386,.346,True,.32)
g=Geo()
g.bar((-.496,-.013,-.04),(-.361,.163,2.21),.028,gold,7)
g.ring((-.361,.163,2.22),.101,.021,gilt,'XZ',16)
g.orb((-.361,.163,2.22),.05,white,7,4)
g.obj('Processional staff',pilgrim,co=HUM)

# Analytic debris. Flight, roll, one to three lossy bounces, then rest.
# Each event shares one topology and one short bank of shape keys.
def shatter(name,p,first,count,width,speed,side=0,high=False):
    g=Geo()
    islands=[]
    for i in range(count):
        u=R.random()*TAU
        v=R.uniform(.19,1)*speed
        r=width*(.15+.85*R.random()**2)
        a=V(p)+V((R.uniform(-1.63,1.63),R.uniform(-1.7,1.7),R.random()*.84))
        vel=V((v*(cos(u)+side*.46),v*sin(u),v*(R.uniform(-.4,.51) if high else R.uniform(.32,1.14))))
        start=len(g.v)
        g.rock((0,0,0),(r,r*R.uniform(.56,1.69),r*R.uniform(.36,1.16)),R.choice((iron,ruin,slate,mud)),5)
        islands.append((a,vel,r,first+R.uniform(-1,5),R.uniform(1,9),
                        V((sin(u),cos(u),R.uniform(-1,1))).normalized(),list(map(V,g.v[start:]))))
    ob=g.obj(name,co=AIR)
    def state(f):
        result=[]
        for a,vel,r,born,spin,axis,verts in islands:
            age=max(0,(f-born)/FPS)
            scale=ease(0,.073,age)
            t=age
            low=.41*r
            zz=a.z-low
            vz=vel.z
            gravity=31.
            horiz=0.
            rate=1.
            for k in range(4):
                end=(vz+sqrt(max(0,vz*vz+2*gravity*zz)))/gravity
                dt=min(t,end)
                horiz+=dt*rate
                zz=max(0,zz+vz*dt-.5*gravity*dt*dt)
                t-=dt
                if t<1e-6: break
                vz=abs(vz-gravity*end)*.31
                rate*=.46
            pos=V((a.x+vel.x*horiz,a.y+vel.y*horiz,zz+low))
            rot=Matrix.Rotation(horiz*spin,3,axis)
            result.extend([pos+(rot@v)*max(.0002,scale) for v in verts])
        return result
    frames=list(range(first-3,min(180,first+(72 if high else 45)),3))+[180]
    morph(ob,frames,state)

shatter('Fingertip scree',(-11.6,-28.6,.15),26,66,.233,4.2)
shatter('Paving loose',(-13.2,-27.1,.08),94,127,.45,9.4,-1)
shatter('Heel of the hand',(-15,-22,.11),103,81,.33,7.5,-1)
shatter('Broken stair',(8.71,-3,.12),115,96,.49,8.55,1)
for j in range(3):
    f=63+10*j
    for s in sides:
        p=shoulders[f][int(s>0)]+V((s*(2.2+j*.71),-.21,3.61))
        shatter('Cornice failure',p,f,34,.489,7.38,s,True)
for s in sides:
    shatter('Shedding basalt',shoulders[117][int(s>0)]+Z*2,116,46,.55,6.4,s,True)
    shatter('Load transfer',(s*9,-11 if s<0 else 5,.1),142,55,.27,6.8,s)

def motes():
    g=Geo()
    cloud=[]
    for i in range(1030):
        a=R.uniform(-49,49)
        y=R.uniform(-68,25)
        z=R.uniform(-1,48)
        w=R.uniform(.009,.061)
        ember=i%4==0
        p=V((a,y,z))
        vel=V((R.uniform(.24,2.69),R.uniform(-.63,.42),
               R.uniform(.63,2.44) if ember else R.uniform(-2.43,-.42)))
        start=len(g.v)
        g.rock((0,0,0),(w,w*.65,w*R.uniform(1.38,3.14)),
               honey if ember else R.choice([porcelain,slate,gold,iron]),3)
        cloud.append((p,vel,R.uniform(0,TAU),list(map(V,g.v[start:]))))
    def state(f):
        t=f/FPS
        wind=ease(90,150,f)
        pts=[]
        for p,vel,a,local in cloud:
            center=p+vel*t+V((.84*cos(t*1.61+a)+3.52*wind,.31*sin(t+a),.52*sin(a+t*2.27)+wind))
            scale=.751+.244*sin(4*t+a)
            pts.extend([center+v*scale for v in local])
        return pts
    morph(g.obj('Ash riding the pressure wave',co=AIR),list(range(1,180,10))+[180],state)
motes()

# Cheap, soft-edged suspended dust. No depth fog, fluid, cache or volume marching.
def dust_shader(name,tint,strength):
    m,nt,out=material(name)
    opt(m,'surface_render_method','BLENDED')
    opt(m,'use_transparent_shadow',False)
    pos=node(nt,'TexCoord').outputs['Object']
    seed=node(nt,'ObjectInfo').outputs['Random']
    seed=mathn(nt,'MULTIPLY',seed,71.23)
    off=node(nt,'CombineXYZ')
    plug(nt,off.inputs[1],seed)
    coords=vecn(nt,'ADD',pos,off.outputs[0])
    n=noise(nt,coords,2.44,5,.683)
    d=vecn(nt,'DISTANCE',pos,(0,0,0))
    falloff=mathn(nt,'SUBTRACT',1.,d)
    cloud=mathn(nt,'MULTIPLY',mathn(nt,'MAXIMUM',falloff,0.),mathn(nt,'MAXIMUM',mathn(nt,'SUBTRACT',n,.228),0.))
    opacity=mathn(nt,'MULTIPLY',cloud,strength)
    trans=node(nt,'BsdfTransparent')
    emiss=node(nt,'Emission')
    emiss.inputs[0].default_value=(*tint,1)
    plug(nt,emiss.inputs[1],mathn(nt,'ADD',.421,n))
    sh=node(nt,'MixShader')
    plug(nt,sh.inputs[0],opacity)
    plug(nt,sh.inputs[1],trans.outputs[0])
    plug(nt,sh.inputs[2],emiss.outputs[0])
    plug(nt,out.inputs[0],sh.outputs[0])
    return m

dust=dust_shader('Pumice smoke',(.46,.325,.187),1.39)
blueDust=dust_shader('Powdered slate',(.151,.203,.237),1.71)
farDust=dust_shader('Pale wind',(.556,.608,.613),.72)

def puff(p,start,w,h,dx,dz,duration,m):
    g=Geo()
    g.v=[(-1,0,-1),(1,0,-1),(1,0,1),(-1,0,1)]
    g.face((0,1,2,3),m)
    o=g.obj('Silt',co=AIR)
    opt(o,'visible_shadow',False)
    # Object-space noise is unresolved at the instant of release.
    turn=R.uniform(-23.,23.)
    for t,r in ((0,.001),(.09,.39),(.29,.76),(.68,1.0),(1,.001)):
        pos=V(p)+V((dx*t,.72*t,dz*t))
        pose(o,round(start+t*duration),pos,(0,turn*t,0),(w*r,1,h*r))
for p,first,n,w in (((-12,-28,.26),19,6,2.84),((-12,-27,.17),90,11,4.74),
                    ((9,-5,.16),101,9,6.19),((-9,-14,.31),138,9,6.84),((9,3,.19),139,7,6.97)):
    for i in range(n):
        puff(V(p)+V((R.uniform(-3.2,3.2),R.uniform(-2.6,2.6),0)),first+R.randrange(11),
             R.uniform(.63,1.6)*w,R.uniform(.3,.8)*w,R.uniform(-8,8),R.uniform(.6,2.7),
             R.randint(42,72),R.choice([blueDust,dust]))
for j in range(3):
    f=63+10*j
    for s in sides:
        for i in range(3):
            p=shoulders[f][int(s>0)]+V((s*R.uniform(2,5),-2,R.uniform(1,6)))
            puff(p,f+i*2,4.9,3.61,s*6,-R.uniform(3,7),49,dust if j==1 else blueDust)
for i in range(17):
    puff((R.uniform(-47,46),R.uniform(8,34),R.uniform(.8,8)),R.randint(-110,-48),
         R.uniform(12,32),R.uniform(3,8),22,1.63,359,farDust)

def lamp(name,kind,p,col,power,at=None,size=1.,shadow=False,parent=None):
    d=bpy.data.lights.new(name,kind)
    d.color=col
    d.energy=power
    opt(d,'use_shadow',shadow)
    opt(d,'use_shadow_jitter',False)
    if kind=='AREA':
        d.shape='DISK'
        d.size=size
    elif kind=='SUN':
        d.angle=rad(size)
    else:
        d.shadow_soft_size=size
    ob=link(name,d,parent,p,CINE)
    if at is not None:
        ob.rotation_euler=(V(at)-V(p)).to_track_quat('-Z','Y').to_euler()
    return d

def dim(light,events):
    for f,val in events:
        light.energy=val
        key(light,f,'energy')

lamp('Corona | long shadows','SUN',(15,49,34),(1.,.672,.356),4.65,(0,0,0),1.9,True)
lamp('Open sky','SUN',(-14,-13,21),(.56,.769,1.),1.18,(0,0,0),7)
lamp('Cold window','AREA',(-25,-36,33),(.519,.773,1.),22600,(0,-6,21),18,True)
lamp('Copper rim','AREA',(28,.5,39),(1.,.455,.151),45600,(0,-9,23),13)
lamp('Moonlit water','AREA',(8,-39,6),(.318,.536,1.),6180,(0,-8,21),15)
lamp('The other shore','AREA',(-24,8,26),(.289,.714,1.),39000,(0,-5,19),13)
lamp('Finger light','AREA',(-19,-27,13),(1.,.568,.237),4410,(-11,-23,3),6)
lamp('Pilgrim | edge','AREA',(-4.5,-30.8,4.21),(1.,.71,.38),529,(-6,-34,1.1),2.42,True)
lamp('Pilgrim | velvet','POINT',(-6.41,-34.88,1.851),(1.,.354,.104),41,None,.67)
lamp('Road marker','POINT',(-6.05,-33.73,2.31),(1.,.66,.29),36,None,.45)
for s in sides:
    d=lamp('Witness | spill','POINT',(s*2.53,-6.45,.69),(1.,.673,.372),8,None,1.48,False,head)
    dim(d,[(1,6),(26,21),(46,374),(60,1290),(68,640),(92,448),(114,1150),(132,731),
           (144,1820),(151,849),(180,708)])
d=lamp('Under the sternum','POINT',(0,-6.67,5.74),(1.,.256,.044),60,None,1.45,False,chest)
dim(d,[(1,26),(50,64),(64,1011),(68,306),(74,1431),(78,483),(84,2143),(94,675),
       (130,935),(144,2464),(153,672),(180,471)])
d=lamp('Dawn','AREA',(1,14,49),(1,.651,.281),22000,(0,-11,28),17)
dim(d,[(1,17600),(59,21800),(106,46400),(126,79000),(143,35500),(180,26500)])

# Three physical lenses, cut by scene markers. No interpolation through a cut.
def camera(name,start):
    data=bpy.data.cameras.new(name)
    data.type='PERSP'
    data.sensor_fit='HORIZONTAL'
    data.sensor_width=36
    data.clip_start=.081
    data.clip_end=890
    ob=link(name,data,co=CINE)
    marker=C.timeline_markers.new(name,frame=start)
    marker.camera=ob
    return ob

opening=camera('I    The stone remembers',1)
insert=camera('II    Six witnesses',53)
finalcam=camera('III    Annularity',85)
def tremor(f):
    a=.018
    for k,amp in ((26,.18),(46,.124),(62,.48),(73,.39),(83,.56),(100,.41),
                  (114,.19),(132,.14),(143,.57),(150,.075)):
        if f>=k:
            a+=amp*math.exp(-(f-k)/4)
    return V((a*sin(2.12*f),a*cos(1.235*f),a*sin(1.66*f-.65)))

for f in range(1,LAST+1):
    shake=tremor(f)
    if f<53:
        ob=opening
        u=(f-1)/51
        p=V((-10.4+3.06*u,-44.92+3.46*u,.814+.073*u+.059*sin(pi*u)))
        yaw=14.84-2.36*u
        elevation=23.94+1.57*u
        roll=-1.51+1.13*u
        lens=17.06-1.59*u
    elif f<85:
        ob=insert
        u=(f-53)/31
        p=V((21.38-11.6*u,-34.14-.58*u,7.39+4.58*u))
        # Track just outside the centre line so the locking piers cross frame right.
        look=heads[f]@V((3.62-2.69*u,-3.71,.96+1.14*u))
        view=look-p
        yaw=math.degrees(atan2(view.x,view.y))
        elevation=math.degrees(atan2(view.z,math.hypot(view.x,view.y)))
        roll=3.46-5.19*u
        lens=30.78-5.79*u
    else:
        ob=finalcam
        u=(f-85)/95
        u1=1-(1-u)**2.36
        p=V((23.61-27.79*u1,-69.62-14.6*u1,1.04+.62*u+.156*sin(pi*u)))
        yaw=math.degrees(atan2(-p.x,-p.y-8.48))
        elevation=track(f,85,16.19,118,18.34,142,17.83,180,17.59)
        roll=1.54*(1-ease(85,134,f))-.39*sin(u*pi)
        lens=track(f,85,26.99,116,24.11,141,24.84,180,25.64)
    p+=.076*shake
    pose(ob,f,p,(90+elevation+shake.x,roll+shake.y*.43,-yaw+shake.z*.62))
    ob.data.lens=lens
    key(ob.data,f,'lens')
C.camera=opening

# The glow is calculated at compositor resolution. Blender 5 uses a node
# group with an Image interface output, instead of a legacy Composite sink.
def finish():
    if not hasattr(C,'compositing_node_group'):
        return
    tree=bpy.data.node_groups.new('Lens | white embers','CompositorNodeTree')
    tree.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    src=tree.nodes.new('CompositorNodeRLayers')
    src.scene=C
    src.location=(-320,0)
    glow_node=tree.nodes.new('CompositorNodeGlare')
    glow_node.glare_type='FOG_GLOW'
    opt(glow_node,'quality','MEDIUM')
    for label,v in (('Threshold',1.51),('Strength',.33),('Saturation',.88),('Size',.35)):
        sock=glow_node.inputs.get(label)
        if sock is not None and sock.type=='VALUE':
            sock.default_value=v
    dest=tree.nodes.new('NodeGroupOutput')
    dest.location=(320,0)
    tree.links.new(src.outputs['Image'],glow_node.inputs['Image'])
    tree.links.new(glow_node.outputs['Image'],dest.inputs['Image'])
    C.compositing_node_group=tree
    opt(C.render,'use_compositing',True)
finish()

# Soundtrack. Nothing is read from disk. The resonators, voices, impulses and
# reverb are synthesised directly to a stereo picture-length PCM buffer.
def score(filename):
    sr=48000
    n=LAST*sr//FPS
    rng=np.random.default_rng(609417)
    T=np.arange(n,dtype=np.float64)/sr
    out=np.zeros((2,n))
    send=np.zeros_like(out)
    def sec(f):
        return (f-1)/FPS
    def smooth(t,a,b):
        t=np.clip((t-a)/(b-a),0,1)
        return t*t*(3-2*t)
    def put(a,at=0,pan=0,space=.36):
        i=max(0,int(round(at*sr)))
        N=min(len(a),n-i)
        if N<=0: return
        pan=np.clip(pan,-1,1)
        y=np.array([np.sqrt((1-pan)*.5),np.sqrt((1+pan)*.5)])[:,None]*a[None,:N]
        out[:,i:i+N]+=y
        send[:,i:i+N]+=space*y
    def span(length):
        return np.arange(max(16,int(sr*length)))/sr
    def band(t,lo,hi):
        a=rng.standard_normal(len(t))
        w=np.fft.rfftfreq(len(a),1/sr)
        eq=(1-np.exp(-(w/lo)**4))*np.exp(-(w/hi)**4)
        a=np.fft.irfft(np.fft.rfft(a)*eq,n=len(a))
        return a/(np.std(a)+1.e-9)
    def tone(freq,t):
        return np.sin(TAU*freq*t)
    # A breath of air emerges from digital silence. The floor resonates below it.
    bed=smooth(T,.21,1.75)*(.32+.68*smooth(T,1.26,3.68))
    for s in (-1,1):
        wind=band(T,88,410)*.038+band(T,530,1790)*.008
        put(wind*bed*(.7+.27*tone(.68,T+s*.36)),pan=s*.8,space=.23)
    put(band(T,20,61)*.091*bed,space=.05)
    put(tone(36.708,T+.00048*tone(.38,T))*bed*.184,space=.08)
    def bell(at,freq,level,pan):
        t=span(2.96)
        a=np.zeros_like(t)
        for j,(r,v) in enumerate(((.5,.12),(1,.83),(1.007,.31),(1.491,.38),(2.11,.33),
                        (2.53,.16),(3.831,.15),(4.88,.073),(6.294,.048),(8.31,.014))):
            a+=v*tone(freq*r,t)*np.exp(-t*(1.17+.45*j))
        put(level*a*smooth(t,0,.011),at,pan,.83)
    def impact(f,amp,pan,root=36.708):
        at=sec(f)
        t=span(1.59)
        # Integrated exponential downward sweep, including a second, detuned wall.
        phase=TAU*(root*t+3.3*(1-np.exp(-25*t))+.81*(1-np.exp(-9.4*t)))
        b=(np.sin(phase)+.29*np.sin(2.01*phase)+.164*np.sin(3.031*phase))
        b*=np.exp(-t*3.13)*smooth(t,0,.006)
        put(amp*b,at,pan*.11,.14)
        t=span(.72)
        clack=(band(t,114,421)*.38*np.exp(-t*11.3)+band(t,610,2390)*.201*np.exp(-t*26)
              +band(t,2980,9800)*.078*np.exp(-t*56.5))*smooth(t,0,.0018)
        put(amp*clack,at,pan,.58)
        for j in range(9):
            p=rng.uniform(63,335)
            tap=tone(p,t)*np.exp(-t*rng.uniform(8.4,21.5))*.061*amp
            put(tap,at+rng.uniform(0,.123),pan*.35+rng.uniform(-.46,.46),.69)
    def rubble(f,count,scale,stereo):
        t=span(.148)
        for i in range(count):
            u=rng.random()
            delay=u*u*.69
            freq=rng.uniform(186,2144)
            v=rng.uniform(.19,1.02)*scale*(1-u*.78)
            a=np.sin(TAU*freq*t)*(1+.58*np.cos(TAU*.71*freq*t))
            a+=rng.standard_normal(len(t))*.36
            a*=np.exp(-t*rng.uniform(34,114))*smooth(t,0,.001)
            put(v*a,sec(f)+delay,np.clip(stereo+rng.uniform(-.49,.49),-.94,.94),.54)
    def intake(f,length,amp,pan):
        t=span(length)
        pos=t/length
        a=(.181*band(t,427,1941)+.63*band(t,52,246)+.039*band(t,2450,5970))
        put(a*amp*pos**2.2*smooth(pos,1,.89),sec(f)-length,pan,.46)
    for f,hz,amp,pan in ((25,293.66,.081,-.53),(37,220,.067,.62),(49,146.83,.107,-.31),
                         (61,440,.046,.32),(84,73.416,.136,-.21),(142,146.83,.141,.26)):
        bell(sec(f),hz,amp,pan)
    for f,amp,pan,hz in ((26,.223,-.44,48.99),(46,.41,.21,41.2),(63,.641,.46,55),
                       (73,.705,-.24,48.99),(83,.94,.16,36.708),(100,.692,-.63,41.2),
                       (115,.53,.43,55),(132,.43,-.18,36.708),(143,1.61,0,32.703)):
        impact(f,amp,pan,hz)
        rubble(f,24 if amp<.9 else 48,.061*amp,pan)
    for f,length,amp,pan in ((48,.71,.108,-.24),(64,.53,.18,.42),(84,.64,.238,-.28),
                       (115,1.17,.206,.42),(142,.86,.29,-.16)):
        intake(f,length,amp,pan)
    # Long bending partials from the stressed metal under the vault.
    t=span(2.73)
    stress=smooth(t,0,.56)*smooth(t,2.72,1.93)
    for j in range(9):
        freq=51.92*(1+j*1.048)
        phase=TAU*freq*(.88*t+.061*t*t+.00037*tone(2.18+j*.21,t))
        put(np.sin(phase)*stress*.061/(1+.27*j),sec(49),.47*cos(j*1.7),.57)

    # Synthetic mixed choir. Every throat has independent breath, pitch drift,
    # vibrato phase and formant spread. Open fifths resolve under the last blow.
    def singer(hz,entry,pan,db,spread):
        at=sec(entry)+rng.uniform(-.059,.061)
        t=span(6.01-at)
        now=t+at
        a=rng.uniform(0,TAU)
        drift=.0024*tone(rng.uniform(.34,.73),t+.12*a)
        vibrato=.0043*tone(rng.uniform(4.25,5.18),t+.37*a)
        attack=1-.038*np.exp(-6.1*t)
        pitch=hz*(1+drift+vibrato+rng.uniform(-.005,.005))*attack
        phase=TAU*np.cumsum(pitch)/sr+a
        vowel=smooth(now,2.75,4.09)*.77+.23*smooth(now,4.68,5.12)
        oo=np.zeros_like(t)
        ah=np.zeros_like(t)
        def formants(x,peaks):
            return sum(v*math.exp(-.5*((x-m)/sd)**2) for m,sd,v in peaks)
        for k in range(1,min(51,int(3760/hz))):
            freq=hz*k/spread
            base=.47/k**1.31
            v1=base+formants(freq,((383,87,.78),(795,110,.38),(2240,181,.117),(3000,173,.057)))
            v2=base+formants(freq,((704,114,.94),(1156,134,.58),(2520,211,.19),(3250,273,.074)))
            if max(v1,v2)<.009: continue
            part=np.sin(phase*k+.051*k**1.32)/k**.54
            oo+=v1*part
            ah+=v2*part
        env=smooth(t,0,.82)*(.82+.112*np.sin(4.06*t+a))
        env*=.41+.27*smooth(now,2.1,3.51)+.54*smooth(now,4.62,4.97)
        env*=1-.68*smooth(now,4.16,4.61)*smooth(now,4.79,4.645)
        signal=oo*(1-vowel)+ah*vowel+band(t,1040,3240)*.016
        put(db*signal*env,at,pan,.91)
    for hz,entry,gain,spread in ((73.416,39,.145,.87),(110,51,.136,.94),
                       (146.832,63,.131,1.015),(220,83,.102,1.115),
                       (293.664,104,.074,1.19),(349.228,130,.074,1.21)):
        for p in (-.716,-.24,.276,.74):
            singer(hz,entry,p,gain,spread*rng.uniform(.955,1.045))
    # A narrow pocket of silence followed by the final pressure front.
    gap=1-.67*smooth(T,4.43,4.64)*smooth(T,4.733,4.65)
    out*=gap
    t=span(1.41)
    last=TAU*(36.708*t+.66*(1-np.exp(-13*t)))
    put(.56*(np.sin(last)+.263*np.sin(2*last)+.127*np.sin(3*last))
        *smooth(t,0,.047)*np.exp(-t*.69),sec(143),0,.151)
    # A generated hall IR with discrete early echoes and decorrelated, dark late tails.
    t=span(2.12)
    fftn=1<<(n+len(t)-1).bit_length()
    for c in range(2):
        ir=(band(t,143,3710)*np.exp(-t*3.46)+band(t,73,920)*np.exp(-t*2.17))
        ir*=smooth(t,.025,.094)
        ir*=.242/np.sqrt(np.sum(ir*ir))
        for d,v in ((.037,.201),(.087,.143),(.147,.111),(.227,.09),(.366,.058)):
            ir[int(sr*(d+rng.uniform(-.007,.007)))]+=v
        source=.74*send[c]+.26*send[1-c]
        out[c]+=np.fft.irfft(np.fft.rfft(source,fftn)*np.fft.rfft(ir,fftn),n=fftn)[:n]
    out=np.tanh(1.316*out)
    out*=smooth(T,.13,.39)*smooth(T,5.992,5.594)
    out*=.939/(np.max(np.abs(out))+1.e-8)
    pcm=np.rint(32767*out.T).astype('<i2')
    with wave.open(filename,'wb') as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(sr)
        wav.writeframes(pcm.tobytes())
    with wave.open(filename,'rb') as wav:
        assert (wav.getnframes(),wav.getnchannels(),wav.getframerate(),wav.getsampwidth())==(288000,2,48000,2)

audio_path=os.path.join(HERE,'sound.wav')
score(audio_path)
editor=C.sequence_editor_create()
strip=editor.strips.new_sound(name='Son Tutulma | original score',filepath=audio_path,channel=1,frame_start=1)
strip.volume=1.
opt(C,'sync_mode','AUDIO_SYNC')
# Sound is the only strip. Keep scene cameras as the picture source.
opt(C.render,'use_sequencer',False)
try:
    bpy.ops.file.pack_all()
except RuntimeError as problem:
    print('External WAV retained:',problem)
if not getattr(strip.sound,'packed_file',None):
    print('Companion audio:',audio_path)
C.frame_set(1)
C.camera=opening
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'film.blend'))
