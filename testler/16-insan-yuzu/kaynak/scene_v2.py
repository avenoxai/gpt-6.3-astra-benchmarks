import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)

import math
import os
import random
from math import sin, cos, exp, sqrt, atan2, asin, pi
from mathutils import Vector
import numpy as np

# LIGHT FALLS ACROSS THE WATER
# Portrait of Ilyas, 39. One unit is a centimetre. In the modelling routines
# the middle coordinate measures anterior projection, the last is height.
ROOT = os.path.dirname(os.path.abspath(__file__))
S = bpy.context.scene
S.name = "Kıyı  /  İlyas"
S.render.engine = 'BLENDER_EEVEE'
S.render.resolution_x, S.render.resolution_y = 1920, 1080
S.render.resolution_percentage = 100
S.render.pixel_aspect_x = S.render.pixel_aspect_y = 1.0
S.frame_start, S.frame_end = 1, 180
S.render.fps, S.render.fps_base = 30, 1.0
S.unit_settings.system = 'METRIC'
S.unit_settings.scale_length = 0.01
S.render.film_transparent = False
S.view_settings.view_transform = 'AgX'
try:
    S.view_settings.look = 'AgX - Medium High Contrast'
except (TypeError, ValueError):
    pass
S.view_settings.exposure = 0.05

def opt(o, key, v):
    if o is not None and hasattr(o, key):
        try:
            setattr(o, key, v)
        except (ValueError, TypeError, AttributeError):
            pass

opt(S.render, "use_motion_blur", False)
ee = S.eevee
ee.taa_render_samples = 4
opt(ee, "taa_samples", 4)
opt(ee, "use_raytracing", False)
opt(ee, "use_shadows", True)
opt(ee, "shadow_ray_count", 1)
opt(ee, "shadow_step_count", 3)
opt(ee, "shadow_pool_size", '512')
opt(ee, "use_gtao", True)
opt(ee, "use_volumetric_shadows", False)
rng = random.Random(120863)
U = rng.uniform
TAU = 2*pi
V = Vector

def world(p):
    return (p[0], -p[1], p[2])

def clamp(x, lo=0., hi=1.):
    return max(lo, min(hi, x))

def sm(a,b,t):
    v=clamp((t-a)/(b-a))
    return v*v*(3-2*v)

def mix(a,b,t):
    return a+(b-a)*t

def lerp(a,b,t):
    return tuple(mix(i,j,t) for i,j in zip(a,b))

def g(x,w):
    return exp(-(x/w)**2)

def ga(x,z,xc,zc,w,h):
    return exp(-((x-xc)/w)**2-((z-zc)/h)**2)

def curve(table,x):
    # Nonuniform cubic Hermite interpolant for the anatomical sections
    if x<=table[0][0]:
        return table[0][1:]
    if x>=table[-1][0]:
        return table[-1][1:]
    j=1
    while table[j][0]<x:
        j+=1
    a,b,c,d=table[max(j-2,0)],table[j-1],table[j],table[min(j+1,len(table)-1)]
    dx=c[0]-b[0]
    u=(x-b[0])/dx
    r=u*u*(3-2*u)
    p=u*(1-u)**2*dx/(c[0]-a[0])
    q=u*u*(u-1)*dx/(d[0]-b[0])
    return tuple(mix(b[i],c[i],r)+p*(c[i]-a[i])+q*(d[i]-b[i]) for i in range(1,len(b)))

def steps(data):
    vals=[data[0]]
    for end,n in data[1:]:
        start=vals[-1]
        vals.extend(mix(start,end,i/n) for i in range(1,n+1))
        vals[-1]=end
    return vals

def group(name):
    c=bpy.data.collections.new(name)
    S.collection.children.link(c)
    return c
face_group=group("01   Anatomie")
eye_group=group("02   Regard")
hair_group=group("03   Chevelure")
body_group=group("04   Col et épaules")
stage=group("05   Atelier")
def empty(name,coll,parent=None):
    ob=bpy.data.objects.new(name,None)
    coll.objects.link(ob)
    ob.empty_display_size=.8
    ob.parent=parent
    return ob
breath=empty("Souffle",body_group)
head=empty("Atlas | pivot",face_group,breath)
pivot=(0.,.65,-2.95)
head.location=pivot
origin=empty("Repère facial",face_group,head)
origin.location=tuple(-a for a in pivot)

def mesh(name,vs,fs,mat,coll=face_group,parent=origin,cols=None,rough=None):
    me=bpy.data.meshes.new(name)
    me.from_pydata([world(p) for p in vs],[],fs)
    me.update()
    ob=bpy.data.objects.new(name,me)
    coll.objects.link(ob)
    ob.parent=parent
    if mat:
        me.materials.append(mat)
    if len(fs):
        me.polygons.foreach_set("use_smooth",np.ones(len(fs),dtype=bool))
    if cols is not None:
        att=me.color_attributes.new(name="Tint",type='FLOAT_COLOR',domain='POINT')
        a=np.ones((len(vs),4),np.float32)
        a[:,:3]=np.asarray(cols,dtype=np.float32)
        att.data.foreach_set('color',a.ravel())
    if rough is not None:
        me.attributes.new(name="Oil",type='FLOAT',domain='POINT').data.foreach_set(
            'value',np.asarray(rough,dtype=np.float32).ravel())
        # Bind the dermal relief to neutral-space positions. A smile
        # carries the pores with it and the eyelids do not slide under them.
        rest=np.asarray(vs,dtype=np.float32)
        me.attributes.new(name="Dermis",type='FLOAT_VECTOR',domain='POINT').data.foreach_set(
            'vector',rest.ravel())
        mask=np.zeros(len(rest),dtype=np.float32)
        for i,(x,d,z) in enumerate(vs):
            if -8.2<z<-5.94 and d>8.26:
                mask[i]=sm(8.26,9.42,d)*sm(.365,.265,rough[i])*g(x,2.93)*g(z+7.01,1.09)
        me.attributes.new(name="Vermilion",type='FLOAT',domain='POINT').data.foreach_set(
            'value',mask)
    # All meshes use native resolution, including animated skin.
    return ob

def shape(ob,name,vs):
    if not ob.data.shape_keys:
        ob.shape_key_add(name="Basis",from_mix=False)
    k=ob.shape_key_add(name=name,from_mix=False)
    ar=np.array(vs,dtype=np.float32)
    ar[:,1]*=-1
    k.data.foreach_set("co",ar.ravel())
    return k

def bridge(fs,row,top,reverse=False,closed=True):
    for i in range(len(row)-(0 if closed else 1)):
        j=(i+1)%len(row)
        f=(row[i],row[j],top[j],top[i])
        fs.append(f[::-1] if reverse else f)

def matbase(name):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nt=m.node_tree
    nt.nodes.clear()
    return m,nt.nodes,nt.links.new

def material(name,col=(.2,.2,.2),rough=.52,spec=.32,tint=False):
    m,n,L=matbase(name)
    o=n.new('ShaderNodeOutputMaterial')
    o.location=(820,100)
    b=n.new('ShaderNodeBsdfPrincipled')
    b.location=(510,100)
    b.inputs['Base Color'].default_value=(*col,1)
    b.inputs['Roughness'].default_value=rough
    b.inputs['Specular IOR Level'].default_value=spec
    L(b.outputs[0],o.inputs['Surface'])
    if tint:
        a=n.new('ShaderNodeAttribute')
        a.attribute_name='Tint'
        a.location=(-910,150)
        L(a.outputs['Color'],b.inputs['Base Color'])
    return m,n,L,b

def setval(node,key,val):
    if node.inputs.get(key) is not None:
        node.inputs[key].default_value=val

def mathnode(n,L,op,a,b,loc=(0,0)):
    nn=n.new("ShaderNodeMath")
    nn.operation=op
    nn.location=loc
    for i,p in enumerate((a,b)):
        if isinstance(p,(int,float)):
            nn.inputs[i].default_value=p
        else:
            L(p,nn.inputs[i])
    return nn.outputs[0]

def noise(n,L,coord,scale,detail,xy):
    no=n.new('ShaderNodeTexNoise')
    no.location=xy
    no.inputs['Scale'].default_value=scale
    no.inputs['Detail'].default_value=detail
    no.inputs['Roughness'].default_value=.64
    L(coord,no.inputs['Vector'])
    return no.outputs['Fac']

def ramp(n,L,socket,pairs,xy):
    r=n.new('ShaderNodeValToRGB')
    r.location=xy
    els=r.color_ramp.elements
    for i,(v,c) in enumerate(pairs):
        e=els[i] if i<2 else els.new(v)
        e.position=v
        e.color=(*c,1)
    L(socket,r.inputs[0])
    return r.outputs['Color']

def multcolor(n,L,a,b,amount,xy):
    nn=n.new('ShaderNodeMixRGB')
    nn.blend_type='MULTIPLY'
    nn.location=xy
    nn.inputs[0].default_value=amount
    L(a,nn.inputs[1])
    L(b,nn.inputs[2])
    return nn.outputs[0]

def bump(n,L,b,height,distance,strength,xy):
    p=n.new('ShaderNodeBump')
    p.location=xy
    p.inputs['Strength'].default_value=strength
    p.inputs['Distance'].default_value=distance
    L(height,p.inputs['Height'])
    L(p.outputs['Normal'],b.inputs['Normal'])

skin,n,L,b=material("Épiderme | miel, terre et carmin",tint=True,spec=.34)
setval(b,'Subsurface Weight',.205)
setval(b,'Subsurface Scale',.135)
setval(b,'Subsurface Radius',(1.,.44,.24))
setval(b,'IOR',1.43)
attr=n.get('Attribute') or next(x for x in n if x.type=='ATTRIBUTE')
co=n.new('ShaderNodeAttribute')
co.attribute_name='Dermis'
co.location=(-1370,-220)
tex=co.outputs['Vector']
oil=n.new('ShaderNodeAttribute')
oil.attribute_name='Oil'
oil.location=(-380,-150)
cloud=noise(n,L,tex,1.43,4,(-1140,450))
flush=ramp(n,L,cloud,[(.19,(.782,.692,.601)),(.48,(.98,.94,.94)),(.79,(1.23,1.19,1.16))],(-880,510))
base=multcolor(n,L,attr.outputs['Color'],flush,.67,(-545,480))
grain=noise(n,L,tex,19.7,2,(-1110,-220))
fine=noise(n,L,tex,49.5,2,(-1070,-500))
sp=n.new('ShaderNodeTexVoronoi')
sp.location=(-1090,-820)
sp.inputs['Scale'].default_value=15.2
L(tex,sp.inputs['Vector'])
pore=ramp(n,L,sp.outputs['Distance'],[(.025,(.05,)*3),(.23,(.94,)*3),(.35,(1.,)*3)],(-835,-760))
mottle=ramp(n,L,grain,[(.24,(.58,.54,.53)),(.74,(1.25,1.22,1.21))],(-590,250))
base=multcolor(n,L,base,mottle,.29,(-210,470))
base=multcolor(n,L,base,pore,.097,(60,430))
L(base,b.inputs['Base Color'])
ro=mathnode(n,L,'MULTIPLY',grain,.205,(-310,30))
L(mathnode(n,L,'ADD',ro,oil.outputs['Fac'],(105,35)),b.inputs['Roughness'])
detail=mathnode(n,L,'MULTIPLY',fine,.46,(-665,-375))
detail=mathnode(n,L,'ADD',detail,grain,(-436,-410))
detail=mathnode(n,L,'ADD',detail,mathnode(n,L,'MULTIPLY',pore,.53,(-427,-640)),(-188,-380))
uv_lip=n.new('ShaderNodeVectorMath')
uv_lip.operation='MULTIPLY'
uv_lip.location=(-1090,-1170)
uv_lip.inputs[1].default_value=(1.,.18,.23)
L(tex,uv_lip.inputs[0])
striations=noise(n,L,uv_lip.outputs[0],12.2,3.,(-840,-1130))
lipmask=n.new('ShaderNodeAttribute')
lipmask.attribute_name='Vermilion'
lipmask.location=(-606,-1260)
grooves=mathnode(n,L,'MULTIPLY',lipmask.outputs['Fac'],striations,(-340,-1000))
grooves=mathnode(n,L,'MULTIPLY',grooves,3.7,(-168,-906))
detail=mathnode(n,L,'ADD',detail,grooves,(15,-679))
bump(n,L,b,detail,.009,.378,(185,-373))

fiber,fn,fl,fb=material('Kératine | brun noir',tint=True,rough=.535,spec=.211)
setval(fb,'Sheen Weight',.069)
setval(fb,'Sheen Roughness',.53)
wet,_,_,wb=material("Ménisque",(.33,.105,.082),.19,.55)
setval(wb,'Coat Weight',.42)
setval(wb,'Coat Roughness',.075)

# A coronal stack from the floor of the mouth to the cranial vault.
# level / half breadth / facial plane / side / occiput / mandibular rise / squareness
skull=[
 (-12.08,.08,6.98,6.90,6.81,0.,0.),
 (-12.00,1.32,7.57,5.95,4.15,.14,-.04),
 (-11.78,2.88,8.12,3.86,.53,.63,-.08),
 (-11.37,4.05,8.59,1.72,-1.94,1.23,-.09),
 (-10.78,4.91,8.88,.05,-4.18,1.66,-.09),
 (-10.14,5.37,8.98,-.73,-5.61,1.72,-.06),
 (-9.43,5.72,8.91,-1.04,-6.78,1.53,-.02),
 (-8.80,5.98,8.81,-1.23,-7.59,1.27,.018),
 (-8.24,6.14,8.87,-1.33,-8.16,1.03,.046),
 (-7.35,6.33,9.04,-1.43,-8.85,.69,.087),
 (-6.53,6.47,9.13,-1.36,-9.36,.42,.108),
 (-5.40,6.69,9.04,-1.21,-9.86,.24,.13),
 (-4.15,6.89,8.79,-.91,-10.34,.11,.18),
 (-3.04,7.12,8.69,-.58,-10.62,.035,.215),
 (-2.04,7.23,8.58,-.42,-10.78,0.,.225),
 (-1.0,7.19,8.42,-.39,-10.89,0.,.21),
 (0.,7.10,8.37,-.53,-10.98,0.,.188),
 (.82,7.04,8.69,-.64,-11.02,0.,.175),
 (1.52,7.03,8.97,-.86,-11.08,0.,.18),
 (2.52,7.15,8.95,-1.12,-11.04,0.,.166),
 (3.85,7.31,8.80,-1.26,-10.88,0.,.158),
 (5.48,7.42,8.50,-1.43,-10.47,0.,.139),
 (6.7,7.29,8.09,-1.51,-9.96,0.,.115),
 (7.95,6.91,7.35,-1.55,-9.24,0.,.091),
 (9.1,6.18,6.12,-1.60,-8.27,0.,.07),
 (10.,5.11,4.76,-1.69,-7.15,0.,.04),
 (10.72,3.81,3.05,-1.74,-5.81,0.,.02),
 (11.16,2.30,1.21,-1.74,-4.27,0.,0.),
 (11.34,1.12,-.30,-1.72,-2.98,0.,0.),
 (11.39,.07,-1.64,-1.72,-1.8,0.,0.)]
R=7.35

# Nasal sections have independent heights. The caudal rows turn under
# the lobule and around the columella. Coordinates are actual profiles.
# Columns run over septum, soft triangle, alar cartilage and facial groove.
noseX=(0.,.26,.49,.72,.99,1.27,1.51,1.73,1.94,2.19)
noseD=[
 (-5.55,9.17,9.21,9.16,9.11,9.04,8.94,8.86,8.78,8.73,8.65),
 (-5.27,9.48,9.46,9.28,9.16,9.08,8.98,8.90,8.79,8.71,8.61),
 (-5.12,9.94,9.75,9.43,9.28,9.15,9.06,9.04,8.96,8.75,8.58),
 (-4.96,10.37,10.14,9.68,9.49,9.37,9.38,9.49,9.38,8.90,8.56),
 (-4.78,10.67,10.49,10.09,9.86,9.71,9.78,9.92,9.73,9.08,8.56),
 (-4.53,11.07,10.98,10.77,10.50,10.25,10.13,10.16,9.91,9.14,8.53),
 (-4.27,11.63,11.60,11.39,11.03,10.62,10.34,10.21,9.93,9.14,8.49),
 (-4.03,11.88,11.87,11.67,11.27,10.70,10.34,10.07,9.70,9.03,8.47),
 (-3.78,11.92,11.89,11.70,11.30,10.60,10.16,9.83,9.47,8.89,8.45),
 (-3.46,11.79,11.73,11.49,11.06,10.39,9.91,9.58,9.19,8.77,8.43),
 (-3.03,11.46,11.35,11.06,10.62,10.06,9.57,9.19,8.92,8.66,8.39),
 (-2.53,11.08,10.96,10.68,10.23,9.76,9.32,8.98,8.75,8.55,8.32),
 (-1.89,10.61,10.49,10.22,9.86,9.41,9.04,8.76,8.54,8.36,8.18),
 (-1.15,10.10,10.01,9.79,9.50,9.09,8.76,8.50,8.32,8.15,8.01),
 (-.48,9.65,9.60,9.46,9.20,8.87,8.54,8.23,8.01,7.89,7.80),
 (.13,9.35,9.32,9.23,9.06,8.82,8.51,8.23,8.02,7.88,7.77),
 (.65,9.33,9.31,9.24,9.13,8.97,8.78,8.55,8.38,8.24,8.11),
 (1.32,9.44,9.43,9.41,9.34,9.24,9.13,9.03,8.95,8.89,8.83),
 (2.17,9.22,9.21,9.18,9.14,9.10,9.06,9.02,8.96,8.89,8.82),
 (3.1,8.97,8.96,8.94,8.92,8.89,8.86,8.83,8.80,8.76,8.70)]
noseLift=[
 (-5.54,0.,0.,0.,0.,0.,0.,0.,0.,0.,0.),
 (-5.14,.035,.035,.05,.079,.09,.12,.11,.09,.04,0.),
 (-4.96,-.06,-.04,.04,.11,.17,.22,.19,.16,.07,0.),
 (-4.76,-.13,-.10,.00,.12,.18,.21,.21,.18,.09,0.),
 (-4.53,-.12,-.12,-.10,-.05,.015,.066,.12,.13,.07,0.),
 (-4.27,-.09,-.10,-.12,-.14,-.12,-.055,.005,.07,.06,0.),
 (-4.02,-.06,-.07,-.09,-.11,-.105,-.05,0.,.03,.025,0.),
 (-3.5,0.,0.,0.,0.,0.,0.,0.,0.,0.,0.)]

def nasal(q,h,tab):
    return curve(list(zip(noseX,curve(tab,h))),q)[0]

def cheek(q,h,s):
    # Malar and buccal fat pads, zygoma, orbital rim, temporal fossa
    a= .355*ga(q,h,4.04,-2.24,2.02,1.86)+.164*ga(q,h,5.25,-1.39,1.30,1.23)
    a-= .145*ga(q,h,5.48,-5.47,1.26,1.94)
    a+= .061*ga(q,h,5.53,-7.34,1.25,1.88)
    a+= .125*ga(q,h,2.69,-3.56,1.51,1.62)
    a-= .355*ga(q,h,3.16,.11,1.74,.92)
    a+= .328*ga(q,h,3.08,1.28+.097*s,1.97,.71)
    a+= .19*ga(q,h,4.93,1.02,1.04,.83)
    a-= .30*ga(q,h,6.06,1.89,.82,1.43)
    a+= .096*ga(q,h,5.26,.04,.82,.87)
    # Nasolabial sulcus, philtral pillars and mentalis
    fold=1.86+.58*(-h-4.48)-.071*(-h-4.48)**2
    w=g(h+5.76,1.47)
    a+=w*(.134*g(q-fold-.48,.57)-.069*g(q-fold,.235))
    a+= .18*ga(q,h,1.47,-5.89,1.0,.95)
    a-= .115*ga(q,h,2.81,-6.94,.43,.42)
    a+= (.114*g(q-(.33-.17*(h+5.4)),.185)-.089*g(q,.29))*g(h+5.75,.57)
    a-= .064*ga(q,h,0,-8.45,1.46,.38)
    a+= .143*ga(q,h,.66,-9.87,1.44,.95)-.063*ga(q,h,0,-10.14,.28,.48)
    a+=s*(.069*ga(q,h,4.25,-3.47,2.1,2.7)-.052*ga(q,h,3.5,1.75,2.,1.36))
    for base,width in ((3.16,2.85),(3.89,3.18),(4.53,2.39)):
        a-=.017*g(h-base+.064*cos(q*1.55+s*.43),.087)*g(q,width)
    a-=.042*g(q-.45-.10*(h-1.63),.10)*g(h-1.98,.71)
    return a

def skull_pt(t,h):
    w,f,sd,back,rise,sq=curve(skull,h)
    u,c=sin(t),cos(t)
    x=w*u
    s=1 if u>=0 else -1
    q=abs(u)*R
    d=sd+(f-sd)*c*(1+sq*u*u) if c>=0 else sd+(sd-back)*c*(1+.07*u*u)
    z=h+rise*(1.-c if c>=0 else 1.-.47*c)
    if c>0:
        d+=sm(0.,.54,c)*cheek(q,h,s)
        if -5.55<h<3.1 and q<2.80:
            alar=g(h+4.22,.69)
            fac=sm(-5.55,-5.26,h)*sm(3.1,2.07,h)*sm(2.78-.32*alar,1.06+.51*alar,q)
            # Nasofrontal break, slight asymmetric hump, supratip break,
            # round tip and full alae. Soften the join with the maxilla.
            offset=(-.296*g(h-.09,.696)+.038*g(h+1.42,.56)
                    -.286*g(h+2.86,.70)-.475*g(h+3.93,1.02))
            bridge_d=nasal(q,h,noseD)+offset*g(q,1.19)
            bridge_d+=.115*ga(q,h,1.41,-4.22,.39,.52)
            d=mix(d,bridge_d,fac)
            z+=fac*(nasal(q,h,noseLift)+.111*ga(q,h,.04,-4.11,1.06,.88))
            x+=fac*(.105*g(h+3.55,1.18)-.060*g(h+.73,1.18))
            z+=fac*s*.053*g(q-1.4,.66)*g(h+4.2,.74)
        z+=s*.047*ga(q,h,3.3,-.50,2.12,3.95)
    x+=.073*g(h-4.,3.57)*cos(t)-.078*g(h+10.55,1.73)*c
    # A shorter chin pad and a less angular mandibular turn.
    z+=.48*sm(-7.9,-12.08,h)*sm(-1.,5.7,d)
    x+=.083*g(h+8.5,2.6)*c
    return (x,d,z)

def face_at(k,h):
    return skull_pt(asin(clamp(k/R,-1.,1.)),h)

def smile(p):
    x,d,z=p
    q,s=abs(x),1 if x>0 else -1
    A=1.0 if s>0 else .58
    weight=sm(3.2,7.6,d)
    corner=ga(q,z,2.53,-6.95,1.23,1.22)
    pad=ga(q,z,3.94,-3.61,1.69,1.8)
    lower=ga(q,z,3.20,-.76,1.41,.83)
    fur=ga(q,z,2.56,-5.65,.41,1.04)
    dimple=ga(q,z,3.105,-6.54,.233,.304)
    creases=0.
    if 4.62<q<6.20 and -1.45<z<.93:
        for phase,slope in ((-.12,-.42),(-.26,-.67),(.082,.14)):
            line=phase+slope*(q-4.68)+.084*s
            creases+=.052*g(z-line,.089)*g(q-5.32,.475)
    return (x+weight*s*A*(.182*corner+.102*pad+.045*fur),
            d+weight*A*(-.137*corner+.17*pad+.046*lower-.074*fur-.118*dimple-creases),
            z+weight*A*(.383*corner+.223*pad+.061*lower+.14*fur+.043*ga(q,z,0,-7.1,2.,.95)))

def pigment(p):
    x,d,z=p
    q=abs(x)
    fr=sm(1.,6.7,d)
    base=(.477,.225,.132)
    warm=ga(q,z,4.48,-2.87,1.94,1.83)+.81*ga(q,z,.64,-3.98,1.22,.81)
    base=lerp(base,(.523,.185,.117),.49*warm*fr)
    orb=ga(q,z,3.26,-.33,1.95,1.28)
    base=lerp(base,(.305,.128,.085),.39*orb*fr)
    beard=sm(-6.0,-8.81,z)+.57*ga(q,z,1.35,-5.95,1.47,.65)+.47*ga(q,z,5.4,-6.64,1.88,1.87)
    base=lerp(base,(.145,.092,.075),.30*clamp(beard)*sm(0,4.,d))
    base=lerp(base,(.575,.274,.151),.34*ga(q,z,1.9,3.95,3.6,2.58)*fr)
    oil=.413-.095*fr*ga(q,z,0.,-2.5,1.97,2.94)-.052*fr*ga(q,z,2.,3.36,3.18,2.62)
    return base,oil

# The four paired openings and the lip loops share their outside edges
# with the head grid. Only one basis mesh is used for all facial poses.
X=steps([0.,(.32,4),(.96,8),(1.54,7),(2.28,8),(3.14,8),(3.95,8),(4.86,8),(5.86,9)])
K=[-x for x in X[:0:-1]]+X
T=[asin(k/R) for k in K]
last,first=T[-1],T[0]
T+=[mix(last,TAU+first,i/144) for i in range(1,144)]
Z=steps([-12.08,(-11.78,3),(-10.78,7),(-8.78,15),(-5.52,24),(-5.12,6),
         (-4.96,3),(-4.27,11),(-3.46,9),(-1.9,15),(1.65,34),(3.1,13),(5.48,19),
         (7.95,11),(9.1,6),(10.,5),(10.72,5),(11.16,4),(11.34,3),(11.39,2)])
def box(x1,x2,z1,z2):
    return K.index(x1),K.index(x2),Z.index(z1),Z.index(z2)

regions={'mouth':box(-3.95,3.95,-8.78,-5.52)}
for side in (-1,1):
    regions[side,'eye']=box(*sorted((side*.96,side*5.86)),-1.90,1.65)
    regions[side,'ala']=box(*sorted((side*.32,side*1.54)),-4.96,-4.27)

P=[]; F=[]; C=[]; O=[]; Blink=[]; Happy=[]; Half=[]
contact=set()
def point(p,c=None,o=None,closed=None,half=None,joy=None):
    col,rough=pigment(p)
    P.append(p)
    C.append(c if c is not None else col)
    O.append(o if o is not None else rough)
    Blink.append(closed if closed is not None else p)
    Half.append(half if half is not None else (lerp(p,closed,.5) if closed is not None else p))
    Happy.append(joy if joy is not None else smile(p))
    return len(P)-1

grid={}
for j,h in enumerate(Z):
    for i,t in enumerate(T):
        if any(l<i<r and a<j<b for l,r,a,b in regions.values()):
            continue
        grid[i,j]=point(skull_pt(t,h))
for j in range(len(Z)-1):
    for i in range(len(T)):
        if any(l<=i<r and a<=j<b for l,r,a,b in regions.values()):
            continue
        k=(i+1)%len(T)
        F.append((grid[i,j],grid[k,j],grid[k,j+1],grid[i,j+1]))
for j,mid in ((0,(0.,6.90,-11.602)),(len(Z)-1,(0.,-1.72,11.391))):
    pole=point(mid)
    for i in range(len(T)):
        a,b=grid[i,j],grid[(i+1)%len(T),j]
        F.append((b,a,pole) if j==0 else (a,b,pole))

def boundary(which,s=1):
    l,r,a,b=regions[which]
    seq=([(i,a) for i in range(l,r)]+[(r,j) for j in range(a,b)]+
         [(i,b) for i in range(r,l,-1)]+[(l,j) for j in range(b,a,-1)])
    if s==-1:
        seq.reverse()
    for i,j in seq:
        u=(2*K[i]-K[l]-K[r])/(K[r]-K[l])*s
        v=(2*Z[j]-Z[a]-Z[b])/(Z[b]-Z[a])
        yield grid[i,j],atan2(v,u)

def finish_rings(rings,out,s=1):
    for inner,outer in zip(rings,rings[1:]+[out]):
        bridge(F,outer,inner,reverse=(s<0))

def cap(row,pt,s=1):
    for i,j in zip(row,row[1:]+row[:1]):
        F.append((i,j,pt) if s>0 else (j,i,pt))

# An oblique piriform inlet. The vestibular wall rolls up behind the
# alar rim, then narrows into a closed blind pocket inside the head.
for s in (-1,1):
    seq=list(boundary((s,'ala'),s))
    rings=[[] for i in range(9)]
    for oi,phi in seq:
        a,v=cos(phi),sin(phi)
        k=.929+.496*a+.034*v
        h=-4.61+.182*v*(1+.16*a)-.069*a
        p=face_at(s*k,h)
        centre=face_at(s*.923,-4.61)
        for i,(scale,back,up,tint) in enumerate((
            (.44,-.62,.62,1.),(.77,-.44,.47,1.),(.93,-.25,.26,.98),
            (.97,-.09,.116,.92),(1.,-.012,.022,.68),(1.065,.030,-.038,.26),
            (1.15,.049,-.047,.08),(1.20,.032,-.029,.0),(1.24,.015,-.013,.0))):
            q=lerp(centre,p,scale)
            if i>=5:
                q=lerp(p,P[oi],(.13,.35,.59,.80)[i-5])
            q=(q[0],q[1]+back,q[2]+up)
            rings[i].append(point(q,lerp(pigment(q)[0],(.012,.0027,.0019),tint),.346+.19*tint))
    finish_rings(rings,[i for i,_ in seq],s)
    cap(rings[0],point((s*.93,9.29,-3.85),(.007,.0014,.001),.63),s)

# Eyelid margin and sclera share the same limbal function. The middle
# blink pose is evaluated on that surface too, not a straight chord.
def eye_c(s):
    return 3.115+.041*s,.052*s
RX,RZ=1.548,1.291
IRIS=.938
def equator(u,s):
    return 6.628-.026*s-.249*u*(.248+.752*(u/1.55)**2)
def sclera(u,v,s):
    outer=1.-(u/RX)**2-(v/RZ)**2
    # Keep the posterior return wholly inside the lateral orbital wall.
    return equator(u,s)+1.402*sqrt(max(.0,outer))-.128*sm(.238,.032,outer)
def shell(u,v,s):
    shift=clamp((u+.036+.075*s*(v-.014))/1.005625,-.286-.011*s,.286-.011*s)
    lateral=u+.036-shift
    vertical=v-.014-.075*shift*s
    bulge=.113*clamp(1.-(lateral*lateral+vertical*vertical)/(.656*IRIS)**2)**1.63
    return sclera(u,v,s)+.008+bulge

def lid(s,ph,row,shut):
    a,v=cos(ph),sin(ph)
    top=v>=0
    xc,zc=eye_c(s)
    # A slightly hooded upper lid and a rising lateral canthus.
    u=(1.353+.018*s)*a
    arch=abs(v)**1.62
    baseline=-.024+.103*a-.038*a*a
    op=baseline+arch*((.435-.104*a-.026*s) if top else (-.328-.059*a+.012*s))
    seam=baseline-.145*(1.-a*a)
    z=mix(op,seam+(-.012 if top else .012)*arch,shut)
    frac=(0.,.012,.038,.084,.146,.225,.336,.445,.52,.59,.68,.80,.914,1.)[row]
    # Outer orbit
    uo=1.977*a
    zo=-.038+.092*a+(1.326 if top else 1.549)*v
    u=mix(u,uo,frac)
    z=mix(z,zo,frac)
    u+=.024*frac
    x=s*(xc+u)
    base=face_at(s*(xc+u+frac*.044),z)
    skin_d=base[1]
    # The lid runs over the convex globe, folds under the brow and
    # meets the temporal wall without turning inward at the equator.
    ridge=(0.,0.,0.,.007,.023,.041,.062,.041,-.027,-.066,.009,.055,.028,0.) if top else (
           0.,0.,0.,.006,.014,.021,.009,-.013,-.038,-.018,.009,.016,.002,0.)
    radial=1.-(u/RX)**2-(z/RZ)**2
    depth=shell(u,z,s)
    rim=(-.152,.013,.055,.089,.115,.128,.141,.135,.102,.074,.042,.023,.009,.0)[row]
    # Continue the curvature of the lid on the far side of the corner
    # independently of the rapidly receding white surface below it.
    cap_d=equator(u,s)+1.402*sqrt(max(.175,radial))
    orbit=sm(.063,.79,frac)
    corner=sm(.63,.989,abs(a))*sm(.016,.37,frac)
    lid_d=mix(depth,max(depth,cap_d),sm(.02,.23,frac))
    d=mix(lid_d+rim,skin_d,1.-(1.-orbit)*(1.-corner))
    d+=ridge[row]*(.19+.81*abs(v))*(1.-.56*shut if top else 1.)
    if not top:
        d-=.028*sm(.50,.84,frac)*g(a+.46,.33)*sm(1.,.84,frac)
    if row>=1 and radial>=0.:
        d=max(d,depth+min(.064,rim+.017))
    return x,d,z+zc

pink=(.48,.145,.096)
def lidcolor(p,ph,row):
    c,o=pigment(p)
    if row<3:
        return lerp((.34,.104,.077),pink,.56+cos(ph)*-.23),.18
    darkness=(0.,0.,0.,.42,.47,.19,.14,.15,.29,.43,.21,.10,.056,.01)[row]
    if sin(ph)<0:
        darkness*=.33
    return lerp(c,(.18,.063,.042),.76*darkness),o-.025

for s in (-1,1):
    paths=list(boundary((s,'eye'),s))
    rings=[[] for i in range(17)]
    for oi,ph in paths:
        for row in range(14):
            p=lid(s,ph,row,0)
            b=lid(s,ph,row,1)
            m=lid(s,ph,row,.5)
            c,rough=lidcolor(p,ph,row)
            rings[row].append(point(p,c,rough,b,m))
        for j,t in enumerate((.23,.47,.735)):
            q=lerp(p,P[oi],t)
            # maintain the high point of the superciliary arch
            q=(q[0],mix(q[1],face_at(q[0],q[2])[1],.41*sin(t*pi)),q[2])
            rings[14+j].append(point(q))
    finish_rings(rings,[i for i,_ in paths],s)
    for edge in rings[:5]:
        contact.update(edge)

# The two vermilion borders converge in a small commissural pit. The
# inside rolls rearward to a dark mucosal seam. No separate lip objects.
paths=list(boundary('mouth'))
rings=[[] for _ in range(17)]
for oi,ph in paths:
    a,v=cos(ph),sin(ph)
    top=v>=0
    strength=abs(v)**1.34
    q=abs(a)
    x=2.867*a
    seam=-6.948+.072*g(q-.31,.226)-.036*g(q,.14)-.043*q*q+.087*a+.028*sin(a*4.)
    upper=.599+.091*g(q-.26,.178)-.027*g(q,.13)-.185*q
    bottom=.721-.12*q+.039*g(q,.44)
    tip=seam+strength*(upper if top else -bottom)
    for row,frac in enumerate((0.,0.,.008,.047,.124,.265,.47,.685,.848,.951,1.,1.046,1.147,1.31,1.52,1.74,1.91)):
        k=x
        h=mix(seam,tip,frac)
        if row<=1:
            h+=(-1 if top else 1)*(.027 if row==0 else .010)*strength
        if row>=3:
            k+=a*(.114*frac+.092*frac**3)
        if row>=10:
            # Bow out the loops into the cutaneous lip and chin pad.
            e=(0.,.067,.182,.365,.613,.812,.936)[row-10]
            k=mix(x+.206*a,3.34*a,e)
            h=mix(tip,-7.13+1.218*v+.049*a,e)
        base=face_at(k,h)
        shape_u=(-.26,.095,.378,.577,.731,.886,.97,.888,.721,.603,.51,.419,.306,.176,.064,.0,.0)
        shape_l=(-.26,.062,.322,.519,.67,.805,.857,.718,.536,.395,.326,.242,.098,.003,-.041,-.023,.0)
        proj=(shape_u if top else shape_l)[row]
        proj*=strength**.86*(.787 if top else .815)
        if top:
            proj+=strength*(.115*g(q,.213)*g(frac-.30,.38)+.065*g(q-.29,.2)*g(frac-1.,.25))
        else:
            proj+=.067*strength*g(q-.21,.305)*g(frac-.46,.24)
        proj-=.079*g(q-1,.098)*g(frac-.43,.78)
        p=(base[0],base[1]+proj,base[2])
        if row>=14:
            t=(.22,.51,.786)[row-14]
            p=lerp(p,P[oi],t)
        c,o=pigment(p)
        red=(.354,.114,.077) if top else (.466,.164,.12)
        colour=(1.,1.,1.,.97,.99,1.,1.,.96,.88,.72,.48,.26,.08,.0,.0,.0,.0)[row]
        c=lerp(c,red,colour)
        shade=(.94,.90,.73,.30,.095,.01,.0,.0,.0,.0,.0,.0,.0,.0,.0,.0,.0)[row]
        c=lerp(c,(.038,.0052,.0038),max(shade,.53*g(q-1,.05)*g(frac-.33,.53)))
        o=mix(o,.25 if not top else .29,colour)
        rings[row].append(point(p,c,o))
finish_rings(rings,[i for i,_ in paths])
cap(rings[0],point((0.,8.11,-7.05),(.018,.002,.002),.55))
# Fair the native control net once at construction time. Every pose
# uses the same linear operator, with fixed lid and lip contact edges.
for edge in rings[:3]:
    contact.update(edge)
def fair_surface():
    verts=np.asarray([P,Blink,Half,Happy],dtype=np.float64)
    pos=verts[0].copy()
    edges=set()
    for poly in F:
        for i,j in zip(poly,poly[1:]+poly[:1]):
            edges.add((min(i,j),max(i,j)))
    directed=np.asarray(sorted(edges),dtype=np.int32)
    src,dst=np.concatenate([directed,directed[:,::-1]],axis=0).T
    counts=np.bincount(src,minlength=len(P)).astype(np.float64)
    influence=np.array([.46-.265*ga(abs(x),z,1.04,-4.57,1.28,.62)
                         -.282*ga(abs(x),z,1.17,-6.98,2.32,.809)
                         for x,d,z in pos])
    influence[list(contact)]=0.
    for iteration in range(3):
        for pose in verts:
            for dim in range(3):
                column=pose[:,dim]
                mean=np.bincount(src,weights=column[dst],minlength=len(P))/np.maximum(1.,counts)
                column+=influence*(mean-column)
    for target,coords in zip((P,Blink,Half,Happy),verts):
        target[:]=coords.tolist()
fair_surface()
face=mesh("İlyas | Visage • 2",P,F,skin,cols=C,rough=O)
face['description']="Continuous cranium, nasal vestibules, eyelid and orbicularis loops"
face['age']=39
face['units']="cm"

# Baking the samples as ordinary keyframes leaves no drivers or callbacks.
def timing(f):
    b=max(sm(15.,18.8,f)*sm(25.8,20.,f), sm(138.7,142.6,f)*sm(150.3,143.6,f))
    joy=.068*sm(4.,32.,f)+.122*sm(47.,89.,f)+.86*sm(131.,175.,f)-.053*sm(173.,185.,f)
    left=(1.-sm(18.,24.,f))*(.94+.043*cos(.30*f))
    right=.515*sm(22.,43.,f)+.45*sm(45.,50.,f)-.75*sm(65.,92.,f)+.33*sm(117.,134.,f)
    right+=.32*sm(140.,146.,f)-.57*sm(147.,175.,f)
    return b,joy,left,right

def key_values(key,fn):
    for f in range(1,181):
        v=fn(f)
        if f>1 and f<180 and v==fn(f-1)==fn(f+1):
            continue
        key.value=clamp(v)
        key.keyframe_insert(data_path="value",frame=f)

def pose_keys(obj,full=None,mid=None,happy=None):
    if full is not None:
        c=shape(obj,"Clignement",full)
        key_values(c,lambda f:max(0.,2*timing(f)[0]-1.))
        k=shape(obj,"Paupière • arc",mid)
        key_values(k,lambda f:1.-abs(2.*timing(f)[0]-1.))
    if happy is not None:
        k=shape(obj,"Sourire",happy)
        key_values(k,lambda f:timing(f)[1])

pose_keys(face,Blink,Half,Happy)
def gaze_keys(obj,lo,hi):
    l=shape(obj,'Au loin',lo)
    r=shape(obj,'Objectif',hi)
    key_values(l,lambda f:timing(f)[2])
    key_values(r,lambda f:timing(f)[3])

class Strokes:
    # Tapered, transported polygonal cross-sections. These are solid
    # strands, even for a silhouette or a view grazing the surface.
    def __init__(self,sides=5):
        self.n=sides
        self.v=[]; self.f=[]; self.c=[]
        self.b=[]; self.m=[]; self.h=[]
        self.trig=[(cos(j*TAU/sides),sin(j*TAU/sides)) for j in range(sides)]
    def tube(self,path,radii):
        res=[]
        axis=None
        for i,p in enumerate(path):
            tangent=(V(path[min(i+1,len(path)-1)])-V(path[max(i-1,0)])).normalized()
            if axis is None:
                axis=tangent.cross(V((0.,0.,1.)) if abs(tangent.z)<.89 else V((1.,0.,0.))).normalized()
            else:
                axis=(axis-tangent*axis.dot(tangent)).normalized()
            bit=axis.cross(tangent)
            R=radii[i]
            for a,b in self.trig:
                res.append(tuple(V(p)+axis*(R*a)+bit*(R*b)))
        return res
    def add(self,path,radii,col,closed=None,mid=None,happy=None):
        off=len(self.v)
        verts=self.tube(path,radii)
        self.v.extend(verts)
        if closed is not None:
            self.b.extend(self.tube(closed,radii))
            self.m.extend(self.tube(mid,radii))
        if happy is not None:
            self.h.extend(self.tube(happy,radii))
        for i in range(len(path)):
            self.c.extend([col]*self.n)
            if i>0:
                k=off+self.n*i
                for p in range(self.n):
                    a=k+p
                    b=k+(p+1)%self.n
                    self.f.append((a-self.n,b-self.n,b,a))
    def finish(self,name,mat=fiber,coll=hair_group,parent=origin):
        ob=mesh(name,self.v,self.f,mat,coll,parent,cols=self.c)
        if self.b or self.h:
            pose_keys(ob,self.b or None,self.m or None,self.h or None)
        return ob

# The limbus, iris crypts and pupil are parametric rings inside a clear
# refractive mound. Radial iris fibres continue right down to the pupil.
eye_mat,en,el,eb=material("Lin, ambre et olive | iris",tint=True,rough=.31,spec=.185)
setval(eb,'Subsurface Weight',.065)
setval(eb,'Subsurface Scale',.044)
scl_mat,sn,sl,sb=material("Sclère | ivoire",tint=True,rough=.23,spec=.41)
setval(sb,'Subsurface Weight',.13)
setval(sb,'Subsurface Scale',.055)

cor,cn,cl=matbase("Cornée | film lacrymal")
opt(cor,'surface_render_method','BLENDED')
opt(cor,'use_transparent_shadow',False)
opt(cor,'use_transparency_overlap',False)
opt(cor,'use_backface_culling',True)
co=cn.new('ShaderNodeOutputMaterial')
add=cn.new('ShaderNodeAddShader')
transparent=cn.new('ShaderNodeBsdfTransparent')
glint=cn.new('ShaderNodeBsdfPrincipled')
glint.inputs['Base Color'].default_value=(0.,0.,0.,1.)
setval(glint,'IOR',1.381)
setval(glint,'Roughness',.085)
setval(glint,'Specular IOR Level',.52)
cl(transparent.outputs[0],add.inputs[0])
cl(glint.outputs[0],add.inputs[1])
cl(add.outputs[0],co.inputs['Surface'])
transparent.location=(-280,290); glint.location=(-280,0); co.location=(290,130)
for s in (-1,1):
    xc,zc=eye_c(s)
    N=192
    phases=[U(0,TAU) for _ in range(4)]
    def iris_colour(r,ph,a,v):
        if r<.201:
            return (.003,.0017,.00145)
        if r<.614:
            f=sin(52*ph+1.8*sin(8*ph+phases[0])+r*4.)*.33
            f+=sin(91*ph+phases[1]+r*8.)*.22+cos(26*ph+phases[2]-3*r)*.29
            f+=sin(14*ph+phases[3]+1.8*cos(r*10.))*.25
            coll=.315+.029*cos(21*ph)+.017*sin(35*ph)
            c=lerp((.158,.062,.013),(.087,.113,.068),sm(.26,.52,r+.045*f))
            c=lerp(c,(.345,.190,.056),clamp(.54*g(r-coll,.026)+.13*max(0,f)))
            c=lerp(c,(.012,.019,.014),sm(.52,.599,r+.022*f)*.96)
            c=lerp((.01,.004,.002),c,sm(.201,.236,r))
            return tuple(max(.002,k*(1.+.59*f+U(-.12,.12))*(1.-.38*max(v,0))) for k in c)
        t=sm(.61,1.46,r)
        vessel=sm(.76,1.45,r)*g(sin(ph*17.+.71*sin(r*15+ph*3)),.126)
        c=lerp((.513,.478,.405),(.324,.188,.151),clamp(.67*t+.48*vessel))
        c=lerp((.205,.165,.126),c,sm(.614,.666,r))
        return tuple(j*(1.-.47*sm(-.09,.55,v*r)-.194*t) for j in c)

    def eye_pt(ph,r,off,part):
        a,v=cos(ph),sin(ph)
        ux=-.036+off*s
        vz=.014+.075*off
        if part=='white':
            # r=0 at limbus, 1 at the equator
            u=mix(ux+.615*IRIS*a,RX*a,r)
            z=mix(vz+.615*IRIS*v,RZ*v,r)
            d=sclera(u,z,s)
        elif part=='back':
            u=RX*a*cos(r)
            z=RZ*v*cos(r)
            d=equator(u,s)-.128-1.31*sin(r)
        else:
            u=ux+r*IRIS*a
            z=vz+r*IRIS*v
            d=sclera(u,z,s)
            if part=='lens':
                d+=.008+.113*max(0.,1-(r/.656)**2)**1.63
            else:
                d-=.082*sm(.615,.44,r)+.044*sm(.211,.19,r)
                d+=.012*g(r-.32,.05)+.005*sin(53*ph+r*8)*sm(.20,.26,r)*sm(.60,.55,r)
        return s*(xc+u),d,zc+z

    for clear in (False,True):
        M=[]; A=[]; B=[]; G=[]; Q=[]
        def add_eye(ph,r,part,col):
            for dst,off in ((M,0.),(A,-.297),(B,.275)):
                dst.append(eye_pt(ph,r,off,part))
            G.append(col)
            return len(M)-1
        mode='lens' if clear else 'iris'
        ctr=add_eye(0.,0.,mode,(.002,.002,.002))
        if clear:
            schedule=[(mode,.652*j/18) for j in range(1,19)]
        else:
            schedule=[(mode,r) for r in steps([.13,(.191,2),(.216,3),(.385,10),(.500,6),(.589,6),(.615,2)])]
            schedule+=[('white',t) for t in (.017,.038,.073,.115,.178,.25,.327,.41,.51,.61,.71,.795,.863,.919,.955,.978,.993,1.)]
            schedule+=[('back',j*pi/24) for j in range(1,12)]
        prev=[]
        scl_start=None
        for part,r in schedule:
            row=[]
            if part=='white' and scl_start is None:
                scl_start=len(Q)
            for j in range(N):
                ph=j*TAU/N
                rad=r if part=='iris' else (.615+.96*r if part=='white' else 1.6)
                color=iris_colour(rad,ph,cos(ph),sin(ph)) if not clear else (0,0,0)
                row.append(add_eye(ph,r,part,color))
            if prev:
                bridge(Q,row,prev,s<0)
            else:
                for j,k in zip(row,row[1:]+row[:1]):
                    Q.append((j,k,ctr) if s>0 else (k,j,ctr))
            prev=row
        if not clear:
            pole=add_eye(0.,pi/2,'back',(.35,.18,.11))
            for j,k in zip(prev,prev[1:]+prev[:1]):
                Q.append((k,j,pole) if s>0 else (j,k,pole))
        ob=mesh(("Cornée " if clear else "Globe et iris ")+str(s),M,Q,cor if clear else eye_mat,eye_group,
                cols=None if clear else G)
        if not clear:
            ob.data.materials.append(scl_mat)
            for idx in range(scl_start,len(Q)):
                ob.data.polygons[idx].material_index=1
        gaze_keys(ob,A,B)

# The tear edge and eyelashes follow the same three lid positions as
# the skin. Upper hairs roll down as the eyes close.
lash=Strokes(4); tear=Strokes(7)
black=(.019,.009,.006)
for s in (-1,1):
    def water(t):
        path=[]
        for j in range(61):
            ph=pi+.061+(pi-.119)*j/60
            x,d,z=lid(s,ph,2,t)
            path.append((x,d+.005,z+.009))
        return path
    line=water(0.)
    tear.add(line,[.004+.011*sin(pi*i/60)**.65 for i in range(61)],pink,
             water(1.),water(.5),[smile(p) for p in line])
    # Lacrimal papilla and caruncle
    def caruncle(t):
        path=[]
        for j in range(12):
            ph=pi+.03+.484*j/11
            x,d,z=lid(s,ph,2,t)
            path.append((x,d+.008,z+.022))
        return path
    line=caruncle(0.)
    tear.add(line,[.003+.044*sin(j*pi/11) for j in range(12)],pink,caruncle(1.),
             caruncle(.5),[smile(p) for p in line])
    for upper,count in ((True,113),(False,66)):
        for j in range(count):
            a=U(-.014,.014)+mix(.127,2.59,(j+.5)/count)
            ph=a if upper else TAU-a
            length=(.247+.414*sin(a)**.8)*U(.62,1.04)*(1 if upper else .545)
            sideways=.38*cos(a)+.282+U(-.096,.096)
            fan=U(-.13,.1)
            R0=U(.0058,.010) if upper else U(.004,.0073)
            def hair_path(t):
                x,d,z=lid(s,ph,3,t)
                path=[]
                for h in (0.,.18,.415,.71,1.):
                    f=length*h
                    dz=(.055+.475*h+fan-1.03*t) if upper else (-.405-.315*h+fan+.15*t)
                    path.append((x+s*f*sideways,d-.028+f*(.875-.264*h)+(t*.021),z+f*dz))
                return path
            path=hair_path(0.)
            lash.add(path,[R0*r for r in (.77,1.,.84,.48,.077)],black,hair_path(1.),
                     hair_path(.5),[smile(p) for p in path])
lash.finish("Cils | implantation et courbure")
tear.finish("Ligne lacrymale",wet,eye_group)

# Each pinna is a folded, closed surface with a medial return buried
# in the temporal region. Coordinates a,b are local anterior and superior.
for s in (-1,1):
    ev=[]; ef=[]; ec=[]; eo=[]
    def auricle(a,b,r,offset=0.,inside=0.):
        z=-2.23+.076*s+b*(3.22+.065*s)
        d=-1.31-.60*b+1.86*a*(1+.176*b)-.053*s
        d+=.143*g(b+.26,.16)*g(a-.83,.17)
        x=7.52-.356*(d+1.1)+.128*b-.19*g(b+.90,.23)
        # Helix, fossa, descending antihelix, superior and inferior crura
        hel=g(r-.907,.092)*(.17+.17*sm(-.84,-.22,b))*(1-.8*ga(a,b,.92,-.18,.27,.47))
        scapha=g(r-.748,.086)*sm(-.68,-.1,b)
        anti=g(a+.494-.47*b*b,.14)*g(b+.08,.54)
        fork=g(a+.45-.67*(b-.23),.115)*g(b-.51,.30)
        fork+=g(b-.305-.24*(a+.39),.081)*g(a+.12,.37)
        cymba=ga(a,b,.02,.22,.37,.17)
        bowl=ga(a,b,.114,-.118,.455,.323)
        canal=ga(a,b,.342,-.135,.17,.135)
        crus=g(b-.08-.17*a,.071)*g(a-.4,.43)
        tragus=ga(a,b,.61,-.18,.166,.177)
        anti_t=ga(a,b,.043,-.495,.202,.105)
        lobe=ga(a,b,.10,-.782,.61,.203)
        relief=(hel-.093*scapha+.275*anti+.218*fork-.122*cymba-.335*bowl-.292*canal+
                .216*crus+.425*tragus+.269*anti_t+.179*lobe)
        x+=offset+(1-inside)*relief
        c=lerp((.486,.192,.126),(.303,.077,.055),clamp(.26+scapha*.34+cymba*.32+bowl*.49))
        c=lerp(c,(.085,.018,.013),clamp(canal*1.15+.235*bowl))
        c=lerp(c,(.539,.226,.146),clamp(hel*1.92+.28*tragus+.22*fork+.25*anti+.32*lobe))
        ev.append((s*x,d,z)); ec.append(c); eo.append(.363)
        return len(ev)-1
    center=auricle(0,0,0)
    prev=[]
    profile=[(j/38,0.,0.) for j in range(1,38)]+[
       (1.,-.052,.08),(1.012,-.157,.4),(.997,-.277,.92),(.954,-.368,1.),
       (.873,-.527,1.),(.78,-.88,1.),(.66,-1.36,1.),(.48,-1.78,1.),(.24,-2.04,1.)]
    for r,ofs,inside in profile:
        row=[auricle(r*cos(TAU*j/96),r*sin(TAU*j/96),r,ofs,inside) for j in range(96)]
        if prev:
            bridge(ef,row,prev,s>0)
        else:
            for j,k in zip(row,row[1:]+row[:1]):
                ef.append((k,j,center) if s>0 else (j,k,center))
        prev=row
    end=auricle(0.,0.,0.,-2.10,1.)
    for j,k in zip(prev,prev[1:]+prev[:1]):
        ef.append((j,k,end) if s>0 else (k,j,end))
    mesh("Pavillon "+str(s),ev,ef,skin,cols=ec,rough=eo)

# Use the actual neutral surface for follicle placement. The temporary
# spatial index is discarded before saving. No scene dependencies remain.
from mathutils.bvhtree import BVHTree
bvh=BVHTree.FromPolygons([world(p) for p in P],F)
def hit(x,z):
    p,n,i,d=bvh.ray_cast(V((x,-16.,z)),V((0.,1.,0.)),18.)
    if p is None:
        return None
    return (p.x,-p.y,p.z), V((n.x,-n.y,n.z))

def brown(k):
    return (k,k*.535,k*.353)

# Brows: two directional fields converge in a herringbone at the tail.
brows=Strokes(4)
def browheight(t,s):
    return 1.092+.366*sin(pi*(t*.94+.005))-.329*t**3+.107*s+.059*cos(t*7.+.84*s)

for s in (-1,1):
    for j in range(706):
        t=U(-.02,1.017)
        w=U(-1.,1.)
        if abs(w)>.82 and U(0.,1.)<.38:
            continue
        if abs(t-.722)<.013 and s==1 and w>.04:
            continue
        center=browheight(t,s)
        thick=(.207+.158*sin(pi*clamp(t+.125)))*sm(1.065,.78,t)+.038
        x=s*(1.201+t*3.886)
        z=center+thick*w+U(-.025,.025)
        sample=hit(x,z)
        if sample is None:
            continue
        p,no=sample
        length=U(.295,.681)*(.68+.32*sin(pi*clamp(t)))
        slope=mix(1.69,.067,sm(.01,.38,t))-.656*w-.28*t+U(-.22,.22)
        dx=s*length/sqrt(1.+slope*slope)
        dz=abs(dx)*slope
        path=[]
        for a in (0.,.22,.51,.78,1.):
            qx=x+a*dx
            qz=z+a*dz+.048*sin(a*pi)-.105*t*a*a
            target=hit(qx,qz)
            if target is None:
                break
            path.append((qx,target[0][1]-.021+.073*sin(a*pi*.84)+.031*a,qz))
        if len(path)!=5:
            continue
        R0=U(.006,.014)
        brows.add(path,[R0*f for f in (.65,1.,.92,.64,.09)],brown(U(.010,.054)))
brows.finish("Sourcils | chevrons")

# Pepper stubble, philtral moustache, jaw, and two small naevi.
beard=Strokes(3)
for i in range(14600):
    x=U(-6.56,6.56); z=U(-11.67,-3.62)
    q=abs(x); s=1 if x>0 else -1
    lower=sm(-7.89,-9.48,z)*(.37+.55*sm(1.62,4.48,q))
    chin=.779*ga(q,z,.86,-10.42,1.37,1.21)
    chin+=.623*ga(q,z,.0,-8.52,.93,.416)
    line=sm(2.82,5.72,q)*sm(-7.91+.681*q,-8.92+.632*q,z)*.75
    upper=.85*ga(q,z,1.19,-5.789,1.59,.56)*sm(-5.17,-5.47,z)*sm(-6.43,-6.06,z)
    density=max(chin,lower,line,upper)
    if U(.0,1.)>density:
        continue
    sample=hit(x,z)
    if not sample:
        continue
    p,no=sample
    if p[1]<1.44 or no.y<.05:
        continue
    size=U(.039,.112)*(.68 if z>-6.65 else 1.)
    r=U(.0039,.0088)
    tilt=V((s*U(-.23,.47),U(.03,.20),U(-1.,-.63)))
    tangent=(tilt*.68+no*.625).normalized()
    start=V(p)-no*.017
    path=[tuple(start),tuple(V(p)+tangent*size*.43),tuple(V(p)+tangent*size+tilt*.018)]
    col=brown(U(.019,.082)) if U(0,1)>.024 else (.24,.187,.149)
    beard.add(path,[r*.86,r,r*.304],col,happy=[smile(k) for k in path])
beard.finish("Barbe de l'aube")

# A sparse scattering of pigmented points on the upper cheeks.
freckle=Strokes(6)
for j in range(137):
    s=rng.choice([-1,1])
    x=s*U(2.38,5.80)
    z=U(-3.09,-1.71)-.20*(abs(x)-4.)
    size=U(.006,.026)
    if j in (0,1,2):
        x,z,size=((4.07,-3.63,.060),(-2.98,-2.04,.042),(-3.73,-5.76,.051))[j]
    sample=hit(x,z)
    if not sample:
        continue
    p,no=sample
    path=[tuple(V(p)+no*h) for h in (-.024,.002,.008,.010)]
    col=lerp(pigment(p)[0],(.139,.037,.023),U(.19,.70))
    freckle.add(path,[size*.85,size,size*.60,.0002],col,happy=[smile(k) for k in path])
freckle.finish("Grains de beauté",fiber,face_group)
del bvh

# An irregular frontotemporal line. Shorter fibres over the temples and
# nape blend into dense brushed waves above the parietal ridge.
hair_border=[(0.,5.99),(.082,6.115),(.187,6.422),(.35,6.658),(.497,7.23),(.639,7.49),
      (.745,7.26),(.832,6.56),(.912,5.44),(.987,4.73),(1.094,4.07),(1.16,3.35),
      (1.207,1.83),(1.245,.38),(1.289,-1.67),(1.337,-2.19),(1.392,-1.54),
      (1.45,.61),(1.525,1.08),(1.645,1.17),(1.785,.64),(1.879,-.66),
      (1.993,-2.99),(2.066,-4.14),(2.218,-5.04),(2.47,-5.93),(2.77,-6.31),(pi,-6.49)]
def hairline(t):
    return (curve(hair_border,abs(t))[0]+.158*sin(3*t)+.105*sin(12*t)+.062*sin(33*t)
            +.047*sin(73*t+.40)-.247*g(t+.39,.132)+.148*g(t-.486,.113))
def scalp(t,h):
    p=V(skull_pt(t,h))
    k=clamp((h-3.98)/7.44,-.395,.999)
    no=V((sin(t)*sqrt(1.-k*k),cos(t)*sqrt(1.-k*k)*.89,k)).normalized()
    a=sm(hairline(t)-.014,hairline(t)+1.04,h)
    crown=sm(4.23,9.48,h)
    fore=sm(4.4,7.55,h)*sm(-1.,6.,p.y)
    curl_phase=sin(3.48*p.x-.98*p.y+.65*sin(.86*p.y)+.63*sin(1.65*p.x+p.y))
    wave2=sin(1.71*p.x-.56*p.y+1.52*sin(p.y*.86))
    separation=g(p.x-2.92+.19*(p.y-6.),.27)*sm(-2.,5.,p.y)
    elevation=(.092+.419*crown+.336*fore+.121*curl_phase*crown+.163*wave2*crown
               +.311*fore*g(p.x+2.44,2.35)-.117*fore*g(p.x-3.85,1.25))
    elevation*=1.-.28*separation
    return p+no*(a*elevation-.028*(1.-a)),no,crown,curl_phase

hair_mat,hn,hl,hb=material("Masse | café noir",tint=True,rough=.585,spec=.22)
setval(hb,'Sheen Weight',.113)
tc=hn.new('ShaderNodeTexCoord')
tc.location=(-900,-290)
hno=noise(hn,hl,tc.outputs['Object'],11.,3.,(-633,-260))
bump(hn,hl,hb,hno,.056,.65,(-31,-155))
hv=[]; hf=[]; hc=[]
prev=[]
for j in range(76):
    row=[]
    for k in range(316):
        t=TAU*(k/316-.5)
        low=hairline(t)
        h=11.388-(11.388-low)*(1-j/76)**1.66
        p,no,crown,curl_phase=scalp(t,h)
        row.append(len(hv))
        hv.append(tuple(p))
        hc.append(brown((.0145+.0047*curl_phase+.0031*sin(36*t))*(1.24-.29*crown)))
    if prev:
        bridge(hf,prev,row)
    prev=row
pole=len(hv)
hv.append((.0,-1.72,12.04)); hc.append(brown(.016))
for j,k in zip(prev,prev[1:]+prev[:1]):
    hf.append((j,k,pole))
mesh('Chevelure | assise',hv,hf,hair_mat,hair_group,cols=hc)

locks=Strokes(4)
for j in range(12100):
    t=U(-pi,pi)
    lo=hairline(t)
    if j<1940:
        h=lo+U(-.208,.71)
    else:
        h=U(lo,11.353)
    p,no,crown,curl_phase=scalp(t,h)
    s=1 if t>=0 else -1
    fore=sm(.0,6.,p.y)
    side=sm(.6,1.36,abs(t))
    xpart=sm(2.38,3.72,p.x+.18*(p.y-6))
    comb=V((mix(-.77,.38,xpart)+.23*curl_phase,-.91,.78-.31*side))
    down=V((.13*s,-.42,-.97))
    d=down.lerp(comb,sm(2.52,6.45,h))
    d+=V((U(-.126,.126),U(-.14,.14),U(-.126,.126)))
    d=(d-no*d.dot(no)).normalized()
    bit=no.cross(d).normalized()
    frontedge=sm(.46,0.,h-lo)*fore
    length=(.332+.89*crown+.515*frontedge+.35*fore)*U(.56,1.19)
    lift=U(.056,.154)+(.147+.069*curl_phase)*crown+.061*frontedge
    if j%41==0:
        lift*=1.78
        length*=1.23
    bend=(.092*curl_phase+U(-.086,.086))*(.30+crown)
    curl=U(-.85,.85)
    path=[]
    for u in (0.,.135,.34,.556,.78,1.):
        height=-.057+.125*u+lift*sin(pi*u*.93)-.067*u*u*length
        p0=p+d*(length*u)+no*height+bit*(bend*sin(4.95*u+curl)*u)
        path.append(tuple(p0))
    r=U(.0084,.0221)*(1.+.38*crown)
    if j<1940:
        r*=.71
    c=brown(U(.009,.047)*(.85+curl_phase*.13))
    if U(0.,1.)<.009+.066*side*(1-crown):
        c=lerp((.077,.066,.052),(.346,.314,.245),U(0.,.88))
        r*=.73
    locks.add(path,[r*i for i in (.72,.966,1.,.843,.543,.083)],c)
locks.finish("Mèches | mouvement naturel")
del locks,freckle,beard,brows,lash,tear

# Throat and the two heads of the sternocleidomastoid.
nv=[]; nf=[]; nc=[]; nr=[]
neck_rows=[
 (-20.,9.4,-1.57,7.61),(-16.,7.48,-1.63,6.74),(-14.28,6.32,-1.79,6.11),
 (-12.86,5.76,-1.81,6.04),(-11.31,5.41,-1.64,6.38),(-10.32,5.14,-1.53,6.80),
 (-9.1,5.12,-1.39,7.11),(-7.42,5.09,-1.42,7.31),(-5.13,4.77,-1.16,6.68),
 (-3.31,4.29,-1.19,5.74)]
prev=[]
for h in steps([-20.,(-15.,6),(-13.1,8),(-7.42,24),(-3.31,9)]):
    w,d0,dep=curve(neck_rows,h)
    row=[]
    for j in range(104):
        t=TAU*(j/104-.5)
        a=abs(t)
        tendon=.246*g(a-(.71+.117*(h+13)),.154)+.117*g(a-(.44+.12*(h+13)),.111)
        throat=.365*g(t,.238)*g(h+12.84,.668)
        bump0=tendon+throat-.112*g(a-.33,.096)*g(h+12.16,2.52)
        p=((w+bump0)*sin(t),d0+(dep+bump0)*cos(t),h)
        row.append(len(nv)); nv.append(p)
        nc.append(lerp((.321,.139,.078),(.454,.204,.115),.57+.24*cos(t)))
        nr.append(.433)
    if prev:
        bridge(nf,prev,row)
    prev=row
mesh("Cou | sterno-cléido-mastoïdien",nv,nf,skin,body_group,breath,nc,nr)

def wool(name,c1,c2):
    m,n,L,b=material(name,rough=.76,spec=.22)
    setval(b,'Sheen Weight',.145)
    setval(b,'Sheen Roughness',.66)
    tex=n.new('ShaderNodeTexCoord')
    tex.location=(-1060,15)
    a=noise(n,L,tex.outputs['Object'],16.4,3.,(-835,0))
    b0=noise(n,L,tex.outputs['Object'],3.63,3.,(-835,-320))
    c=ramp(n,L,a,[(.24,c1),(.725,c2)],(-391,78))
    L(c,b.inputs['Base Color'])
    f=mathnode(n,L,'ADD',a,mathnode(n,L,'MULTIPLY',b0,.54,(-395,-420)),(-215,-294))
    bump(n,L,b,f,.037,.59,(38,-227))
    return m
wool1=wool("Laine | nuit bleue",(.007,.013,.016),(.032,.055,.064))
wool2=wool("Cachemire | ardoise",(.014,.026,.035),(.054,.082,.10))
def garment(name,rows,mat,count,style):
    vs=[]; fs=[]; prev=[]
    for h,w,dep,offset in rows:
        row=[]
        for j in range(count):
            t=TAU*j/count
            u,c=sin(t),cos(t)
            if style=='neck':
                rib=(.062*cos(142*t+.078*h)+.012*cos(284*t+.156*h))
                fold=.168*sin(6*t+.32*h)+.067*sin(t*13-h*.467)+.097*sin(h*3.21+.35*sin(7*t))
                dz=.28*cos(2*t+.57)-.13*u+.083*sin(8*t)+.038*sin(11*t+.8*h)
                x=(w+rib+fold)*u
                d=(dep+rib+fold)*c+offset
            else:
                shoulder=sm(8.,17.,w)
                fold=.175*sin(7*t+.39*h)+.19*sin(17*t+h*.32)*sm(5.,15.,w)
                dz=shoulder*(.9*abs(u)**2.2-.87*c+.26*sin(5*t))+.256*sin(t+.45)
                x=(w+fold)*u
                d=(dep+fold)*c+offset
            row.append(len(vs))
            vs.append((x,d,h+dz))
        if prev:
            bridge(fs,prev,row)
        prev=row
    return mesh(name,vs,fs,mat,body_group,breath)
garment("Pull | épaules",[
   (-31.2,25.,14.,-1.95),(-25.,25.5,13.91,-1.88),(-22.35,24.82,13.03,-1.86),
   (-20.42,23.3,12.24,-1.75),(-19.25,21.09,11.66,-1.92),(-18.57,18.24,11.14,-2.01),
   (-17.91,14.72,10.47,-2.11),(-16.98,11.69,9.51,-2.06),(-16.24,9.91,8.70,-1.87),
   (-15.84,8.71,8.13,-1.77),(-15.45,7.71,7.73,-1.74),(-15.36,6.51,6.76,-1.72)],wool2,164,'body')
garment("Col roulé | côtes",[
   (-17.99,8.56,8.52,-1.73),(-16.58,8.72,8.61,-1.74),(-16.21,8.58,8.51,-1.76),
   (-16.03,8.24,8.22,-1.87),(-15.86,8.32,8.32,-1.83),(-15.57,8.19,8.18,-1.84),
   (-15.31,7.95,7.89,-1.81),(-14.91,7.66,7.66,-1.75),(-14.57,7.55,7.62,-1.84),
   (-14.09,7.29,7.46,-1.86),(-13.61,7.05,7.25,-1.86),(-13.25,6.93,7.16,-1.87),
   (-13.04,6.81,7.01,-1.79),(-12.92,6.62,6.82,-1.77),(-12.96,6.38,6.65,-1.79),
   (-13.11,6.13,6.55,-1.80),(-13.42,5.89,6.32,-1.78),(-14.75,5.54,6.21,-1.74)],wool1,852,'neck')

# A continuous world gradient. Its horizon rotates with the actual camera.
W=bpy.data.worlds.new('Crépuscule')
S.world=W
W.use_nodes=True
wn=W.node_tree.nodes
wl=W.node_tree.links.new
wn.clear()
wo=wn.new("ShaderNodeOutputWorld")
bg=wn.new("ShaderNodeBackground")
cr=wn.new('ShaderNodeTexCoord')
split=wn.new('ShaderNodeSeparateXYZ')
cr.location=(-1270,0)
split.location=(-1060,0)
wl(cr.outputs['Normal'],split.inputs[0])
q=mathnode(wn,wl,'MULTIPLY',split.outputs['Z'],-2.33,(-835,210))
y=mathnode(wn,wl,'MULTIPLY',split.outputs['Y'],.092,(-827,-84))
x=mathnode(wn,wl,'MULTIPLY',split.outputs['X'],.128,(-823,-295))
grad=mathnode(wn,wl,'ADD',q,y,(-616,200))
grad=mathnode(wn,wl,'ADD',grad,x,(-449,150))
grad=mathnode(wn,wl,'ADD',grad,.53,(-267,150))
tone=ramp(wn,wl,grad,[(.02,(.008,.018,.024)),(.38,(.019,.055,.067)),
       (.65,(.052,.122,.137)),(.97,(.119,.190,.192))],(-65,170))
wl(tone,bg.inputs['Color'])
bg.inputs['Strength'].default_value=.624
bg.location=(203,100)
wo.location=(443,95)
wl(bg.outputs[0],wo.inputs['Surface'])

def area(name,pos,target,size,energy,color,shadow=True):
    obdata=bpy.data.lights.new(name,type='AREA')
    ob=bpy.data.objects.new(name,obdata)
    stage.objects.link(ob)
    ob.location=world(pos)
    ob.rotation_euler=(V(world(target))-ob.location).to_track_quat('-Z','Y').to_euler()
    obdata.shape='RECTANGLE'
    obdata.size,obdata.size_y=size
    obdata.color=color
    opt(obdata,"normalize",True)
    obdata.energy=energy
    obdata.use_shadow=shadow
    opt(obdata,"use_shadow_jitter",False)
    opt(obdata,"shadow_resolution_scale",.70)
    opt(obdata,"shadow_maximum_resolution",.024)
    return ob
keylight=area("Fenêtre | grande soie",(49.,45.,35.),(.3,5.,-1.8),(48.,65.),68200.,(1.,.855,.738))
area("Retour | bleu",(-42.,42.,9.),(-3.,3.,-3.),(57.,65.),12300.,(.692,.823,1.),False)
area("Contre-jour | laiton",(-34.,-27.,29.),(-4.,-2.,2.),(31.,49.),34700.,(1.,.666,.427))
area("Liseré | ardoise",(22.,-43.,17.),(4.,-5.,.2),(23.,57.),25400.,(.511,.776,1.))
area("Éclat | regard",(-6.2,42.,13.9),(0.,7.,.4),(10.5,7.),1890.,(1.,.953,.895),False)
area("Réflecteur | sol",(-5.,32.,-24.),(0.,5.,-5.),(43.,26.),1880.,(.984,.78,.664),False)

# Camera and animation. The orbital curve has a very short, almost
# stationary tangent at 90 degrees and comes to rest on the smile.
camdat=bpy.data.cameras.new("105 mm | portrait")
cam=bpy.data.objects.new("Kıyı | caméra",camdat)
stage.objects.link(cam)
S.camera=cam
camdat.type='PERSP'
camdat.lens=105.
camdat.sensor_fit='HORIZONTAL'
camdat.sensor_width=36.
camdat.clip_start=.75
camdat.clip_end=2300.
camdat.dof.use_dof=False
cam.rotation_mode='QUATERNION'
head.rotation_mode='XYZ'
angle_table=[(-12.,-12.39),(1.,-8.10),(18.,-1.97),(32.,6.44),(55.,25.64),(74.,47.22),
             (93.,75.91),(102.,86.88),(108.,89.95),(112.,90.14),(117.,88.05),
             (128.,74.39),(143.,44.22),(157.,18.56),(170.,6.77),(180.,4.03),(187.,3.86)]
def animate(o,fields,f):
    for field in fields:
        o.keyframe_insert(data_path=field,frame=f)

last_rot=None
for frame in range(1,181):
    sec=(frame-1)/30
    # expansion, a tiny swallow, a nod and a restrained turn of the head
    air=.53-.47*cos(1.54*sec+.47)
    turn=1.42*sin(sec*1.047-.5)-1.54*sm(113.,173.,frame)
    pitch=-.70+.75*sin(1.32*sec-.43)+.59*sm(140.,175.,frame)
    tilt=-1.36+.46*sin(1.25*sec+.39)+2.29*sm(129.,177.,frame)
    breath.location=(.026*sin(sec*1.304),-.065*air,.19*air)
    head.location=(.072*sin(.985*sec),pivot[1]-.113*sin(1.05*sec),pivot[2]-.089*air)
    head.rotation_euler=tuple(math.radians(a) for a in (pitch,tilt,turn))
    animate(breath,('location',),frame)
    animate(head,('location','rotation_euler'),frame)
    A=math.radians(curve(angle_table,frame)[0]+turn)
    prof=sin(A)**2
    # Horizontal gate gives a 20.25 mm vertical gate, maintaining full chin
    # and brow clearance as perspective varies.
    span=32.46-.95*sm(1.,54.,frame)+1.04*prof-1.46*sm(129.,180.,frame)
    distance=span*camdat.lens/(camdat.sensor_width*9/16)
    z0=-3.23+.52*sm(1.,55.,frame)-.43*prof+.37*sm(132.,176.,frame)
    forward=V((sin(A),-cos(A),0.))
    right=V((cos(A),sin(A),0.))
    center=V((0.,0.,z0))+forward*(4.27*(1.-prof)+.93*prof)
    center+=right*(-2.29*sin(A)+.45*(1.-sm(2.,63.,frame)))
    rise=4.2-1.34*prof+.95*cos(.842*sec)
    cam.location=center+distance*forward+V((0.,0.,rise))
    rotation=(center-cam.location).to_track_quat('-Z','Y')
    if last_rot is not None and last_rot.dot(rotation)<0.:
        rotation.negate()
    cam.rotation_quaternion=rotation
    last_rot=rotation.copy()
    animate(cam,('location','rotation_quaternion'),frame)
    keylight.data.energy=68200.*(1.+.039*sm(128.,178.,frame))
    keylight.data.keyframe_insert(data_path="energy",frame=frame)
for fr,title in ((1,"I    Uzak"),(22,"II   Bakış"),(73,"III  Üç çeyrek"),
                 (109,"IV   Profil"),(146,"V    Dönüş"),(175,"VI   Gülümseme")):
    S.timeline_markers.new(title,frame=fr)

# Original score: damped bronze, gut strings and a fine wash of surf.
# Time is measured from the beginning of the first exposed frame.
def score(path):
    import wave
    sr=48000
    total=6*sr
    time=np.arange(total,dtype=np.float64)/sr
    audio=np.zeros((total,2),dtype=np.float64)
    gen=np.random.default_rng(17311)
    freq=np.fft.rfftfreq(total,1./sr)
    def band(lo,hi):
        spectrum=np.fft.rfft(gen.normal(0.,1.,total))
        w=(1.-np.exp(-(freq/lo)**2))*np.exp(-(freq/hi)**2)
        v=np.fft.irfft(spectrum*w,n=total)
        return v/(v.std()+1.e-10)
    def route(v,pan):
        audio[:,0]+=v*sqrt(.5-.5*pan)
        audio[:,1]+=v*sqrt(.5+.5*pan)
    def offset(f):
        return (f-1.)/30.
    def note(f,hz,amp,life,pan,soft=.024):
        t=np.maximum(time-offset(f),0.)
        attack=1.-np.exp(-t/soft)
        wave0=np.zeros(total)
        for j,k in enumerate((1.,.42,.237,.088,.053,.031,.017,.008),1):
            h=hz*j*sqrt(1.+.00019*j*j)
            mod=.009*j*np.sin(TAU*(3.61+.019*j)*t)*np.exp(-t/1.77)
            part=TAU*h*t+mod+gen.uniform(0.,TAU)
            wave0+=k*np.exp(-t*(.787+.24*j)/life)*(.78*np.sin(part)+.22*np.sin(part+TAU*.63*t))
        route(amp*attack*wave0,pan)
    def swell(f,hz,amp,life,pan):
        t=np.maximum(time-offset(f),0.)
        arc=np.sin(pi*np.clip(t/life,0.,1.))**1.56
        string=0.
        for j in range(1,7):
            rand=gen.uniform(0.,TAU)
            phi=TAU*hz*t*j+.026*j*np.sin(TAU*4.7*t)+rand
            string=string+(np.sin(phi)+.43*np.sin(phi+TAU*.46*t))/(j**1.87)
        route(amp*arc*string,pan)
    def silk(f,duration,level,pan,lo,hi):
        t=time-offset(f)
        route(level*band(lo,hi)*np.exp(-((t/duration)**2)),pan)

    for ch in range(2):
        surf=.012*band(81.,386.)+.0037*band(510.,2650.)
        audio[:,ch]+=surf*(.64+.21*np.cos(time*1.55+.31*ch)+.16*np.sin(time*2.74))
    note(1,146.832,.102,2.14,-.34,.046)
    note(5,220.,.047,2.29,.33,.088)
    silk(19,.073,.0037,-.11,850.,5500.)
    note(23,369.994,.073,1.79,-.18)
    note(28,554.365,.046,1.13,.36)
    swell(4,73.416,.058,4.27,-.05)
    swell(24,220.,.042,3.71,.51)
    swell(39,293.665,.026,3.28,-.63)
    note(64,246.942,.055,1.48,.42,.052)
    silk(85,.68,.006,.35,121.,1000.)
    note(95,110.,.077,1.97,-.24,.076)
    note(108,440.,.068,1.43,.19,.046)
    note(112,659.255,.019,1.12,-.47,.055)
    swell(94,164.814,.037,2.85,.33)
    silk(143,.084,.004,-.16,790.,4920.)
    note(146,146.832,.121,1.24,-.08,.039)
    note(148,293.665,.078,1.13,-.31)
    note(151,369.994,.063,1.19,.39)
    note(155,554.365,.034,.86,-.29)
    note(161,739.989,.018,.63,.24)
    # A short cross-channel diffusion network, with no circular wrap.
    dry=audio.copy()
    for i,delay in enumerate((.021,.037,.055,.094,.161,.231,.319,.476,.613,.83)):
        delta=int(sr*delay)
        audio[delta:]+=dry[:-delta,::-1 if i%2 else 1]*(.166*np.exp(-delay*3.28))
    audio=np.tanh(audio*2.67)
    env=np.sin(.5*pi*np.clip(time/.043,0.,1.))**2
    env*=np.sin(.5*pi*np.clip((6.-time)/.607,0.,1.))**2
    audio*=env[:,None]
    pcm=np.rint(audio*(23800./max(np.max(np.abs(audio)),.0001))).astype('<i2')
    with wave.open(path,'wb') as stream:
        stream.setnchannels(2)
        stream.setframerate(sr)
        stream.setsampwidth(2)
        stream.writeframes(pcm.tobytes())

sound_file=os.path.join(ROOT,'sound.wav')
score(sound_file)
editor=S.sequence_editor_create()
soundstrip=editor.strips.new_sound("Kıyı • 48 kHz",sound_file,1,1)
opt(soundstrip,'frame_final_duration',180)
audio_block=soundstrip.sound
try:
    audio_block.pack()
except (AttributeError,RuntimeError,TypeError):
    try:
        bpy.ops.file.pack_all()
    except RuntimeError as error:
        print("Audio is available next to film.blend:",error)
S.frame_set(1)
bpy.context.view_layer.objects.active=face
face.select_set(True)
for screen in bpy.data.screens:
    for area_ui in screen.areas:
        if area_ui.type=='VIEW_3D' and area_ui.spaces.active.region_3d:
            space=area_ui.spaces.active
            space.region_3d.view_perspective='CAMERA'
            space.overlay.show_overlays=False
            space.clip_end=2300.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'film.blend'))
