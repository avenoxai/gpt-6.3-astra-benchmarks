# -*- coding: utf-8 -*-
"""SERRA 38  /  KIZIL GEÇİT   ·   six seconds on a loose left-hander."""
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)

import math
import random
import wave
from pathlib import Path
from math import sin, cos, pi, sqrt, exp, atan2, tanh
from mathutils import Vector, Quaternion
import numpy as np

HERE = Path(__file__).resolve().parent
FPS, END, SR = 30, 180, 48000
TAU = 2.0 * pi
V = Vector
X, Y, Z = V((1,0,0)), V((0,1,0)), V((0,0,1))
rng = random.Random(38241)
U = rng.uniform
S = bpy.context.scene
S.name = "SERRA 38  |  Kızıl Geçit"
R = S.render
try:
    R.engine = 'BLENDER_EEVEE'
except (TypeError, ValueError):
    R.engine = 'BLENDER_EEVEE_NEXT'
R.resolution_x, R.resolution_y, R.resolution_percentage = 1920, 1080, 100
R.pixel_aspect_x = R.pixel_aspect_y = 1.0
S.frame_start, S.frame_end, S.frame_step = 1, END, 1
R.fps, R.fps_base = FPS, 1.0

def option(data, key, value):
    if data is not None and hasattr(data, key):
        try:
            setattr(data, key, value)
            return True
        except (AttributeError, TypeError, ValueError):
            pass
    return False

ee = S.eevee
ee.taa_render_samples = 4
option(ee, 'taa_samples', 8)
option(ee, 'use_raytracing', False)
option(ee, 'shadow_pool_size', '256')
option(ee, 'shadow_ray_count', 1)
option(ee, 'shadow_step_count', 3)
option(ee, 'use_shadow_jitter_viewport', False)
option(ee, 'use_gtao', True)
option(ee, 'gtao_distance', 1.5)
option(ee, 'motion_blur_steps', 1)
option(ee, 'motion_blur_max', 56)
option(R, 'use_motion_blur', True)
option(R, 'motion_blur_shutter', 0.32)
option(R, 'motion_blur_position', 'CENTER')
option(S.view_settings, 'view_transform', 'AgX')
option(S.view_settings, 'look', 'AgX - Medium High Contrast')
S.view_settings.exposure = 0.12
R.film_transparent = False

def group(name):
    c = bpy.data.collections.new(name)
    S.collection.children.link(c)
    return c

rig = group("01  /  Chase camera & sun")
body = group("02  /  SERRA · R38")
gear = group("03  /  Steering & suspension")
trail = group("04  /  Contact patches & spray")
road = group("05  /  Special stage")
desert = group("06  /  Sandstone")
brush = group("07  /  Scrub & shale")

def obj(name, data, col, parent=None, loc=(0,0,0)):
    ob = bpy.data.objects.new(name, data)
    col.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    ob.location = loc
    if data is None:
        ob.empty_display_type = 'PLAIN_AXES'
        ob.empty_display_size = 0.19
    return ob

def key(ob, f, *paths):
    for path in paths:
        ob.keyframe_insert(data_path=path, frame=f)

def clamp(t, a=0., b=1.):
    return min(b, max(a, t))

def step(a,b,t):
    u = clamp((t-a)/(b-a))
    return u*u*(3-2*u)

def pulse(t,c,w):
    return exp(-((t-c)/w)**2)

def axis(a):
    return V((cos(a),sin(a),0))

def rgb(h):
    h = h.strip('#')
    def linear(x):
        return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
    return tuple(linear(int(h[i:i+2],16)/255.) for i in (0,2,4))

def rgba(c):
    if isinstance(c,str):
        c = rgb(c)
    return tuple(c[:3])+(1.,)

def node(nt, ty, x, y, **attrs):
    n = nt.nodes.new('ShaderNode'+ty)
    n.location = (x,y)
    for attr, value in attrs.items():
        setattr(n, attr, value)
    return n

def inp(nt, n, i, v):
    if isinstance(v, bpy.types.NodeSocket):
        nt.links.new(v,n.inputs[i])
    else:
        n.inputs[i].default_value = v

def mathnode(nt, op, a, b, x=0,y=0, saturate=False):
    n = node(nt,'Math',x,y,operation=op,use_clamp=saturate)
    inp(nt,n,0,a)
    inp(nt,n,1,b)
    return n.outputs[0]

def mix(nt, a, b, fac, x, y, mode='MIX'):
    n = node(nt,'MixRGB',x,y,blend_type=mode)
    inp(nt,n,0,fac)
    inp(nt,n,1,rgba(a) if isinstance(a,str) else a)
    inp(nt,n,2,rgba(b) if isinstance(b,str) else b)
    return n.outputs[0]

def ramp(nt, a, pts, x,y):
    n = node(nt,'ValToRGB',x,y)
    inp(nt,n,0,a)
    cr = n.color_ramp
    cr.elements.remove(cr.elements[1])
    for j,(pos,c) in enumerate(pts):
        e = cr.elements.new(pos) if j else cr.elements[0]
        e.position, e.color = pos, rgba(c)
    return n.outputs[0]

def noise(nt, pos, scale, detail, x,y, rough=.6):
    n = node(nt,'TexNoise',x,y)
    inp(nt,n,'Vector',pos)
    inp(nt,n,'Scale',scale)
    inp(nt,n,'Detail',detail)
    inp(nt,n,'Roughness',rough)
    return n.outputs['Fac']

def material(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    return m,nt,node(nt,'OutputMaterial',850,0)

def solid(name,c,rough=.52,metal=0.,coat=0.,glow=0.):
    m,nt,out = material(name)
    m.diffuse_color = rgba(c)
    p = node(nt,'BsdfPrincipled',490,0,name="Finish")
    for k,v in [('Base Color',rgba(c)),('Roughness',rough),('Metallic',metal),
                ('Coat Weight',coat),('Coat Roughness',.16),
                ('Emission Color',rgba(c)),('Emission Strength',glow)]:
        inp(nt,p,k,v)
    inp(nt,out,0,p.outputs[0])
    return m

def bump(nt,p,fac,strength,dist):
    n = node(nt,'Bump',220,-350)
    inp(nt,n,'Height',fac)
    inp(nt,n,'Strength',strength)
    inp(nt,n,'Distance',dist)
    inp(nt,p,'Normal',n.outputs[0])

def aerial(nt, p, amount=.005):
    d = node(nt,'CameraData',-360,480).outputs['View Distance']
    haze = mathnode(nt,'MULTIPLY',d,amount,-160,480,True)
    haze = mathnode(nt,'POWER',haze,1.35,20,480)
    col = mix(nt,'AC7971','FFCE96',haze,10,690)
    inp(nt,p,'Emission Color',col)
    inp(nt,p,'Emission Strength',mathnode(nt,'MULTIPLY',haze,1.12,210,480))
    return haze

def transparent(m):
    option(m,'surface_render_method','BLENDED')
    option(m,'use_transparency_overlap', False)
    option(m,'use_backface_culling',True)
    option(m,'use_transparent_shadow',True)

def veil(nt,out,col,density,strength=1.0):
    trans = node(nt,'BsdfTransparent',300,-190)
    em = node(nt,'Emission',290,80)
    inp(nt,em,0,rgba(col) if isinstance(col,str) else col)
    inp(nt,em,1,strength)
    blend = node(nt,'MixShader',590,0)
    inp(nt,blend,0,density)
    inp(nt,blend,1,trans.outputs[0])
    inp(nt,blend,2,em.outputs[0])
    inp(nt,out,0,blend.outputs[0])

# Compact indexed meshes. Each piece can have its own finish without becoming an object.
class Batch:
    def __init__(self):
        self.v, self.f, self.idx, self.smooth = [],[],[],[]
        self.materials = {}
        self.colors = []
    def vert(self,p,color=None):
        self.v.append(tuple(p))
        if color is not None:
            self.colors.append(tuple(color))
        return len(self.v)-1
    def face(self,indices,mat,smooth=False):
        self.f.append(tuple(indices))
        self.idx.append(self.materials.setdefault(mat,len(self.materials)))
        self.smooth.append(smooth)
    def poly(self,pts,mat,smooth=False):
        self.face([self.vert(p) for p in pts],mat,smooth)
    def bridge(self,a,b,mat,smooth=False,wrap=True,rev=False):
        for i in range(len(a) if wrap else len(a)-1):
            j = (i+1)%len(a)
            f = (a[i],a[j],b[j],b[i])
            self.face(f[::-1] if rev else f,mat,smooth)
    def box(self,p,size,mat,axes=(X,Y,Z)):
        u,v,w = [ax*(.5*s) for ax,s in zip(axes,size)]
        p = V(p)
        rim = [p-u-v,p+u-v,p+u+v,p-u+v]
        a,b = [[self.vert(q+d) for q in rim] for d in (-w,w)]
        self.face(a[::-1],mat)
        self.face(b,mat)
        self.bridge(a,b,mat)
    def rod(self,start,end,r,mat,n=10,r2=None,smooth=True,caps=True):
        s,e = V(start),V(end)
        d = (e-s).normalized()
        u = d.cross(Z if abs(d.z)<.91 else X).normalized()
        v = d.cross(u)
        ring = [u*cos(TAU*i/n)+v*sin(TAU*i/n) for i in range(n)]
        a,b = [[self.vert(p+q*rad) for q in ring] for p,rad in ((s,r),(e,r if r2 is None else r2))]
        self.bridge(a,b,mat,smooth)
        if caps:
            self.face(a[::-1],mat)
            self.face(b,mat)
    def path(self,points,r,mat,n=8):
        for a,b in zip(points,points[1:]):
            self.rod(a,b,r,mat,n)
    def oval(self,p,radii,mat,n=20,layers=10):
        last=None
        for j in range(layers+1):
            a=(pi-.012)*(j/layers-.5)
            row=[self.vert(V(p)+V((radii[0]*cos(a)*cos(i*TAU/n),
                                   radii[1]*cos(a)*sin(i*TAU/n),radii[2]*sin(a)))) for i in range(n)]
            if last:
                self.bridge(last,row,mat,True)
            else:
                self.face(row[::-1],mat)
            last=row
        self.face(last,mat)
    def bake(self,name,col,parent=None,loc=(0,0,0),bevel=0.,seg=2,shadow=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v,[],self.f)
        for m in self.materials:
            me.materials.append(m)
        me.polygons.foreach_set('material_index',np.asarray(self.idx,dtype=np.int32))
        me.polygons.foreach_set('use_smooth',np.asarray(self.smooth,dtype=np.bool_))
        if self.colors:
            assert len(self.colors)==len(self.v)
            attr = me.color_attributes.new(name='Tone',type='FLOAT_COLOR',domain='POINT')
            attr.data.foreach_set('color',np.asarray(self.colors,dtype=np.float32).ravel())
        me.update()
        ob = obj(name,me,col,parent,loc)
        if bevel:
            b = ob.modifiers.new('Milled edge','BEVEL')
            b.width, b.segments = bevel,seg
            b.limit_method = 'ANGLE'
            b.angle_limit = .48
            b.harden_normals = True
        if not shadow:
            option(ob,'visible_shadow',False)
        return ob

# Directional sky with a warm, finite solar disc, streaky high clouds and cobalt zenith.
sun_dir = V((-.31,.95,.319)).normalized()
world = bpy.data.worlds.new("Copper dusk")
S.world = world
world.use_nodes = True
nt = world.node_tree
nt.nodes.clear()
wo = node(nt,'OutputWorld',1000,0)
bg = node(nt,'Background',790,0)
inp(nt,wo,0,bg.outputs[0])
direction = node(nt,'TexCoord',-1390,0).outputs['Generated']
dot = node(nt,'VectorMath',-1150,-340,operation='DOT_PRODUCT')
inp(nt,dot,0,direction)
inp(nt,dot,1,sun_dir)
dp = dot.outputs['Value']
z = node(nt,'SeparateXYZ',-1160,250)
inp(nt,z,0,direction)
sky = ramp(nt,z.outputs['Z'],[(0.,'FFE0AD'),(.09,'FCD19C'),(.21,'A5C3CF'),(.49,'558CB2'),(1.,'254B79')],-910,340)
cloudvec = node(nt,'VectorMath',-1140,0,operation='MULTIPLY')
inp(nt,cloudvec,0,direction)
inp(nt,cloudvec,1,(2.2,2.2,15.))
cloud = noise(nt,cloudvec.outputs[0],3.1,4,-875,0)
cloud = mathnode(nt,'SUBTRACT',cloud,.53,-620,0)
cloud = mathnode(nt,'MULTIPLY',cloud,1.8,-445,0,True)
sky = mix(nt,sky,'FFE4C0',cloud,-210,320)
posdot = mathnode(nt,'MAXIMUM',dp,0.,-900,-300)
for j,(power,mult) in enumerate(((14,1.55),(210,5.8))):
    shine = mathnode(nt,'POWER',posdot,power,-650,-300-180*j)
    shine = mathnode(nt,'MULTIPLY',shine,mult,-400,-300-180*j)
    sky = mix(nt,sky,rgba((mult,mult*.6,mult*.21)),shine,20+j*185,270,'ADD')
disc = mathnode(nt,'GREATER_THAN',dp,cos(.019),120,-320)
sky = mix(nt,sky,rgba((38.,28.,12.)),disc,465,120,'ADD')
inp(nt,bg,'Color',sky)
inp(nt,bg,'Strength',.83)

def sunlight(name,vec,power,col,ang,shadows):
    l = bpy.data.lights.new(name,'SUN')
    l.energy,l.color,l.angle = power,col,ang
    l.use_shadow = shadows
    option(l,'use_shadow_jitter',False)
    option(l,'shadow_filter_radius',1.3)
    option(l,'shadow_maximum_resolution',.045)
    option(l,'shadow_cascade_count',2)
    ob = obj(name,l,rig)
    ob.rotation_euler = (-V(vec)).to_track_quat('-Z','Y').to_euler()
    return ob

sunlight('West rim',sun_dir,8.2,(1.,.735,.48),.038,True)
sunlight('Sky bounce',(.3,-.42,1.),1.27,(.51,.72,1.),1.05,False)
sunlight('Cliff return',(-.87,-.35,.28),.73,(1.,.46,.28),1.28,False)

# Arc-length integration of the centreline. +X is forward, local +Y is driver's left.
def integral(a,b,t):
    if t>=b:
        return t-(a+b)*.5
    u=clamp((t-a)/(b-a))
    return (b-a)*(u**3-.5*u**4)

def heading(t):
    return (1.72/3.05)*(integral(.35,1.55,t)-integral(3.35,4.65,t))

def speed(t):
    return 26.5-7*step(.10,1.9,t)+7.7*step(3.3,5.9,t)

HZ = 180
table = [V((0,0,0))]
for i in range(7*HZ):
    t = (i+.5)/HZ
    table.append(table[-1]+axis(heading(t))*(speed(t)/HZ))

def centre(t):
    if t<=0: return V((26.5*t,0,0))
    if t>=7: return table[-1]+axis(heading(7))*(27.2*(t-7))
    i=int(t*HZ)
    return table[i].lerp(table[i+1], t*HZ-i)

def floor(x,y):
    return (.118*sin(.108*x+.060*y)+.102*sin(.127*y-.06*x)
            +.029*sin(.46*x+.23*y)+.012*sin(.59*y-.29*x))

def ground(p,extra=0.):
    return V((p[0],p[1],floor(p[0],p[1])+extra))

def street(t,y=0.,h=0.):
    return ground(centre(t)+axis(heading(t)+pi*.5)*y,h)

def line(t):
    return (-1.35-.95*step(-.3,.92,t)+3.74*step(.92,2.93,t)
            -3.05*step(2.93,4.95,t)+.76*step(4.95,6.55,t))

def slide(t):
    return (.012-.054*pulse(t,.48,.26)
            +(.429+.058*pulse(t,2.58,.5)+.014*sin(8*t))*
            (step(.55,1.82,t)-step(2.83,4.72,t))
            -.047*pulse(t,4.78,.23)+.009*sin(t*6.3))

def track(t):
    return street(t,line(t))

def velocity(t):
    return (track(t+.002)-track(t-.002))*250.

def angle(t):
    v=velocity(t)
    return atan2(v.y,v.x)+slide(t)

def steering(t):
    yawrate = (angle(t+.004)-angle(t-.004))*125.
    return (-.985*slide(t)+atan2(2.62*yawrate,velocity(t).length)
            +.022*sin(10*t)*step(.7,1.6,t)*(1-step(3.7,4.5,t))+.012*sin(4.4*t))

def wheelpos(t,front,side):
    yaw = angle(t)
    return ground(track(t)+axis(yaw)*(1.30*front)+axis(yaw+pi/2)*(.925*side))

def wheelangle(t,front,side):
    a = steering(t)
    return angle(t)+(a*(1+side*.09*tanh(a*4)) if front>0 else -.006*side)

def skid(t):
    return clamp(abs(slide(t))*2.12+.19*pulse(t,.86,.25))

def brake(t):
    return step(.12,.31,t)-step(1.11,1.29,t)+.56*pulse(t,2.33,.11)

def cut(t):
    return pulse(t,.62,.085)+pulse(t,2.35,.064)+pulse(t,4.83,.083)

# The homologation special. A stamped waist, blister arches and a short fastback.
aqua = solid('Lagoon enamel','00A8AE',.243,.32,.53,.055)
accent = solid('Signal vermilion','FF4716',.29,.1,.24,.08)
ivory = solid('Bone white vinyl','FFF1D6',.31,.12,.26,.075)
navy = solid('Night racing blue','102336',.33,.21,.38)
rubber = solid('Vulcanized rubber','17191D',.68)
tread = solid('Dust on rubber','2B2828',.8)
black = solid('Intake cavity','080A10',.82)
trim = solid('Charcoal polycarbonate','1C2126',.34,.24)
alloy = solid('Forged magnesium','CCD4D2',.25,.77,.16)
iron = solid('Slotted steel','686565',.35,.74)
gold = solid('Anodized copper','FF922E',.28,.58)
brass = solid('Exhaust heat tint','947973',.28,.72)
red = solid('Tail lenses','E41107',.23,.12,.38,2.1)
led = solid('Full beam','FFF2CA',.18,.18,.3,7.5)
amber = solid('Amber markers','FF7B12',.2,.18,.3,3.8)
signal = solid('Stop lights','FF160A',.21,.1,.2,3)
dirt = solid('Shale stains','805344',.87)
glass = solid('Polarized glass','0D2133',.145,.44,.65)
nt = glass.node_tree
p = nt.nodes['Finish']
ref = node(nt,'TexCoord',-1100,0).outputs['Reflection']
splt = node(nt,'SeparateXYZ',-630,0)
inp(nt,splt,0,ref)
nv = noise(nt,ref,3.3,3,-870,-250)
edge = mathnode(nt,'MULTIPLY',nv,.58,-590,-260)
gz = mathnode(nt,'ADD',splt.outputs['Z'],edge,-330,0)
refcol = ramp(nt,gz,[(0.,'08151D'),(.24,'122531'),(.32,'452E2D'),(.348,'71939D'),
                    (.44,'356176'),(.8,'122836'),(1.,'101C29')],-100,80)
inp(nt,p,'Base Color',refcol)
inp(nt,p,'Emission Color',refcol)
inp(nt,p,'Emission Strength',.33)
transparent(glass)
out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL')
trans=node(nt,'BsdfTransparent',490,-420)
inp(nt,trans,0,rgba('C3D6D9'))
pane=node(nt,'MixShader',810,0)
out.location=(1050,0)
angle_reflect=node(nt,'Fresnel',160,-610)
inp(nt,angle_reflect,'IOR',1.48)
glint=mathnode(nt,'ADD',angle_reflect.outputs[0],.48,530,-600,True)
inp(nt,pane,0,glint)
inp(nt,pane,1,trans.outputs[0])
inp(nt,pane,2,p.outputs[0])
inp(nt,out,0,pane.outputs[0])
lining=solid('Black cabin lining','0E1519',.92)
lining.use_backface_culling=True

car = obj('Suspended shell',None,body)
panels,details,hard,grille,decals,glazing = [Batch() for _ in range(6)]

def profile(x, control):
    if x<=control[0][0]: return control[0][1]
    for (a,va),(b,vb) in zip(control,control[1:]):
        if x<=b:
            return va+(vb-va)*(x-a)/(b-a)
    return control[-1][1]

def width(x):
    return profile(abs(x),[(0,.941),(.62,.954),(.90,1.044),(1.16,1.066),
                           (1.52,1.066),(1.8,1.036),(2.14,.954)])
def shoulder(x):
    return profile(x,[(-2.13,.922),(-1.82,.971),(-1.3,.956),(-.75,.929),
                      (.76,.914),(1.32,.923),(1.71,.878),(2.14,.795)])
def belt(x):
    return profile(x,[(-2.12,1.007),(-1.7,1.033),(-.8,1.014),(.75,.992),
                      (1.6,.908),(2.14,.849)])
def crown(x,y):
    return belt(x)+.021*(1.-(abs(y)/.825)**2)
def skin(x,side,z,d=.0):
    return V((x,side*(width(x)+d),z))
def arch(x):
    dx = min(abs(x-1.30),abs(x+1.30))
    return .374+sqrt(max(0.,.464**2-dx**2)) if dx<=.46401 else .222

xs = set([-2.105,-1.89,-1.82,-1.8,-1.52,-1.16,-.90,-.75,-.62,0.,.62,.75,.90,
          1.16,1.32,1.52,1.6,1.71,1.8,1.926,2.114])
for ax in (-1.30,1.30):
    xs.update([ax-.466,ax+.466])
    for k in range(25):
        xs.add(ax-.464*cos(k*pi/24))
xs = sorted(xs)
last = None
for x in xs:
    w,h,z = width(x),shoulder(x),arch(x)
    def half(s):
        return [(x,s*w,z),(x,s*w,h-.029),(x,s*(w-.022),h+.006),
                (x,s*.827,belt(x)),(x,s*.674,crown(x,.674)),(x,s*.38,crown(x,.38))]
    pts = half(-1)+[(x,0,crown(x,0))]+half(1)[::-1]
    row = [panels.vert(q) for q in pts]
    if last is not None:
        panels.bridge(last,row,aqua,True,False,True)
    if x==xs[0] or x==xs[-1]:
        panels.face(row if x==xs[0] else row[::-1],aqua)
    last=row
hard.box((0,0,.253),(3.96,1.54,.112),black)
hard.box((0,0,.55),(3.90,1.26,.60),black)

for side in (-1,1):
    s=side
    for cx in (-1.30,1.30):
        arc = [(-.464,.228),(-.464,.374)]
        arc += [(-.464*cos(i*pi/24),.374+.464*sin(i*pi/24)) for i in range(1,25)]
        arc += [(.464,.228)]
        prev=None
        for j,(dx,z) in enumerate(arc):
            a=clamp((j-1)/24.)*pi
            x=cx+dx
            ext=-.039*cos(a)
            ez=.039*sin(a)
            row=[details.vert(q) for q in
                 [(x,s*.678,z),skin(x,s,z,.017),skin(x+ext,s,z+ez,.023),
                  skin(x+ext*1.31,s,z+ez*1.31,.005)]]
            if prev:
                for i,m in enumerate((black,trim,aqua)):
                    details.face((prev[i],row[i],row[i+1],prev[i+1]),m)
            prev=row
        # Flexible mud flaps behind each wheel.
        hard.box((cx-.478,s*.926,.247),(.03,.308,.353),trim)
        hard.box((cx-.494,s*.926,.128),(.006,.302,.039),accent)
        for dy in (-.098,.098):
            details.rod((cx-.496,s*.926+dy,.336),(cx-.51,s*.926+dy,.336),.012,alloy,7)
    hard.box((0,s*.939,.212),(1.67,.153,.136),navy)
    hard.box((0,s*.985,.151),(1.68,.128,.044),trim)
    hard.box((0,s*1.021,.218),(1.65,.012,.032),accent)
    hard.box((-.345,s*.955,.813),(.211,.023,.044),trim)
    hard.box((-.345,s*.975,.822),(.154,.024,.016),alloy)
    hard.box((-.71,s*.989,.529),(.126,.053,.354),black)
    for h in range(5):
        hard.box((-.705,s*1.019,.40+.058*h),(.14,.02,.012),trim)
    details.path([skin(x,s,z,.005) for x,z in ((-.518,.926),(-.54,.756),(-.545,.29),(.694,.29),(.705,.897))],.005,navy,5)
    # Rally graphics conform to the convex flank.
    def stripe(x0,x1,z0,z1,d,mat,slant=0.):
        stop=[x0]+[x for x in (-1.80,-1.52,-1.16,-.90,-.62,0.,.62,.90,1.16,1.52,1.80) if x0<x<x1]+[x1]
        for a,b in zip(stop,stop[1:]):
            decals.poly([skin(x,s,z,d) for x,z in ((a,z0),(b,z0),(b+slant,z1),(a+slant,z1))],mat)
    stripe(-.579,.512,.30,.89,.010,ivory,.053)
    stripe(-.518,-.427,.304,.885,.013,accent,.053)
    stripe(-.41,-.386,.304,.885,.013,navy,.053)
    stripe(.523,.577,.32,.886,.008,navy,.04)
    stripe(-1.74,-.91,.853,.918,.006,accent)
    stripe(.97,1.592,.847,.884,.007,ivory)
    for i in range(3):
        stripe(.642,.712,.548+.072*i,.582+.072*i,.009,trim,.013)
    # Tapered rally mirrors, mounting arms and exposed tie bolts.
    details.rod((.528,s*.861,1.031),(.459,s*1.061,1.09),.03,trim)
    hard.box((.453,s*1.097,1.118),(.145,.21,.114),navy)
    hard.box((.452,s*1.102,1.15),(.125,.214,.042),accent)
    hard.box((.375,s*1.107,1.118),(.013,.178,.078),glass)
    for cx in (-1.30,1.30):
        for a in (.17,.46,.79,1.17,1.58,1.99,2.36,2.70,2.97):
            x,z=cx+.486*cos(a),.374+.486*sin(a)
            details.rod(skin(x,s,z,.022),skin(x,s,z,.031),.009,iron,7)
    # Road spray along the sills.
    for _ in range(140):
        x=U(-.615,.616)
        z=.252+(.31*rng.random()**3)
        l=U(.002,.022)
        decals.poly([skin(x,s,z,.021),skin(x+l,s,z+.004,.021),
                     skin(x-l*1.5,s,z+l*.28,.021)],dirt)

# A geometric sign painter. Unit strokes mapped to each actual panel, including the raked glass.
glyphs = {
    'S': [[(1.,1.),(.16,1.),(0,.85),(0,.61),(.16,.51),(.85,.51),
           (1.,.40),(1.,.16),(.85,0),(0.,0)]],
    'E': [[(1,1),(0,1),(0,0),(1,0)],[(0,.5),(.8,.5)]],
    'R': [[(0,0),(0,1),(.8,1),(1,.86),(1,.65),(.8,.53),(0,.53)],[(.50,.53),(1,0)]],
    'A': [[(0,0),(.37,1),(.62,1),(1,0)],[(.22,.39),(.78,.39)]],
    '3': [[(.02,.98),(.8,.98),(1,.84),(1,.62),(.78,.50),(.27,.5)],
          [(.78,.50),(1,.39),(1,.16),(.82,.02),(0,.02)]],
    '8': [[(.19,.50),(0,.62),(0,.83),(.19,.99),(.8,.99),(1,.85),(1,.61),(.8,.5),
           (.19,.50),(0,.37),(0,.15),(.19,.01),(.81,.01),(1,.16),(1,.38),(.8,.50)]],
}

def lettering(word,fn,height,mat,thick=.109,aspect=.69):
    adv = aspect+.245
    length = adv*len(word)-.245
    for i,ch in enumerate(word):
        for path in glyphs[ch]:
            def xy(pt):
                a,b = pt
                return V(((i*adv+a*aspect-length*.5+.084*(b-.5))*height,(b-.5)*height,0))
            for q,r in zip(path,path[1:]):
                a,b = xy(q),xy(r)
                u = (b-a).normalized()*(height*thick*.50)
                v = V((-u.y,u.x,0))
                decals.poly([fn(p.x,p.y) for p in (a-u-v,b+u-v,b+u+v,a-u+v)],mat)

for s in (-1,1):
    lettering('38',lambda u,v:skin(.079-s*u,s,.598+v,.017),.392,navy,.171,.628)
    lettering('SERRA',lambda u,v:(-.015-s*u,1.027*s,.226+v),.080,ivory,.15)
    # The rear quarter intake and the canted sill crease.
    for i in range(3):
        x=-1.98+i*.061
        details.path([skin(x,s,.48,.014),skin(x+.039,s,.73,.013)],.016,trim,7)

# Painted upper cabin. Separate gasket geometry keeps the glass seated in the frame.
cab = [(.846,.842,.979),(.722,.822,1.085),(.185,.702,1.454),(.088,.686,1.486),
       (-.705,.689,1.492),(-1.058,.702,1.466),(-1.174,.731,1.413),
       (-1.734,.858,1.036)]
rows=[]
for x,w,h in cab:
    row=[]
    for j in range(17):
        f = j/8.-1.
        row.append(glazing.vert((x+.019*(1-f*f),w*f,h+.041*(1.-f*f))))
    if rows:
        k=len(rows)
        for j in range(16):
            mat=ivory if k in (3,4,5,6) else glass
            if j in (0,15): mat = aqua if k in (1,2,7) else ivory
            glazing.face((rows[-1][j+1],row[j+1],row[j],rows[-1][j]),mat,True)
    rows.append(row)
for j in (0,-1):
    rim=[V(glazing.v[idx]) for idx in rows[j]]
    details.path(rim,.019,trim)
    for q,r in zip(rim,rim[1:]):
        glazing.poly((q,r,r-Z*.048,q-Z*.048),navy)

def wind(u,v,st=.009):
    k=clamp(v)
    (x0,w0,h0),(x1,w1,h1)=cab[1],cab[2]
    return (x0+(x1-x0)*k+.019*(1-u*u)+st,(w0+(w1-w0)*k)*u,
            h0+(h1-h0)*k+.041*(1-u*u)+st)

for j in range(-8,8):
    a,b=j*.109375,(j+1)*.109375
    decals.poly([wind(a,.762),wind(a,1.),wind(b,1.),wind(b,.762)],navy)
lettering('SERRA',lambda u,v:wind(u/.71,.88+v/.65,.014),.10,ivory,.132,.83)
for s in (-1,1):
    details.path([wind(s*.84,.083),wind(s*.22,.04),wind(s*.018,.173)],.009,trim,6)
    details.path([wind(s*.49,.086),wind(s*.011,.182)],.014,trim,6)
    def win(x,h,d=.0):
        return (x,s*(.856-.329*(h-1.)+d),h)
    contour=[(.846,.979),(.722,1.085),(.185,1.454),(.088,1.486),(-.705,1.492),
             (-1.058,1.466),(-1.174,1.413),(-1.734,1.036),(-.73,.963)]
    sides=[win(x,h) for x,h in contour]
    inner=[V(pt)-s*Y*.028 for pt in sides]
    glazing.poly(inner if s>0 else inner[::-1],lining)
    glazing.poly([win(x,z) for x,z in [(-.485,1.015),(-.43,1.439),(-.536,1.439),(-.594,1.014)]],trim)
    glazing.poly([win(x,z) for x,z in [(.843,.979),(.72,1.085),(.176,1.453),
                                       (.123,1.416),(.706,1.018),(-1.538,1.053),(-1.734,1.032),
                                       (-.73,.963)]],navy)
    glazing.poly([win(x,z) for x,z in [(-1.732,1.032),(-1.174,1.416),(-1.048,1.456),
                                       (-1.014,1.400),(-1.529,1.051)]],aqua)
    details.path(sides+[sides[0]],.023,aqua)
    # Solid narrow bridges between crown and the door seal.
    for c0,c1 in zip(cab,cab[1:]):
        glazing.poly([(c0[0],s*c0[1],c0[2]),(c1[0],s*c1[1],c1[2]),
                      win(c1[0],c1[2]),win(c0[0],c0[2])],ivory)
    for coords in [[(.724,1.032),(.17,1.408),(.08,1.432),(-.433,1.431),(-.488,1.027)],
                   [(-.581,1.029),(-.525,1.429),(-1.024,1.408),(-1.1,1.378),(-1.538,1.065)]]:
        pts=[win(x,z,.012) for x,z in coords]
        glazing.poly(pts[::-1] if s>0 else pts,glass)
        details.path(pts+[pts[0]],.013,trim)
    lettering('38',lambda u,v:win(-.83-s*u,1.234+v,.016),.163,amber,.139,.625)
    details.path([win(.125,1.023,.019),win(.135,1.421,.019)],.014,trim)
    hard.box((-.425,s*.704,1.473),(1.23,.033,.025),navy)

# Bonnet fasteners, ducts, roof induction and rear stabilizer.
for s in (-1,1):
    for i in range(6):
        x=1.012+.09*i
        hard.box((x,.417*s,crown(x,.417)+.008),(.061,.354,.022),navy)
        hard.box((x+.025,.417*s,crown(x,.417)+.023),(.012,.349,.029),trim)
    for x in (1.876,-1.944):
        z=crown(x,.686)
        details.rod((x,s*.686,z),(x,s*.686,z+.021),.043,iron,14)
        details.rod((x-.029,s*.686,z+.02),(x+.03,s*.686,z+.026),.008,alloy,6)
    for x1,x2 in zip((.86,1.32,1.60,1.93),(1.32,1.60,1.93,2.105)):
        decals.poly([(x,s*y,crown(x,y)+.007) for x,y in
                    ((x1,.107),(x1,.169),(x2,.169),(x2,.107))],ivory if s<0 else accent)
hard.box((-.314,0,1.551),(.59,.607,.102),aqua)
hard.box((-.013,0,1.556),(.021,.527,.068),black)
hard.box((-.279,0,1.606),(.614,.638,.028),accent)
details.rod((-.965,.109,1.498),(-1.163,.109,1.938),.008,trim,7,.003)
for s in (-1,1):
    details.rod((-1.826,s*.605,1.04),(-1.946,s*.605,1.344),.026,alloy,9)
    hard.box((-1.901,s*.608,1.198),(.129,.041,.324),navy)
    hard.box((-1.956,s*1.005,1.363),(.398,.041,.22),navy)
    hard.box((-1.979,s*1.028,1.327),(.349,.012,.043),accent)
hard.box((-1.943,0,1.365),(.303,2.02,.066),navy)
hard.box((-2.087,0,1.413),(.043,2.03,.044),aqua)
hard.box((-1.134,0,1.449),(.202,1.478,.056),ivory)
hard.box((-1.247,0,1.431),(.036,.542,.025),signal)

# Front face: inset radiators and four projector units.
hard.box((2.104,0,.674),(.084,1.882,.233),navy)
hard.box((2.106,0,.387),(.129,1.207,.298),trim)
hard.box((2.177,0,.394),(.021,1.094,.21),black)
hard.box((2.125,0,.208),(.212,1.98,.095),navy)
hard.box((2.148,0,.181),(.216,2.041,.035),accent)
hard.box((2.151,0,.674),(.022,.795,.164),black)
for i in range(-13,14):
    grille.box((2.19,i*.039,.397),(.015,.009,.193),iron)
for h in range(6):
    grille.box((2.201,0,.303+.035*h),(.009,1.089,.009),trim)
    grille.box((2.169,0,.607+.025*h),(.011,.768,.009),trim)
for s in (-1,1):
    hard.box((2.15,s*.697,.683),(.079,.501,.202),trim)
    for y in (.557,.771):
        details.rod((2.18,s*y,.686),(2.203,s*y,.686),.093,alloy,18)
        details.rod((2.203,s*y,.686),(2.217,s*y,.686),.079,black,18)
        details.rod((2.218,s*y,.686),(2.23,s*y,.686),.063,led,22,.054)
        details.rod((2.23,s*y,.686),(2.234,s*y,.686),.026,ivory,15)
    hard.box((2.197,s*.902,.678),(.02,.044,.132),amber)
    hard.box((2.143,s*.77,.405),(.083,.251,.218),navy)
    for i in range(4):
        grille.box((2.193,s*.769,.333+.047*i),(.027,.206,.018),trim)
    hard.box((2.192,s*.746,.545),(.021,.318,.014),led)
    hard.box((2.064,s*.976,.319),(.232,.072,.111),trim)
    hard.box((-2.028,s*.962,.311),(.167,.076,.103),navy)
hard.box((2.193,0,.655),(.014,.132,.037),accent)
# Rear lamps with dark breaks, exhaust tips, diffuser and tow eye.
hard.box((-2.102,0,.773),(.081,1.944,.264),trim)
hard.box((-2.147,0,.802),(.029,1.818,.084),black)
hard.box((-2.167,0,.849),(.026,1.838,.019),red)
hard.box((-2.133,0,.328),(.152,1.913,.194),navy)
hard.box((-2.143,0,.46),(.131,1.939,.047),accent)
hard.box((-2.156,0,.259),(.176,1.28,.178),black)
for j in range(-3,4):
    hard.box((-2.193,j*.166,.215),(.213,.022,.173),trim)
for s in (-1,1):
    for i in range(7):
        y = s*(.431+i*.073)
        hard.box((-2.172,y,.77),(.021,.051,.096),signal if i<4 else red)
        hard.box((-2.17,y,.696),(.018,.053,.013),amber if i>4 else red)
    details.rod((-2.191,s*.752,.293),(-2.283,s*.752,.293),.101,brass,20,.089)
    details.rod((-2.284,s*.752,.293),(-2.289,s*.752,.293),.075,black,20)
    details.rod((-2.197,s*.886,.571),(-2.216,s*.886,.571),.026,alloy,10)
lettering('SERRA',lambda u,v:(-2.174,-u,.757+v),.105,ivory,.135,.74)
hard.box((-2.116,0,.555),(.036,.434,.151),ivory)
lettering('38',lambda u,v:(-2.14,-u,.556+v),.108,navy,.153)
for x,y,z in ((2.233,-.506,.262),(-2.247,.472,.357)):
    details.path([(x,y+.057*cos(i*TAU/14),z+.057*sin(i*TAU/14)) for i in range(15)],.014,accent)
panels.bake('Pressed body • flared wings',body,car)
hard.bake('Aero kit • ducts & lamps',body,car,bevel=.012,seg=3)
details.bake('Fender lips • pins & seals',body,car)
grille.bake('Intercooler',body,car,bevel=.002,seg=1)
glazing.bake('Canopy',body,car)
decals.bake('Works livery • 38',body,car,shadow=False)

# Tubular safety cell, intercom helmets and the driver's steering input.
cabparts=Batch()
cabparts.box((.535,0,1.007),(.467,1.523,.095),trim)
cabparts.box((-.398,0,1.472),(1.18,1.30,.037),black)
cabparts.box((-1.345,0,1.026),(.62,1.54,.061),trim)
cabparts.rod((-.626,-.676,1.391),(-.626,.676,1.391),.029,ivory)
visor=solid('Smoked visor','0B151F',.19,.42,.46)
pilots=[]
for s in (-1,1):
    cabparts.path([(.647,.743*s,1.015),(.134,.639*s,1.402),(-.639,.638*s,1.399),
                   (-1.484,s*.723,1.011)],.028,ivory)
    cabparts.rod((-.61,.646*s,1.397),(-.624,.714*s,.941),.032,ivory)
    cabparts.rod((-.639,.602*s,1.384),(-1.457,-.631*s,1.051),.029,ivory)
    y=.373*s
    cabparts.oval((-.349,y,1.155),(.105,.21,.259),rubber)
    cabparts.oval((-.202,y,1.049),(.169,.207,.162),navy)
    for d in (-1,1):
        cabparts.rod((-.221,y+.105*d,1.179),(-.036,y+.076*d,.981),.024,accent)
    helm=Batch()
    helm.oval((0,0,0),(.151,.143,.155),ivory if s>0 else accent,24,14)
    helm.oval((.078,0,.008),(.104,.151,.076),visor,24)
    helm.oval((.085,0,-.064),(.095,.118,.061),ivory)
    for d in (-1,1):
        helm.rod((0,d*.135,0),(0,d*.15,0),.039,trim,12)
        helm.rod((0,d*.15,0),(0,d*.154,0),.021,gold,10)
    pilots.append((s,helm.bake('Driver' if s>0 else 'Navigator',body,car)))
wheel_center=V((.221,.373,1.078))
cabparts.rod((.513,.373,1.015),wheel_center,.042,trim)
cabparts.bake('Cage • seats & dashboard',body,car)
handwheel=Batch()
rim=[(0.,.155*cos(i*TAU/26),.155*sin(i*TAU/26)) for i in range(27)]
handwheel.path(rim,.015,rubber,8)
handwheel.rod((0,-.146,0),(0,.146,0),.014,iron)
handwheel.rod((0,0,0),(0,0,-.143),.015,iron)
handwheel.rod((-.025,0,0),(.024,0,0),.046,trim,12)
handwheel.rod((0,-.02,.156),(0,.02,.156),.018,accent)
arms=[]
for s in (-1,1):
    handwheel.oval((0,s*.151,.0),(.043,.037,.05),accent,12,6)
    b=Batch()
    b.rod((0,0,0),(0,0,1),.054,navy,12,.039)
    b.rod((0,0,.75),(0,0,.88),.045,ivory,12,.043)
    arm=b.bake('Racing suit • forearm',body,car)
    arm.rotation_mode='QUATERNION'
    arms.append((s,arm))
steer_rim=handwheel.bake('Suede steering wheel',body,car,wheel_center)

# A brief fuel-cut flash at the tailpipes, timed to the ignition transients.
firetip=solid('Hot exhaust','FF710D',.49,0.,0.,5.5)
core=solid('Exhaust core','FFE39A',.6,0.,0.,8.)
jets=[]
for s in (-1,1):
    b=Batch()
    b.rod((0,0,0),(-.34,.018*s,.021),.067,firetip,10,.004)
    for i in range(5):
        a=TAU*i/5.
        pt=V((0,.036*cos(a),.036*sin(a)))
        b.rod(pt,pt+V((-.198-.057*cos(3*a),.02*cos(a),.043*sin(a))),.032,core,7,.003)
    jets.append(b.bake('Overrun',body,car,(-2.289,s*.752,.293),shadow=False))
pop=bpy.data.lights.new('Exhaust spill','POINT')
pop.color=(1.,.209,.033)
pop.use_shadow=False
pop.shadow_soft_size=.4
obj('Overrun glint',pop,body,car,(-2.56,0.,.293))

# Tyre moulds, shoulders, ventilated brake hats, inset rally rims.
def lathe(b,section,mat,n=56,smooth=True):
    prev = None
    for y,r in section:
        row=[b.vert((r*cos(i*TAU/n),y,r*sin(i*TAU/n))) for i in range(n)]
        if prev is not None:
            b.bridge(prev,row,mat,smooth,rev=True)
        prev=row

def wheel_mesh(side):
    b=Batch()
    lathe(b,[(-.120,.215),(-.132,.24),(-.139,.290),(-.130,.336),
             (-.110,.354),(-.068,.361),(.068,.361),(.110,.354),(.130,.336),
             (.139,.290),(.132,.24),(.120,.215),(-.120,.215)],rubber)
    lathe(b,[(-.126,.199),(-.128,.221),(-.116,.23),(.116,.23),(.128,.221),
             (.126,.199),(-.126,.199)],ivory)
    for y in (-.13,.13):
        lathe(b,[(y,.242),(y*1.05,.247),(y,.253)],tread,48)
        lathe(b,[(y,.314),(y*1.06,.319),(y,.325)],tread,48)
    for i in range(44):
        for j in range(4):
            a=TAU*(i+.39*(j%2))/44
            u=V((cos(a),0,sin(a)))
            w=V((-sin(a),0,cos(a)))
            y=(j-1.5)*.0595
            q=.23 if y>0 else -.23
            axes=(u,Y*cos(q)+w*sin(q),w*cos(q)-Y*sin(q))
            b.box(u*(.359 if j in (1,2) else .353)+Y*y,(.013,.054,.032),tread,axes)
        a=i*TAU/44
        u=V((cos(a),0,sin(a)))
        w=V((-sin(a),0,cos(a)))
        if i%22<6:
            b.box(u*.292+Y*(side*.14),(.029,.006,.028),ivory if i%22<5 else accent,(u,Y,w))
        elif i%2==0:
            b.box(u*.284+Y*(side*.14),(.013,.004,.014),tread,(u,Y,w))
    b.rod((0,-.041,0),(0,.041,0),.179,iron,36)
    b.rod((0,-.105,0),(0,.105,0),.093,trim,24)
    b.rod((0,-.122,0),(0,.122,0),.077,ivory,24)
    b.rod((0,.119*side,0),(0,.138*side,0),.043,gold,16)
    for i in range(10):
        a=TAU*i/10
        u=V((cos(a),0,sin(a)))
        w=V((-sin(a),0,cos(a)))
        b.box(u*.137+Y*(side*.099),(.149,.046,.042),ivory,(u,Y,w))
        if i%2:
            h=u*.059+Y*(side*.124)
            b.rod(h,h+Y*(side*.015),.011,trim,7)
        for k in range(2):
            h=u*(.138+.017*k)+w*(.026*k)+Y*(side*.041)
            b.rod(h,h+Y*(side*.003),.006,black,6)
    return b

def contact_material():
    m,nt,out = material('Soft contact')
    transparent(m)
    attr=node(nt,'Attribute',-420,0,attribute_name='Tone')
    veil(nt,out,'140F14',attr.outputs['Fac'])
    return m

ao=contact_material()
def contact(parent,rx,ry,alpha,height,name):
    b=Batch()
    last=None
    for r,density in ((.002,alpha),(.42,alpha*.86),(.72,alpha*.47),(1.,0.)):
        row=[]
        for j in range(20):
            a=TAU*j/20
            row.append(b.vert((rx*r*cos(a),ry*r*sin(a),height),(density,)*3+(1.,)))
        if last:
            b.bridge(last,row,ao,rev=True)
        else:
            b.face(row,ao)
        last=row
    return b.bake(name,gear,parent,shadow=False)

wheels={}
for side in (-1,1):
    mould=wheel_mesh(side)
    master=None
    for front in (-1,1):
        ident=("Front" if front==1 else "Rear")+(" L" if side==1 else " R")
        pivot=obj(ident+' suspension',None,gear)
        if master is None:
            tire=mould.bake(ident+' • gravel',gear,pivot,bevel=.0027,seg=1)
            master=tire
        else:
            tire=master.copy()
            gear.objects.link(tire)
            tire.name=ident+' • gravel'
            tire.parent=pivot
        b=Batch()
        b.box((-.145,.06*side,.033),(.071,.054,.144),accent)
        b.box((-.146,.06*side,.028),(.084,.065,.067),accent)
        b.bake(ident+' caliper',gear,pivot,bevel=.01)
        contact(pivot,.35,.243,.86,-.348,ident+' footprint')
        wheels[(front,side)] = (pivot,tire)

belly=obj('Underfloor occlusion',None,gear)
contact(belly,2.55,1.296,.82,.035,'Underbody contact')
# A cool, wide bounce moves with the tracking rig.
bounce=bpy.data.lights.new('Camera bounce','AREA')
bounce.shape='RECTANGLE'
bounce.size,bounce.size_y=5.,2.
bounce.energy=345.
bounce.color=(.79,.9,1.)
bounce.use_shadow=False
beauty=obj('Tracking reflector',bounce,rig)
beauty.rotation_mode='QUATERNION'

camdata=bpy.data.cameras.new('35mm pursuit rig')
camdata.type='PERSP'
camdata.sensor_fit='HORIZONTAL'
camdata.sensor_width=36.
camdata.clip_start,camdata.clip_end=.057,650.
camdata.dof.use_dof=False
cam=obj('Canyon run • master',camdata,rig)
cam.rotation_mode='QUATERNION'
S.camera=cam
S.timeline_markers.new("SERRA 38",frame=1).camera=cam

def spline(t,points):
    # Time-parametric cubic with slope-limited interior tangents.
    if t<=points[0][0]: return points[0][1]
    if t>=points[-1][0]: return points[-1][1]
    def slope(k):
        a,b=points[k],points[k+1]
        return (b[1]-a[1])/(b[0]-a[0])
    def tangent(k):
        if k==0: return slope(0)
        if k==len(points)-1: return slope(k-1)
        l,r=slope(k-1),slope(k)
        return 0. if l*r<=0. else 2*l*r/(l+r)
    for k,((a,y0),(b,y1)) in enumerate(zip(points,points[1:])):
        if t<=b:
            u=(t-a)/(b-a)
            return (y0+(y1-y0)*u*u*(3-2*u)+(b-a)*u*(1-u)*
                    ((1-u)*tangent(k)-u*tangent(k+1)))

AZ=[(-.3,22),(0,29),(.92,42),(1.95,68),(2.90,94),(3.55,110),(4.38,132),(5.24,152),(6.18,178)]
DIST=[(-.2,6.81),(.05,6.33),(1.10,5.59),(2.22,5.78),(2.96,5.41),
      (3.62,5.49),(4.23,6.08),(5.02,6.20),(5.37,6.65),(6.21,12.38)]
HEIGHT=[(-.1,.63),(.73,.44),(1.61,.86),(2.41,.57),(3.13,.46),(4.25,1.08),
        (5.11,.756),(6.20,.36)]
LENS=[(-.2,36.),(.88,33.),(2.48,30.),(3.48,29.5),(4.29,32.),(5.27,35.),(6.2,37.)]
spin={k:0.0 for k in wheels}
prev_q=None
prior_softbox=None
for f in range(0,END+2):
    t=(f-1.)/FPS
    p0=track(t)
    yaw=angle(t)
    F,N=axis(yaw),axis(yaw+pi/2)
    contacts={k:wheelpos(t,*k) for k in wheels}
    dzx=sum(pt.z*a for (a,b),pt in contacts.items())/5.2
    dzy=sum(pt.z*b for (a,b),pt in contacts.items())/3.70
    height=sum(pt.z for pt in contacts.values())*.25
    gravel=.0031*sin(49*t)+.0026*sin(68.1*t+.8)+.0019*sin(32*t)
    landing=pulse(t,1.21,.135)+.81*pulse(t,3.50,.122)+.6*pulse(t,5.12,.12)
    load=step(.49,1.50,t)-step(3.59,4.61,t)
    roll=(.041*load-.014*pulse(t,.46,.16)+.011*pulse(t,1.37,.24)
          -.016*pulse(t,4.69,.18)+.004*sin(t*10.5))
    pitch=.025*brake(t)-.014*step(3.18,4.20,t)+.008*cut(t)+.004*sin(12*t)
    heave=.007*sin(t*11)+gravel-.016*landing-.006*load+.012*pulse(t,3.68,.13)
    car.location=(p0.x,p0.y,height+heave)
    car.rotation_euler=(dzy+roll,-dzx+pitch,yaw)
    key(car,f,'location','rotation_euler')
    for seat,helmet in pilots:
        helmet.location=(-.151,.373*seat-.022*load,1.258-heave*.35+.005*sin(14*t+seat))
        helmet.rotation_euler=(-roll*.65,.071+.059*brake(t)+.017*sin(17*t+seat),
                               -.70*slide(t)+.043*sin(4*t+seat))
        key(helmet,f,'location','rotation_euler')
    turn=-2.66*steering(t)
    steer_rim.rotation_euler.x=turn
    key(steer_rim,f,'rotation_euler')
    for s,arm in arms:
        elbow=V((-.138,.373+s*.171,1.06))
        hand=wheel_center+V((0,.151*s*cos(turn),.151*s*sin(turn)))
        arm.location=elbow
        arm.rotation_quaternion=(hand-elbow).to_track_quat('Z','Y')
        arm.scale.z=(hand-elbow).length
        key(arm,f,'location','rotation_quaternion','scale')
    flash=.68*pulse(t,.633,.023)+.64*pulse(t,2.372,.025)+pulse(t,4.854,.026)+.44*pulse(t,4.902,.013)
    for j,jet in enumerate(jets):
        v=.0001+flash*(.86+.16*cos(j+f*3))
        jet.scale=(v,sqrt(v),sqrt(v))
        key(jet,f,'scale')
    pop.energy=flash*91.
    key(pop,f,'energy')
    belly.location=(p0.x,p0.y,height)
    belly.rotation_euler=(dzy,-dzx,yaw)
    key(belly,f,'location','rotation_euler')
    for k,(pivot,tire) in wheels.items():
        axle,ss=k
        hub=contacts[k]
        wheel_yaw=wheelangle(t,*k)
        prev=wheelpos(t-1/FPS,*k)
        ds=(hub-prev).dot(axis(wheelangle(t-.5/FPS,*k)))
        wheelspin=(1.+(.279 if axle<0 else .036)*skid(t)*(1.-.77*brake(t))
                   -.115*brake(t)+(.08 if axle<0 else .018)*step(3.6,4.34,t))
        spin[k]+=ds*wheelspin/.36
        pivot.location=hub+Z*(.358+.00165*sin(72*t+2*axle+ss))
        pivot.rotation_euler=(dzy+ss*.016+roll*.24,0.,wheel_yaw)
        tire.rotation_euler.y=spin[k]
        key(pivot,f,'location','rotation_euler')
        key(tire,f,'rotation_euler')
    stop=signal.node_tree.nodes['Finish'].inputs['Emission Strength']
    stop.default_value=1.6+10.5*brake(t)
    key(stop,f,'default_value')
    # The camera runs on the inside of the bend, clear of the thrown outer roost.
    az=heading(t)+math.radians(spline(t,AZ))
    radial=axis(az)
    sideways=axis(az-pi/2)
    r=spline(t,DIST)
    amp=1.+.51*load
    shake=amp*(.009*sin(31*t)+.005*sin(51*t+.1)+.013*sin(15*t))
    loc=ground(p0+r*radial+sideways*(.037*sin(6*t)+shake),spline(t,HEIGHT)+shake)
    offset=spline(t,[(-.2,-.30),(.77,.16),(1.85,.32),(2.90,-.18),
                     (3.67,-.14),(4.74,.18),(5.63,.0),(6.15,-.32)])
    target=p0+sideways*(offset+.01*sin(19.3*t))
    target.z+=.774+.076*sin(3.31*t)+.49*step(5.08,6.21,t)+.008*sin(38*t)
    rollcam=(.016*sin(5.1*t)-.042*pulse(t,1.04,.53)
             +.048*pulse(t,2.56,.85)-.027*pulse(t,4.16,.46)+.0029*sin(31.4*t))
    q=(target-loc).to_track_quat('-Z','Y')@Quaternion(Z,rollcam)
    if prev_q is not None and q.dot(prev_q)<0.:
        q.negate()
    prev_q=q.copy()
    cam.location,cam.rotation_quaternion=loc,q
    camdata.lens=spline(t,LENS)
    key(cam,f,'location','rotation_quaternion')
    key(camdata,f,'lens')
    beauty.location=p0+3.1*radial+Z*3.9+sideways*1.7
    softbox=(p0-beauty.location).to_track_quat('-Z','Y')
    if prior_softbox is not None and softbox.dot(prior_softbox)<0.:
        softbox.negate()
    prior_softbox=softbox.copy()
    beauty.rotation_quaternion=softbox
    key(beauty,f,'location','rotation_quaternion')

# Compacted shale, pale broken aggregate and a dust-stained shoulder.
asphalt=solid('Compacted shale','93776B',.9)
nt=asphalt.node_tree
p=nt.nodes['Finish']
pc=node(nt,'NewGeometry',-1400,180).outputs['Position']
tone=node(nt,'Attribute',-955,360,attribute_name='Tone').outputs['Color']
wide=noise(nt,pc,.52,5,-1130,120)
sand=noise(nt,pc,11.7,4,-1130,-160)
chip=noise(nt,pc,57,2,-1130,-440)
pools=ramp(nt,wide,[(.22,'655453'),(.54,'CAC0B6'),(.82,'FFFFF6')],-855,120)
base=mix(nt,tone,pools,.75,-500,270,'MULTIPLY')
minerals=ramp(nt,sand,[(.255,'34343C'),(.49,'B4AEAF'),(.59,'FAF4E9'),(.73,'524944')],-845,-150)
base=mix(nt,base,minerals,.57,-285,188,'MULTIPLY')
fleck=ramp(nt,chip,[(.291,'574A48'),(.461,'919298'),(.60,'F1E7D8'),(.684,'FFFFFF')],-670,-410)
base=mix(nt,base,fleck,.49,-80,120,'MULTIPLY')
inp(nt,p,'Base Color',base)
bump(nt,p,mathnode(nt,'ADD',chip,sand,-340,-280),.30,.011)
aerial(nt,p,.0043)

def tint(c,v):
    return (c[0]*v,c[1]*v,c[2]*v,1.)
def lerpc(a,b,u):
    return tuple(x+(y-x)*u for x,y in zip(a,b))

soil=rgb('D19265')
hardpack=rgb('A79081')
apron=rgb('D9AA7B')
lane=Batch()
prev=None
cross=[-17,-13,-10,-8,-7.2,-6.55,-6.25,-6.,-5.75,-5.4,-5.12,-4.95,-4.82,
       -4.6,-4.32,-4.,-3.65,-3.3,-3.08,-2.90,-2.53,-2.18,-1.87,-1.47,-1.08,-.77,-.54,-.28]
cross=cross+[0.]+[-a for a in reversed(cross)]
for j in range(-360,1081):
    t=j/120.
    row=[]
    for y in cross:
        a=abs(y)
        b=y+.151*sin(2.4*t+.3*y)+.054*sin(9.1*t-.34*y)+U(-.039,.039)
        edge=step(4.04,6.12,a+.16*sin(t*5+y)+U(-.15,.15))
        col=lerpc(hardpack,apron,edge)
        col=lerpc(col,soil,step(5.8,7.68,a))
        c=.965+.084*sin(5.25*y+1.1*sin(t*2.7))+.047*sin(11*y-.9*sin(2.8*t))
        c-=.215*(pulse(a,1.17,.34)+pulse(a,3.08,.35))
        c+=.116*pulse(a,4.94,.115)*(.7+.68*sin(7*t))
        z=step(5.36,8.2,a)*(.044+.051*sin(4.3*t+.4*y)+U(-.014,.018))
        z+=step(7.6,14.,a)*(.24+.158*sin(1.8*t+.3*y)+U(-.047,.067))
        row.append(lane.vert(street(t,b,z),tint(col,c*U(.936,1.06))))
    if prev:
        lane.bridge(prev,row,asphalt,True,False,True)
    prev=row
lane.bake('SS-38 | the bend',road)
plain=Batch()
for j in range(71):
    y=j*7.-216
    row=[]
    for i in range(71):
        x=i*7.-215
        row.append(plain.vert((x,y,U(-.82,-.45)),tint(soil,U(.84,1.12))))
    if j: plain.bridge(prev,row,asphalt,True,False,True)
    prev=row
plain.bake('Desert floor',desert)

# Four independent track centres. Each vertex records a birth time, transverse
# tread pressure and edge wear. The keyed shader reveals the print at contact.
tracks,nt,out=material("Fresh rubber and torn gravel")
transparent(tracks)
attr=node(nt,'Attribute',-1150,70,attribute_name='Tone')
split=node(nt,'SeparateXYZ',-912,70)
inp(nt,split,0,attr.outputs['Color'])
clock=node(nt,'Value',-920,280).outputs[0]
for f in (0,END+1):
    clock.default_value=(f+60.)/300.
    key(clock,f,'default_value')
age=mathnode(nt,'SUBTRACT',clock,split.outputs['X'],-687,260)
alive=mathnode(nt,'MULTIPLY',age,1300.,-500,250,True)
coord=node(nt,'NewGeometry',-1140,-235).outputs['Position']
grain=noise(nt,coord,17.,3,-860,-228)
fac=mathnode(nt,'MULTIPLY',grain,1.84,-550,-185,True)
fac=mathnode(nt,'MULTIPLY',fac,split.outputs['Y'],-325,-57)
fac=mathnode(nt,'MULTIPLY',fac,alive,-105,0,True)
veil(nt,out,'281B1A',fac,.74)
for a,b in wheels:
    trace=Batch()
    prev=None
    for j in range(-108,END*3+4):
        f=j/3.
        t=(f-1)/FPS
        q=wheelpos(t,a,b)
        travel=(wheelpos(t+.004,a,b)-wheelpos(t-.004,a,b)).normalized()
        lat=V((-travel.y,travel.x,0))
        drift=skid(t)
        weight=(.14+.38*drift+.23*brake(t) if a>0 else .21+.565*drift)
        weight*=1.-b*.15*drift
        half=(.119+(.022 if a>0 else .083)*drift)*U(.952,1.067)
        row=[]
        for k,(v,pressure) in enumerate([(-1.13,0.),(-.91,.7),(-.68,.85),(-.56,.51),
                                           (-.48,.94),(.06,.83),(.21,.45),(.36,.89),(.83,.86),(1.1,0.)]):
            point=q+lat*(half*(v+U(-.037,.037)))
            depth=weight*pressure*U(.78,1.1)*(.81 if (j+k)%4==1 else 1.)
            row.append(trace.vert(ground(point,.008+.0014*(a+1)),((f-.14+60.)/300.,depth,.0,1.)))
        if prev: trace.bridge(prev,row,tracks,False,False,True)
        prev=row
    trace.bake('Slide mark '+str((a,b)),trail,shadow=False)

# Stratified sandstone. A continuous mineral pattern runs through separate
# rock masses; shelf edges and erosion channels are geometry, not displacement.
strata=solid('Red beds | ochre, hematite, clay','B35232',.92)
nt=strata.node_tree
p=nt.nodes['Finish']
pos=node(nt,'NewGeometry',-1610,150).outputs['Position']
tag=node(nt,'Attribute',-510,335,attribute_name='Tone').outputs['Color']
geo=node(nt,'SeparateXYZ',-1380,350)
inp(nt,geo,0,pos)
n=noise(nt,pos,.11,4,-1400,0)
rind=noise(nt,pos,2.4,4,-1380,-290)
st=mathnode(nt,'MULTIPLY',n,1.23,-1160,88)
st=mathnode(nt,'ADD',st,geo.outputs['Z'],-964,185)
st=mathnode(nt,'MULTIPLY',st,.164,-785,115)
st=mathnode(nt,'FRACT',st,0.,-590,78)
bands=ramp(nt,st,[(0,'9A4028'),(.058,'B95A35'),(.096,'E2804D'),(.121,'AB4932'),
                 (.358,'C45B38'),(.413,'D67444'),(.427,'F3975B'),(.493,'AC482B'),
                 (.667,'9C412B'),(.814,'D37241'),(.862,'E9915C'),(.915,'B45837'),(1.,'9A4028')],-335,80)
mottled=ramp(nt,rind,[(.22,'6A4D47'),(.632,'FFE2C4'),(.84,'AC8471')],-714,-248)
stonecol=mix(nt,bands,mottled,.4,-67,104,'MULTIPLY')
stonecol=mix(nt,stonecol,tag,1.,146,146,'MULTIPLY')
inp(nt,p,'Base Color',stonecol)
bump(nt,p,rind,.38,.064)
aerial(nt,p,.0062)
talusm=[solid('Shale %02d'%i,c,.925) for i,c in enumerate(
     ('733F35','9C5137','BF704D','DC9462','AC6651','DBA276','835548','ECBA89'))]
for m in talusm:
    aerial(m.node_tree,m.node_tree.nodes['Finish'],.0055)

def monolith(b,x,y,rx,ry,h,rot=0.,plain_top=False):
    sides=rng.randrange(13,23)
    u,v=axis(rot),axis(rot+pi/2)
    phase=U(0.,TAU)
    f=U(.84,1.18)
    shape=[]
    for j in range(sides):
        a=(j+U(-.14,.14))*TAU/sides
        shape.append((u*(rx*math.copysign(abs(cos(a))**.72,cos(a)))+
                      v*(ry*math.copysign(abs(sin(a))**.72,sin(a))),
                      U(.865,1.117),U(.69,1.083),U(-.025,.025)))
    steps=[(-.1,1.31,.65),(.094,1.18,.77),(.21,1.02,.93),(.268,.91,.86),
           (.279,.941,1.07),(.32,.915,1.04),(.34,.826,.9),(.552,.792,1.03),
           (.602,.744,.79),(.607,.783,1.06),(.634,.778,1.),(.65,.719,.86),
           (.879,.705,1.03),(.922,.667,.85),(.927,.708,1.12),(.974,.696,1.04),(1.,.646,1.12)]
    if plain_top:
        steps=[(-.14,1.32,.71),(.2,.99,.81),(.66,.87,.99),(.76,.8,.84),(.83,.86,.97),(.95,.754,1.04),(1.,.68,1.1)]
    tip=V((U(-.16,.16)*rx,U(-.17,.17)*ry,0.))
    last=None
    for idx,(t,r,value) in enumerate(steps):
        row=[]
        for j,(off,xf,shade,dz) in enumerate(shape):
            a=j*TAU/sides
            z=-.81+h*(t+dz+.023*sin(phase+a)+.01*sin(3*a+.5*t))
            size=r*(xf+.033*sin(11*t+a*4+phase)+U(-.013,.013))
            pt=V((x,y,z))+off*size+tip*t
            row.append(b.vert(pt,tint((1.,1.,1.),shade*value*f)))
        if last: b.bridge(last,row,strata)
        last=row
    b.face(row,strata)

# A receding wall around the turn, outcrops behind the start, and paired
# mesas framing the sunlit gap at stage exit.
walls=Batch()
for x,y,rx,ry,h in [
    (-85,-11,21,15,36),(-57,-30,14,12,26),(-34,-35,20,14,29),
    (-12,-27,12,11,18),(9,-28,12,10,17),(26,-52,16,21,43),
    (43,-42,10,14,32),(58,-46,8,11,25),(62,-25,8,6,16),
    (82,-24,11,11,29),(97,-6,17,11,38),(104,16,19,14,36),
    (103,39,13,12,22),(115,58,18,17,34),(117,85,15,20,30),
    (97,106,11,16,23),(89,126,14,10,27),(77,151,8,8,27),
    (69,154,5,6,21),(81,181,20,21,35),(4,134,13,11,31),
    (16,123,6,8,19),(23,159,6,6,20),(-12,87,19,20,34),
    (-77,23,19,15,26),(-34,27,13,11,14)]:
    monolith(walls,x,y,rx,ry,h,U(-.34,.34))
    for _ in range(4):
        a=U(0,TAU)
        monolith(walls,x+.69*rx*cos(a),y+.63*ry*sin(a),rx*U(.21,.45),
                 ry*U(.24,.51),h*U(.45,1.08),a)
for i in range(41):
    a=TAU*i/41.
    monolith(walls,34+192*cos(a),38+191*sin(a),U(16,35),U(13,25),
             U(16,39),a,True)
walls.bake('Cathedral peaks • horizon',desert)
buttes=Batch()
for i in range(56):
    t=-1.68+.163*i+U(-.036,.036)
    radius=U(3.3,7.22)
    loc=street(t,-U(15.6,23.3)-radius*.61)
    h=(U(8.5,17.) if i%8 in (0,1,2,3) else U(2.6,7.))
    monolith(buttes,loc.x,loc.y,radius,U(3.2,6.4),h,heading(t))
    for _ in range(2):
        q=street(t+U(-.11,.11),-U(12.6,16.2))
        monolith(buttes,q.x,q.y,U(2.,4.1),U(1.6,3.3),h*U(.20,.82),heading(t),True)
for i in range(32):
    t=U(-1.4,7.8)
    loc=street(t,U(14.5,18.5))
    monolith(buttes,loc.x,loc.y,U(2.7,5.2),U(2.5,4.9),U(1.15,4.5),heading(t),True)
buttes.bake('Cut bank & fins',desert)

def stone(b,p,r,m,tall=1.):
    a=U(0,TAU)
    u,v=axis(a)*r,axis(a+pi*.5)*r*U(.48,.96)
    height=U(.52,1.09)*tall*r
    n=rng.choice([4,5,6])
    bot,top=[],[]
    for i in range(n):
        w=u*cos(TAU*i/n)+v*sin(TAU*i/n)
        bot.append(b.vert(p+w*U(.85,1.17)-Z*(.2*height)))
        top.append(b.vert(p+w*U(.42,.85)+Z*(height*U(.76,1.139))+u*.115))
    b.bridge(bot,top,m)
    b.face(top,m)

rocks=Batch()
for s in (-1,1):
    for i in range(845):
        t=U(-1.45,7.47)
        d=U(8.4 if s>0 else 7.24,14.85)
        r=U(.123,.33)+1.476*rng.random()**3
        stone(rocks,street(t,s*d,.075),r,rng.choice(talusm[:6]),U(.73,1.47))
    for i in range(2390):
        t=U(-.7,6.96)
        d=U(4.82,9.)
        r=.026+.187*rng.random()**2
        stone(rocks,street(t,s*d,.038*step(5.5,7.4,d)),r,rng.choice(talusm))
rocks.bake('Loose shale',brush)
grit=Batch()
for i in range(5700):
    t=U(-.58,6.64)
    d=U(-5.73,5.73)
    if abs(d-line(t))<1.26 and rng.random()>.4: continue
    pt=street(t,d,.003)
    r=.005+.034*rng.random()**2+.028*step(3.8,5.72,abs(d))
    u=axis(U(0,TAU))*r
    v=V((-u.y,u.x,0))*.61
    m=rng.choice(talusm)
    a,b,c,d=[grit.vert(q) for q in (pt-u-v,pt+u,pt+v,pt+Z*r*.59)]
    for face in ((a,b,d),(b,c,d),(c,a,d)):
        grit.face(face,m)
grit.bake('Exposed aggregate',road,shadow=False)

# Desert rosettes with bent, folded blades. Keep the inside camera corridor clear.
leaf=[solid('Yucca '+str(i),c,.74) for i,c in enumerate(
    ['3C4838','696637','91824A','C79852','D1A85F','686C4D'])]
plants=Batch()
for i in range(382):
    s=rng.choice((-1,-1,1))
    t=U(-1.1,7.27)
    d=U(7.9 if s>0 else 6.69,12.7)
    plant=street(t,d*s,.025)
    scale=U(.33,1.04)
    for j in range(18):
        a=2.4*j+i
        v=axis(a)
        w=axis(a+pi*.5)*U(.02,.079)*scale
        L=U(.49,1.05)*scale
        tilt=U(.15,1.33)
        mid=plant+(v*sin(tilt)+Z*cos(tilt))*(L*.59)
        tip=plant+(v*sin(tilt+.13)+Z*cos(tilt+.13))*L
        m=rng.choice(leaf[:3] if tilt<.75 else leaf[1:])
        p,q,r,h,e=[plants.vert(wp) for wp in (plant,mid-w,mid+w,mid+Z*.023,tip)]
        for face in ((p,q,h),(p,h,r),(q,e,h),(h,e,r)):
            plants.face(face,m)
    if i%5==0:
        end=plant+Z*scale*1.52
        plants.rod(plant,end,.021*scale,leaf[1],5,.008)
        for j in range(9):
            start=end-Z*(scale*(.064+j*.041))
            plants.rod(start,start+axis(j*2.4)*(.111*scale)+Z*(scale*.127),
                       .031*scale,leaf[4],5,.012)
for i in range(1450):
    s=rng.choice((-1,1))
    t=U(-.82,7.15)
    d=U(7.35 if s>0 else 5.81,9.92)
    start=street(t,d*s,.012)
    sc=U(.104,.531)
    for j in range(7):
        q=start+axis(j*2.4)*(.19*sc)
        w=axis(1.571+j*2.4)*sc*.078
        tip=start+axis(j*2.4)*(sc*U(.3,.93))+Z*(sc*U(.54,1.1))
        plants.poly([q-w,q+w,tip],rng.choice(leaf[1:5]))
plants.bake('Yucca & straw',brush)

# Roadside silhouettes and racing chevrons, all on the outside of the curve.
yellow=solid('Reflector yellow','FFB912',.32,.12,.05,.21)
post=solid('Weathered steel','82736A',.66,.51)
markers=Batch()
for i in range(-7,26):
    t=i*.313+.025
    a=heading(t)
    F,N=axis(a),axis(a+pi*.5)
    root=street(t,-6.17,-.07)
    markers.box(root+Z*.476,(.098,.112,.952),ivory,(F,N,Z))
    markers.box(root+Z*.797,(.105,.12,.146),trim,(F,N,Z))
    markers.box(root+Z*.795-F*.055,(.014,.093,.064),accent,(F,N,Z))
    if i%2:
        root=street(t,8.44,-.096)
        markers.box(root+Z*.517,(.112,.118,1.034),ivory,(F,N,Z))
        markers.box(root+Z*.859,(.117,.126,.14),navy,(F,N,Z))
for t in (.29,.85,1.37,1.82,2.26,2.71,3.15,3.59,4.04,4.54):
    root=street(t,-6.94)
    a=heading(t)-.41
    F,N=axis(a),axis(a+pi*.5)
    markers.box(root+Z*.756,(.088,.076,1.73),post,(F,N,Z))
    p=root+Z*1.48
    markers.box(p,(.089,1.15,.871),trim,(F,N,Z))
    markers.box(p-F*.05,(.024,1.09,.81),yellow,(F,N,Z))
    for dy in (-.223,.218):
        markers.poly([p-F*.065+N*(u+dy)+Z*v for u,v in
                      ((-.226,.349),(-.013,.349),(.237,0),(-.013,-.349),
                       (-.226,-.349),(.02,0))],black)
    for dy in (-.474,.474):
        pt=p+N*dy-F*.062
        markers.rod(pt,pt-F*.009,.023,alloy,7)
markers.bake('Delineators & corner warnings',road,bevel=.006,seg=1)

# Drifting mineral dust. Closed, deform-free, soft-edged 3D puffs with local
# noise, baked transforms and per-object opacity. No domain or volume cache.
dust,nt,out=material('Backlit red dust')
transparent(dust)
tc=node(nt,'TexCoord',-1370,240)
oi=node(nt,'ObjectInfo',-1420,-350)
ng=node(nt,'NewGeometry',-1370,-14)
facing=node(nt,'VectorMath',-1005,-12,operation='DOT_PRODUCT')
inp(nt,facing,0,ng.outputs['Normal'])
inp(nt,facing,1,ng.outputs['Incoming'])
fade=mathnode(nt,'ABSOLUTE',facing.outputs['Value'],0.,-794,-9)
fade=mathnode(nt,'POWER',fade,1.78,-611,-20)
tex=node(nt,'TexNoise',-1080,307)
tex.noise_dimensions='4D'
inp(nt,tex,'Vector',tc.outputs['Object'])
inp(nt,tex,'Scale',2.08)
inp(nt,tex,'W',mathnode(nt,'MULTIPLY',oi.outputs['Random'],9.,-1260,-526))
inp(nt,tex,'Detail',4.)
inp(nt,tex,'Roughness',.688)
turb=mathnode(nt,'SUBTRACT',tex.outputs['Fac'],.24,-803,299)
turb=mathnode(nt,'MULTIPLY',turb,3.3,-601,235,True)
fade=mathnode(nt,'MULTIPLY',fade,turb,-411,16)
fade=mathnode(nt,'MULTIPLY',fade,oi.outputs['Alpha'],-210,-3,True)
sep=node(nt,'SeparateXYZ',-759,531)
inp(nt,sep,0,tc.outputs['Generated'])
warm=ramp(nt,sep.outputs['Z'],[(0.,'905335'),(.26,'BE7950'),(.56,'E39355'),
                            (.864,'FFD49C'),(1.,'FFE8B3')],-450,485)
color=mix(nt,warm,'FFC590',tex.outputs['Fac'],-111,319)
veil(nt,out,color,fade,1.22)

puffgeo=Batch()
last=None
for j in range(11):
    a=-1.546+j*3.092/10
    row=[]
    for k in range(14):
        b=TAU*k/14
        rad=1.+.071*sin(3*b+2*a)+.054*sin(4*a-4*b)
        row.append(puffgeo.vert((rad*cos(a)*cos(b),rad*cos(a)*sin(b),rad*sin(a))))
    if last:
        puffgeo.bridge(last,row,dust,True)
    else:
        puffgeo.face(row[::-1],dust,True)
    last=row
puffgeo.face(last,dust,True)
cloud_master=None
serial=0
for front,side in wheels:
    t0=-.66
    while t0<6.:
        intensity=skid(t0)
        t0+=U(.045,.081) if front==-1 else U(.101,.166)
        if front>0 and intensity<.19: continue
        serial+=1
        if cloud_master is None:
            puff=puffgeo.bake('Roost %03d'%serial,trail,shadow=False)
            cloud_master=puff.data
        else:
            puff=obj('Roost %03d'%serial,cloud_master,trail)
            option(puff,'visible_shadow',False)
        root=wheelpos(t0,front,side)
        theta=angle(t0)
        F,N=axis(theta),axis(theta+pi/2)
        root+=N*(side*U(.011,.145))-F*.12
        sidevel=side*U(.74,2.19)-U(1.48,3.54)*intensity
        air=F*U(.25,4.55)+N*sidevel+V((.36,.16,0))
        life=U(.73,1.52)*(.81+.31*intensity)
        rad=U(.59,1.35)*(.65+.46*intensity)
        strength=U(.44,.86)*(.158+.85*intensity)
        if front==1:
            strength*=.62
            rad*=.71
        if side>0:
            strength*=.69
            rad*=.86
        stretch=U(1.04,1.67)
        rise=U(.43,1.32)
        twist=U(-1.4,1.4)
        for u,opacity in ((0.,0.),(.045,.85),(.125,1.),(.27,.81),(.51,.545),(.75,.27),(1.,0.)):
            age=u*life
            point=root+air*(1.-exp(-age*2.5))*.4+V((.4,-.69,0))*age
            size=rad*(.107+1.12*(1-exp(-2.68*u)))
            puff.location=ground(point,.119+rise*age*(.56+.32*intensity)+size*.132)
            puff.scale=(size*stretch,size*.86,size*(.62+u*.29))
            puff.rotation_euler=(u*twist,.27*sin(u*4+twist),theta+u*twist*.4)
            puff.color=(1,1,1,strength*opacity)
            key(puff,1+FPS*(t0+age),'location','rotation_euler','scale','color')
        # Exclude aged, invisible clouds from the transparent pass.
        start=1+t0*FPS
        finish=1+(t0+life)*FPS
        for k,hide in ((math.floor(start)-2,True),(math.floor(start)-1,False),
                        (math.ceil(finish)+1,False),(math.ceil(finish)+2,True)):
            puff.hide_render=hide
            puff.hide_viewport=hide
            key(puff,k,'hide_render','hide_viewport')

# Gravel is a single mesh. Each shard has its own launch velocity, spin, time
# of impact and restitution. A compact shape-key bake makes the motion portable.
stones=Batch()
chips=[]
hits=[]
for front,side in wheels:
    for j in range(-4,92,1 if front<0 else 2):
        t0=(j*2.)/FPS
        k=skid(t0)
        if front>0 and k<.25: continue
        yaw=angle(t0)
        F,N=axis(yaw),axis(yaw+pi/2)
        patch=wheelpos(t0,front,side)-F*.114
        for i in range(2+int(k*(6 if front<0 else 2))):
            start=patch+N*U(-.12,.12)
            radius=U(.006,.024)*(.91+.34*k)
            if i==0: radius*=1.66
            zspeed=U(1.05,4.71)*(.51+.66*k)
            v=-F*U(.33,5.84)+N*(U(.15,3.6)*side-U(.7,4.1)*k)
            first=2*zspeed/9.81
            if radius>.023:
                hits.append((t0+.014,side,radius*23))
                hits.append((t0+first,side,radius*10))
            u=axis(U(-pi,pi))
            v2=V((-u.y,u.x,0))*U(.48,.81)
            shape=[u,v2,-u,-v2,Z*U(.53,1.13),-Z*.55]
            a=[stones.vert(start+q*radius) for q in shape]
            m=rng.choice(talusm)
            for h in range(4):
                stones.face((a[h],a[(h+1)%4],a[4]),m)
                stones.face((a[(h+1)%4],a[h],a[5]),m)
            chips.append((t0,start,v,zspeed,first,radius,shape,U(-19,19)))
spray=stones.bake('Ballistic gravel • two impacts',trail)
spray.shape_key_add(name='Basis',from_mix=False)
for f in range(-1,END+4,2):
    t=(f-1)/FPS
    xyz=[]
    for born,pt,v,vz,bounce_time,radius,shape,spin_rate in chips:
        age=t-born
        dt=clamp(age,0.,bounce_time*1.43)
        if dt<=bounce_time:
            z=vz*dt-4.905*dt*dt
            lateral=dt
        else:
            u=dt-bounce_time
            z=max(0.,.43*vz*u-4.905*u*u)
            lateral=bounce_time+.63*u
        pos=ground(pt+v*lateral,max(0.,z)+radius*.62)
        size=radius*step(-.062,.002,age)*(1-step(bounce_time*1.43+.02,bounce_time*1.43+.38,age))
        if size<.000001:
            xyz.extend([tuple(pos)]*6)
        else:
            rot=Quaternion((.39,.89,.15),dt*spin_rate)
            xyz.extend(tuple(pos+(rot@vec)*size) for vec in shape)
    kb=spray.shape_key_add(name='t%03d'%f,from_mix=False)
    kb.data.foreach_set('co',np.asarray(xyz,dtype=np.float32).ravel())
    for jf,value in ((f-2,0.),(f,1.),(f+2,0.)):
        kb.value=value
        key(kb,jf,'value')

# Five-cylinder, four-stroke turbo. The crank clock, exhaust pulses, gearbox,
# loose stone impacts and the reflected tails are synthesised at the final rate.
def soundtrack(path):
    sr=SR
    count=sr*6
    t=np.arange(count,dtype=np.float64)/sr
    random_audio=np.random.default_rng(38052)
    control=np.arange(-10,321,dtype=np.float64)/50.
    def envelope(fn):
        return np.interp(t,control,[fn(float(x)) for x in control])
    def curve(points):
        return envelope(lambda x:spline(x,points))
    def peak(c,w):
        return np.exp(-((t-c)/w)**2)
    def phase(freq):
        return (TAU/sr)*np.cumsum(freq)
    def filtered(lo,hi):
        white=random_audio.normal(0.,1.,count)
        bins=np.fft.rfftfreq(count,1./sr)
        spec=np.fft.rfft(white)
        filt=(1.-np.exp(-(bins/lo)**4))*np.exp(-(bins/hi)**4)
        result=np.fft.irfft(spec*filt,n=count)
        return result/max(1e-8,result.std())
    def delay(a,n):
        b=np.zeros_like(a)
        b[n:]=a[:-n]
        return b
    dist=curve(DIST)
    away=np.gradient(dist)*sr
    doppler=343./(343.+away)
    view=curve(AZ)*(pi/180.)-envelope(lambda x:angle(x)-heading(x))
    rear=(1.-np.cos(view))*.5
    gain=(5.55/np.maximum(dist,4.8))**.81
    slip=envelope(skid)
    load=envelope(brake)
    lift=envelope(cut)
    throttle=curve([(-.2,.93),(.11,.81),(.32,.17),(.56,.29),(.76,.88),
                    (.96,.46),(1.22,.9),(1.82,1.),(2.23,.84),(2.38,.57),
                    (2.54,.98),(2.96,.86),(3.42,.96),(3.78,.81),
                    (4.12,1.),(4.7,.97),(4.85,.47),(4.96,1.),(6.2,1.)])
    throttle*=1.-.86*lift
    rpm=curve([(-.2,6610),(0,7020),(.14,7130),(.47,5540),(.62,5120),
               (.786,7040),(1.05,5920),(1.26,6560),(1.68,7460),(1.92,7630),
               (2.25,7000),(2.397,6060),(2.55,6910),(2.94,7550),(3.23,7200),
               (3.57,6790),(3.92,7090),(4.44,7650),(4.73,7990),
               (4.85,7130),(4.96,5810),(5.31,6290),(5.93,7280),(6.25,7690)])
    rpm+=.0019*rpm*filtered(3.,30.)+(11.+31.*slip)*np.sin(41*t+.6*np.sin(9*t))
    crank=phase(rpm*doppler/60.)
    fire=crank*2.5+.026*np.sin(crank)+.042*np.sin(.5*crank+.22)
    pressure=(1.+.099*np.sin(.5*crank+.3)+.063*np.cos(1.5*crank+.09)+.032*filtered(14.,79.))
    base=.37*np.sin(crank+.23)+.24*np.sin(.5*crank-.41)+.19*np.cos(1.5*crank)
    pulses=np.zeros_like(t)
    for h in range(1,25):
        hz=h*rpm/24.
        pipe=(.55+1.19*np.exp(-((hz-486.)/160.)**2)+.76*np.exp(-((hz-1170.)/276.)**2)
              +.53*np.exp(-((hz-2520.)/539.)**2))
        strength=(h**(-.85))*pipe*(.53+.47*throttle)**(.125*h)
        pulses+=strength*np.sin(fire*h+.195*h+.47*math.sin(h*1.73))
    engine=(.475+.82*throttle)*(1.-.55*lift)
    intake=np.tanh(.74*pulses*pressure+.58*base+.18*np.sin(2*crank+.3))
    exhaust=np.tanh(1.21*pulses*pressure+.91*base+.14*filtered(62.,392.)*(.6+.45*np.sin(fire)))
    engine*=intake*(1.-rear)+exhaust*(.48+.83*rear)
    engine+=.045*filtered(850.,4200.)*(.6+throttle)*(.54+.5*np.cos(fire))
    gearphase=phase((rpm*.139+82.)*doppler)
    gearbox=.071*np.sin(gearphase+.22*np.sin(crank))+.018*np.sin(2.*gearphase)
    whistle=phase((1300.+rpm*.204+228.*throttle)*doppler)
    turbo=(.036*np.sin(whistle)+.027*np.sin(whistle*1.024))*(.3+.7*throttle)
    flutter=sum(peak(c+.052,.108) for c in (.56,2.33,4.80))
    turbo+=.143*filtered(2700.,6700.)*flutter*(.64+.35*np.sin(139.*t+2.*np.sin(37*t)))
    motor=(engine+gearbox+turbo)*gain
    # The high axle scrub comes and goes with wheel slip. A broad, rougher
    # component carries the sound of the stones even during short lifts.
    slide_f=phase((805.+185.*slip+83.*np.sin(6.*t)+36.*filtered(5.,42.))*doppler)
    scrub=(.094*np.sin(slide_f)+.058*np.sin(slide_f*1.339)+.107*filtered(612.,2030.))
    scrub*=slip**1.42*(1.+.22*filtered(2.2,24.))
    road_noise=(.091*filtered(38.,184.)+.044*filtered(193.,1560.))*(.67+.65*slip)
    gravel_level=(.036+.086*slip)*gain
    wide=(.65+.35*np.cos(view))
    left=(motor+.61*scrub+.84*road_noise)+gravel_level*filtered(1440.,8370.)
    right=(.946*motor+.054*delay(motor,13)+.68*scrub+.94*road_noise)+gravel_level*filtered(1320.,8160.)
    left+=.039*wide*filtered(95.,603.)
    right+=.039*wide*filtered(111.,601.)
    def hit(start,length,amp,frequency,pan,decay,noise_fraction):
        a=max(0,round(sr*start))
        b=min(count,a+round(sr*length))
        if b<=a or start<0.: return
        dt=np.arange(b-a)/sr
        env=np.exp(-decay*dt)*(1.-np.exp(-5100.*dt))
        crack=(np.sin(TAU*frequency*dt*(1.+.29*np.exp(-68.*dt)))+
               noise_fraction*random_audio.normal(0.,1.,len(dt)))
        sound=crack*env*amp
        left[a:b]+=sound*math.sqrt(.5-.48*pan)
        right[a:b]+=sound*math.sqrt(.5+.48*pan)
    for event,s,m in hits:
        hit(event,.033,.39*m,random_audio.uniform(980,5900),s*random_audio.uniform(.21,.92),243.,.71)
    for c in (.603,2.349,4.823):
        hit(c,.132,.73,83.,-.12,32.,.33)
        hit(c+.026,.19,.76,68.,.18,20.,.51)
        hit(c+.073,.127,.46,158.,.27,45.,.48)
    for c in (1.211,3.508,5.123):
        hit(c,.15,.55,43.,-.31,24.,.23)
        hit(c+.023,.095,.34,137.,.25,34.,.46)
    # Stereo early reflections and a sparse canyon tail, with a softer top end.
    dry_l=left.copy()
    dry_r=right.copy()
    mono=(dry_l+dry_r)*.5
    echo=np.convolve(mono,np.hanning(23)/11.,mode='same')
    for ms,l,r in ((34,.137,.074),(63,.063,.123),(91,.111,.055),
                   (157,.065,.092),(233,.052,.036),(352,.033,.041),(510,.019,.021)):
        left+=delay(echo,round(ms*.001*sr))*l
        right+=delay(echo,round((ms+3.7)*.001*sr))*r
    audio=np.column_stack((left,right))
    audio-=audio.mean(axis=0)
    audio=np.tanh(audio*.814)
    audio*=np.minimum(1.,t[:,None]/.006)
    audio*=np.minimum(1.,(6.-t[:,None])/.086)
    audio*=.953/np.max(np.abs(audio))
    pcm=np.rint(audio*32767.).astype('<i2')
    with wave.open(str(path),'wb') as file:
        file.setnchannels(2)
        file.setsampwidth(2)
        file.setframerate(sr)
        file.writeframes(pcm.tobytes())
    with wave.open(str(path),'rb') as file:
        assert (file.getnframes(),file.getframerate(),file.getsampwidth(),file.getnchannels())==(count,sr,2,2)

wav=HERE/'sound.wav'
soundtrack(wav)
editor=S.sequence_editor_create()
strip=editor.strips.new_sound(name='SERRA 38 | 2.5T • stage mix',filepath=str(wav),
                              channel=1,frame_start=1)
strip.volume=1.
option(S,'sync_mode','AUDIO_SYNC')
try:
    bpy.ops.file.pack_all()
except RuntimeError as err:
    print('Sound remains beside the project:',err)
if strip.sound is not None:
    print('SERRA 38 | audio packed:',bool(getattr(strip.sound,'packed_file',None)))
    strip.sound.filepath='//sound.wav'

# Blender's layered Action API: dense samples should interpolate linearly.
# In particular the time field over the skid marks must advance uniformly.
for act in bpy.data.actions:
    for layer in act.layers:
        for part in layer.strips:
            for bag in getattr(part,'channelbags',()):
                for fc in bag.fcurves:
                    is_switch=fc.data_path in {'hide_render','hide_viewport'}
                    for point in fc.keyframe_points:
                        point.interpolation='CONSTANT' if is_switch else 'LINEAR'
                    fc.update()

S.frame_set(1)
S.camera=cam
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            if space.region_3d:
                space.region_3d.view_perspective='CAMERA'
            space.overlay.show_overlays=False
            space.clip_end=650.
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'film.blend'),relative_remap=False)
