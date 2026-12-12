import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)

# SEDEF   /   a six-second exterior study in ice, metal and light
# A miniature in arbitrary stage coordinates. No external resources or handlers.
import math
import random
import wave
from pathlib import Path
import numpy as np
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sc = bpy.context.scene
sc.name = "SEDEF  /  The thaw"
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x = 1920
sc.render.resolution_y = 1080
sc.render.resolution_percentage = 100
sc.render.pixel_aspect_x = sc.render.pixel_aspect_y = 1.0
sc.render.fps = 30
sc.render.fps_base = 1.0
sc.frame_start, sc.frame_end, sc.frame_step = 1, 180, 1
sc.render.use_compositing = True
sc.render.use_sequencer = False
sc.render.film_transparent = False
sc.eevee.taa_render_samples = 4

def option(ob, attr, val):
    if hasattr(ob, attr):
        try:
            setattr(ob, attr, val)
            return True
        except (TypeError, ValueError, AttributeError):
            pass
    return False

option(sc.eevee, "taa_samples", 4)
option(sc.eevee, "use_raytracing", False)
option(sc.eevee, "shadow_pool_size", '512')
option(sc.eevee, "use_volumetric_shadows", False)
option(sc.render, "use_motion_blur", True)
option(sc.render, "motion_blur_shutter", .27)
option(sc.render, "motion_blur_position", 'CENTER')
option(sc.render, "use_persistent_data", False)
option(sc.render, "dither_intensity", 1.0)
sc.view_settings.view_transform = 'AgX'
option(sc.view_settings, "look", 'AgX - Medium High Contrast')
sc.view_settings.exposure = -.50
sc.view_settings.gamma = 1.0
sc.world = bpy.data.worlds.new("Glacier bounce")
sc.world.color = (.13, .215, .32)
rng = random.Random(27021)
np_rng = np.random.default_rng(27021)
pi = math.pi
tau = 2*pi
sin, cos = math.sin, math.cos

def ease(a, b, x):
    u = min(1., max(0., (x-a)/(b-a)))
    return u*u*(3.-2.*u)

def interp(x, points):
    for (a, u), (b, v) in zip(points, points[1:]):
        if x <= b:
            return u+(v-u)*ease(a, b, x)
    return points[-1][1]

def curves(ob, prop, values):
    for f, val in values:
        setattr(ob, prop, val)
        ob.keyframe_insert(data_path=prop, frame=f)

def animate(ob, prop, func, step=1, start=1, end=180):
    frames = list(range(start, end, step)) + [end]
    curves(ob, prop, ((f, func(f)) for f in frames))

def group(name):
    c = bpy.data.collections.new(name)
    sc.collection.children.link(c)
    return c

RIG = group("00   |   Long lens")
VES = group("01   |   Sedef   •   porcelain and bronze")
RIM = group("02   |   Rime")
BEAM = group("03   |   Incandescence")
FOG = group("04   |   Sea of vapour")
BASE = group("05   |   Winter apron")
SKY = group("06   |   First sun")
LIT = group("07   |   Reflected light")

def obj(name, data, coll, parent=None):
    o = bpy.data.objects.new(name, data)
    coll.objects.link(o)
    if parent is not None:
        o.parent = parent
    return o

def empty(name, coll, parent=None):
    o = obj(name, None, coll, parent)
    o.empty_display_type = 'PLAIN_AXES'
    o.empty_display_size = .45
    return o

def lift(f):
    return .00150*max(0., f-55)**2

def rattle(f):
    return .0015+.013*ease(20, 40, f)*(1-.74*ease(63, 112, f))

def carrier(f):
    d = rattle(f)
    return (d*(cos(f*1.9)+.42*sin(f*2.7))+.16*ease(75, 180, f),
            .018*sin(.05*f)+d*sin(1.76*f),
            lift(f)+d*(sin(f*1.69)+.58*cos(2.49*f)))

hull = empty("Ascent", VES)
animate(hull, 'location', carrier)
animate(hull, 'rotation_euler', lambda f: (.002*sin(.048*f), .007*ease(66,155,f),
        .063+.036*ease(1, 180, f)+.0003*sin(1.71*f)), 2)
mouth = empty("Light origin", BEAM, hull)
mouth.location.z = 2.93

# Shader helpers. Every animation lives in a normal Blender datablock.
def node(nt, kind, x=0, y=0, name=""):
    n = nt.nodes.new(kind)
    n.location = (x, y)
    if name:
        n.label = name
    return n

def put(nt, sock, value):
    if isinstance(value, bpy.types.NodeSocket):
        nt.links.new(value, sock)
    elif value is not None:
        sock.default_value = value

def wire(nt, n, inputs):
    for idx, val in enumerate(inputs):
        put(nt, n.inputs[idx], val)
    return n.outputs[0]

def matbase(name, transparent=False):
    m = bpy.data.materials.new(name)
    if m.node_tree is None:
        m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = node(t, "ShaderNodeOutputMaterial", 1310, 30)
    if transparent:
        m.surface_render_method = 'BLENDED'
        option(m, 'use_transparency_overlap', False)
        option(m, 'use_transparent_shadow', True)
        option(m, 'use_backface_culling', True)
        option(m, 'use_backface_culling_shadow', True)
    return m, t, out.inputs['Surface']

def scalar(t, op, a, b=None, x=0, y=0, clamp=False):
    n = node(t, "ShaderNodeMath", x, y)
    n.operation = op
    n.use_clamp = clamp
    return wire(t, n, (a, b))

def add(t, a, b, x=0, y=0):
    return scalar(t, "ADD", a, b, x, y)

def mul(t, a, b, x=0, y=0):
    return scalar(t, "MULTIPLY", a, b, x, y)

def vec(t, op, a, b=None, x=-650, y=0):
    n = node(t, 'ShaderNodeVectorMath', x, y)
    n.operation = op
    put(t, n.inputs[0], a)
    if b is not None:
        put(t, n.inputs[3 if op == 'SCALE' else 1], b)
    return n.outputs[1 if op in ('DOT_PRODUCT', 'DISTANCE', 'LENGTH') else 0]

def parts(t, source, x=-600, y=200):
    n = node(t, "ShaderNodeSeparateXYZ", x, y)
    put(t, n.inputs[0], source)
    return n.outputs

def remap(t, src, lo, hi, a=0., b=1., x=0, y=0):
    n = node(t, 'ShaderNodeMapRange', x, y)
    n.clamp = True
    n.interpolation_type = 'SMOOTHSTEP'
    return wire(t, n, (src, lo, hi, a, b))

def rgba(v):
    return (*v, 1.) if len(v) == 3 else v

def colorway(t, src, points, x=0, y=200):
    n = node(t, 'ShaderNodeValToRGB', x, y)
    r = n.color_ramp
    r.elements.remove(r.elements[1])
    for i, (pos, c) in enumerate(points):
        el = r.elements.new(pos) if i else r.elements[0]
        el.position = pos
        el.color = rgba(c)
    r.interpolation = 'EASE'
    put(t, n.inputs[0], src)
    return n.outputs['Color']

def mix(t, a, b, fac, x=0, y=0, mode='MIX'):
    n = node(t, 'ShaderNodeMix', x, y)
    n.data_type = 'RGBA'
    n.blend_type = mode
    n.clamp_result = False
    if isinstance(a, tuple):
        a=rgba(a)
    if isinstance(b, tuple):
        b=rgba(b)
    left,right = [sock for sock in n.inputs if sock.type=='RGBA']
    put(t,n.inputs[0],fac)
    put(t,left,a)
    put(t,right,b)
    return next(sock for sock in n.outputs if sock.type=='RGBA')

def value(t, points, x, y, label=''):
    n = node(t, "ShaderNodeValue", x, y, label).outputs[0]
    curves(n, 'default_value', points)
    return n

def tex(t, p, size, detail=3., rough=.60, distortion=0., x=-400, y=0, w=None):
    n = node(t, 'ShaderNodeTexNoise', x, y)
    if w is not None:
        n.noise_dimensions = '4D'
        put(t, n.inputs['W'], w)
    for key, v in (('Vector',p), ('Scale',size), ('Detail',detail),
                   ('Roughness',rough), ('Distortion',distortion)):
        put(t, n.inputs[key], v)
    return n.outputs['Fac']

def attribute(t, name, x=-700, y=-350):
    n = node(t, 'ShaderNodeAttribute', x, y)
    n.attribute_name = name
    return n.outputs['Fac']

def firelit(t, target, color, power, alpha=None):
    n = node(t, "ShaderNodeEmission", 810, 150)
    put(t, n.inputs['Color'], rgba(color) if isinstance(color, tuple) else color)
    put(t, n.inputs['Strength'], power)
    out = n.outputs[0]
    if alpha is not None:
        clear = node(t, 'ShaderNodeBsdfTransparent', 785, -60)
        n = node(t, 'ShaderNodeMixShader', 1060, 50)
        out = wire(t, n, (alpha, clear.outputs[0], out))
    put(t, target, out)

def glow(name, color, power):
    m, t, dst = matbase(name)
    firelit(t, dst, color, power)
    return m

def finish(name, base, metal=.7, rough=.32, grain=0., frost=0., brushing=False):
    m,t,dst = matbase(name)
    m.diffuse_color = rgba(base)
    p = node(t, "ShaderNodeBsdfPrincipled", 840, 50)
    put(t, dst, p.outputs[0])
    p.inputs['Base Color'].default_value = rgba(base)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = .19 if metal>.3 else .10
        p.inputs['Coat Roughness'].default_value = rough*.7
    if grain or frost:
        coord = node(t, "ShaderNodeTexCoord", -1320, 150).outputs['Object']
        detail = vec(t, 'MULTIPLY', coord, (1.7, 1.7, 16.) if brushing else (2.3, 2.3, .55), -1080, 50)
        stain = tex(t, detail, 3.1, 4.3, .67, .20, -810, 260)
        micro = tex(t, detail, 52. if not brushing else 12., 2.3, .62, .1, -805, -250)
        tint = colorway(t, stain, [(.20,tuple(.49*i for i in base)),
                                  (.76,tuple(1.22*i for i in base))], -410, 460)
        gloss = remap(t, stain, .24, .72, max(.10,rough-.115), rough+.12, -310, 95)
        bump = node(t, 'ShaderNodeBump', 510, -260)
        bump.inputs['Strength'].default_value = grain
        bump.inputs['Distance'].default_value = .009 if not brushing else .0038
        put(t, bump.inputs['Height'], micro)
        put(t, p.inputs['Normal'], bump.outputs[0])
        if frost:
            cloud = tex(t, coord, 2.8, 5., .64, .36, -795, 655)
            s = add(t, cloud, mul(t, micro, .27, -510,-230), -365, 710)
            cover = remap(t, s, .68-.16*frost, .89-.16*frost, 0., .94, -90, 620)
            tint = mix(t, tint, (.72,.855,.946), cover, 230, 400)
            gloss = add(t, gloss, mul(t, cover, .17, 70,-75), 330,100)
            put(t, p.inputs['Metallic'], mul(t, metal, scalar(t,'SUBTRACT',1.,cover, 0,110), 540,240))
        put(t, p.inputs['Roughness'], gloss)
        put(t, p.inputs['Base Color'], tint)
    return m

# Geometry batches keep the number of scene objects small.
def mesh_obj(name, vertices, faces, coll, mats, parent=None, ids=None, smooth=False, props=None):
    mesh = bpy.data.meshes.new(name)
    if isinstance(vertices, np.ndarray):
        vertices = vertices.reshape(-1,3).tolist()
    if isinstance(faces, np.ndarray):
        faces = faces.tolist()
    mesh.from_pydata(vertices, [], faces)
    for m in mats:
        mesh.materials.append(m)
    if ids is not None:
        mesh.polygons.foreach_set('material_index', np.asarray(ids, dtype=np.int32).ravel())
    if smooth:
        mesh.polygons.foreach_set('use_smooth', np.ones(len(faces), dtype=np.bool_))
    if props:
        for prop, data in props.items():
            attr = mesh.attributes.new(name=prop, type='FLOAT', domain='POINT')
            attr.data.foreach_set('value', np.ascontiguousarray(data, dtype=np.float32).ravel())
    mesh.update()
    return obj(name, mesh, coll, parent)

def bevel(o, amount, seg=2):
    b = o.modifiers.new("Catch light", 'BEVEL')
    b.width, b.segments = amount, seg
    b.limit_method = 'ANGLE'
    b.angle_limit = .44
    b.harden_normals = True
    return o

def grid_indices(rows, cols, closed_rows=False, closed_cols=True, reverse=False):
    ids = np.arange(rows*cols).reshape(rows, cols)
    b = np.roll(ids, -1, axis=1)
    result = np.stack((ids, b, np.roll(b, -1, axis=0), np.roll(ids, -1, axis=0)), axis=-1)
    if not closed_cols:
        result = result[:,:-1]
    if not closed_rows:
        result = result[:-1]
    result = result.reshape(-1,4)
    return result[:,::-1] if reverse else result

def sculpt(o, samples, points):
    # A local linear basis with at most two nonzero weights at any frame.
    o.shape_key_add(name='Rest', from_mix=False)
    for i in range(1, len(samples)):
        f = samples[i]
        k = o.shape_key_add(name="t %03d" % f, from_mix=False)
        k.data.foreach_set('co', np.ascontiguousarray(points(f), dtype=np.float32).ravel())
        weights = [(samples[i-1], 0.), (f, 1.)]
        if i+1<len(samples):
            weights.append((samples[i+1], 0.))
        curves(k, 'value', weights)
    o.data.update()

def polar(a, r, z):
    return (r*sin(a), -r*cos(a), z)

class Batch:
    def __init__(self):
        self.v, self.f, self.m, self.idx = [], [], [], []
    def patch(self, vertices, faces, material):
        n = len(self.v)
        self.v.extend(vertices)
        self.f.extend(tuple(n+j for j in face) for face in faces)
        if material not in self.m:
            self.m.append(material)
        self.idx.extend([self.m.index(material)]*len(faces))
    def panel(self, profile, a, b, mat, steps=8, depth=.045):
        p = profile + [(r-depth,z) for r,z in reversed(profile)]
        verts = [polar(a+(b-a)*i/steps,r,z) for i in range(steps+1) for r,z in p]
        L = len(p)
        faces = [(i*L+j, (i+1)*L+j, (i+1)*L+(j+1)%L, i*L+(j+1)%L)
                 for i in range(steps) for j in range(L)]
        faces.extend((tuple(range(L)), tuple(range(steps*L,(steps+1)*L))[::-1]))
        self.patch(verts,faces,mat)
    def ring(self, profile, mat, count=192, close=True):
        v = [polar(tau*i/count,r,z) for i in range(count) for r,z in profile]
        L = len(profile)
        f = [(i*L+j, (i+1)%count*L+j, (i+1)%count*L+(j+1)%L, i*L+(j+1)%L)
             for i in range(count) for j in range(L if close else L-1)]
        self.patch(v,f,mat)
    def band(self, r, z, width, mat, depth=.06, count=192):
        lo, hi = z-width/2, z+width/2
        self.ring([(r-depth,lo),(r,lo),(r,hi),(r-depth,hi)], mat, count)
    def cube(self, cen, dims, mat, a=0.):
        w,d,h = (s*.5 for s in dims)
        x,y,z = cen
        verts = [(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z+t)
                 for t in (-h,h) for u,v in ((-w,-d),(w,-d),(w,d),(-w,d))]
        self.patch(verts, [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),
                           (2,3,7,6),(3,0,4,7)],mat)
    def bar(self, p1, p2, r, mat, sides=8, end=None):
        a,b = Vector(p1), Vector(p2)
        k = (b-a).normalized()
        u = k.orthogonal().normalized()
        v = k.cross(u)
        vs = [p+rr*(u*cos(tau*i/sides)+v*sin(tau*i/sides))
              for p,rr in ((a,r),(b,end if end is not None else r)) for i in range(sides)]
        fs = [(i,(i+1)%sides,sides+(i+1)%sides,sides+i) for i in range(sides)]
        fs.extend((tuple(range(sides))[::-1],tuple(range(sides,2*sides))))
        self.patch(vs, fs, mat)
    def make(self, name, coll, parent=None, edge=0., smooth=False):
        o = mesh_obj(name, self.v, self.f, coll, self.m, parent, self.idx, smooth)
        if edge:
            bevel(o, edge)
        return o

iron = finish("Blued steel", (.068,.094,.132), .84,.30,.26,0.,True)
coal = finish("Velvet carbon", (.024,.034,.048), .29,.46,.24)
silver = finish("Turned silver", (.52,.60,.67), .92,.22,.22,0.,True)
pewter = finish("Weathered titanium", (.22,.285,.33), .81,.31,.29,.25,True)
copper = finish("Rose bronze", (.59,.226,.063), .84,.26,.18,0.,True)
saffron = finish("Fired ochre", (.82,.258,.029), .39,.31,.22,.18)
porcelain = finish("Polar shell", (.62,.73,.79), .48,.29,.32,.87)
frozen = finish("Rime over zinc", (.36,.48,.56), .62,.34,.35,1.)
snow = finish("Salt ice", (.80,.92,1.), .12,.31,.46,.80)
ice = finish("Glassy flakes", (.55,.82,.99), .46,.15)
cerulean = finish("Glacier glass", (.022,.106,.145), .72,.118,.14)
wick = glow("Cool witness", (.34,.86,1.), 6.)
amber = glow("Amber practicals", (1.,.205,.025), 10.)
pearl = glow("Glint", (.83,.945,1.), 2.9)

body, seam, spine, skin, badges, dust = (Batch() for _ in range(6))
body.ring([(.015,3.22),(1.22,3.18),(1.84,3.02),(2.19,3.06),(2.36,3.26),
           (3.09,3.59),(3.92,4.43),(4.23,5.53),(4.15,6.05),(4.08,7.38),
           (3.96,10.3),(3.75,11.6),(3.29,12.7),(2.23,13.9),(.08,14.48)],
          iron, 224, False)
body.ring([(.02,3.21),(1.51,3.12),(1.78,3.02),(1.88,2.89),(2.,2.9),
           (2.14,3.12),(2.07,3.29),(.02,3.3)], coal)
body.ring([(1.83,3.03),(1.90,2.90),(1.97,2.864),(2.09,2.864),
           (2.17,2.93),(2.25,3.12),(2.28,3.24),(2.02,3.27)],pewter)
for r,z,h,m in [(1.855,2.948,.046,copper),(1.997,2.862,.032,silver),
                (2.131,2.912,.036,silver),(2.191,2.991,.038,iron),
                (2.24,3.084,.052,copper),(2.26,3.16,.034,silver),
                (2.42,3.273,.108,iron),(2.455,3.314,.029,copper),
                (2.475,3.369,.032,silver),(3.99,4.465,.081,iron),
                (4.315,5.579,.083,silver),(4.312,5.656,.053,copper),
                (4.246,5.744,.045,iron),(4.244,5.915,.04,silver),
                (4.265,6.033,.124,pewter),(4.155,7.37,.036,silver),
                (4.167,7.45,.063,copper),(4.01,9.86,.15,iron),
                (3.84,11.46,.10,copper)]:
    seam.band(r,z,h,m)
for i in range(8):
    seam.band(2.253+i*.015,3.161+i*.014,.008,iron if i%2 else copper)
for j in range(48):
    a = j*tau/48
    spine.panel([(2.287,3.18),(2.51,3.395),(3.18,3.68),(3.93,4.48)],
                a+.008,a+.122,pewter if j%3 else iron,5,.051)
    spine.panel([(2.17,2.943),(2.208,3.014),(2.254,3.093)],
                a+.006,a+.125,iron if j%4 else copper,5,.032)
    for k in range(2):
        t = a+.027+.064*k
        badges.bar(polar(t,2.20,3.03), polar(t,2.253,3.025),.016,silver,6)
    for k in range(3):
        t=a+.021+k*.043
        badges.bar(polar(t,2.58,3.4),polar(t,3.31,3.79),
                   .016 if k!=1 else .028, copper if j%6==0 else silver,6)
    if j%4==1:
        badges.panel([(2.31,3.19),(2.352,3.23)],a+.023,a+.101,wick,5)
# Interlocking tall curved porcelain leaves. Recessed bays break the circular outline.
for j in range(28):
    a = tau*(j+.15)/28
    b = a+tau/28
    deep = j%7==4
    accent = j%7==3
    m = (frozen,porcelain,porcelain,porcelain,iron,frozen,porcelain)[j%7]
    if not deep:
        skin.panel([(3.07,3.568),(3.43,3.805),(3.89,4.20),(4.204,4.695),
                    (4.354,5.152),(4.36,5.496)],a+.003,b-.003,m,10,.11)
        skin.panel([(4.365,5.36),(4.366,5.466)],a+.008,b-.008,
                   saffron if accent else pewter,10,.024)
        skin.panel([(3.425,3.782),(3.60,3.922)],a+.012,b-.012,iron,9,.055)
        skin.panel([(3.24,3.657),(3.42,3.776)],a+.006,b-.006,
                   copper if j%4 else silver,9,.048)
        for delta in (.021,.20):
            t = a+delta
            badges.bar(polar(t,4.312,5.26),polar(t,4.38,5.26),.025,iron,8)
            badges.bar(polar(t,3.78,4.13),polar(t,3.837,4.104),.020,pewter,8)
        if accent:
            skin.panel([(3.82,4.095),(4.22,4.69),(4.379,5.167),(4.38,5.35)],
                       a+.126,b-.012,saffron,5,.035)
            for k in range(6):
                t = a+.02+k*.012
                badges.bar(polar(t,4.148,4.566), polar(t,4.23,4.747),.014,iron,6)
    else:
        for k in range(7):
            t = a+.023+k*.03
            spine.bar(polar(t,3.09,3.56),polar(t,4.09,4.63),.038,copper if k%2 else silver)
            spine.bar(polar(t,4.09,4.63),polar(t,4.28,5.52),.032,pewter)
        for z,r in [(3.86,3.47),(4.15,3.73),(4.58,4.10),(4.9,4.20),(5.31,4.29)]:
            badges.panel([(r,z),(r+.044,z+.063)],a,b,iron,10)
    skin.panel([(4.215,6.104),(4.243,6.315),(4.181,7.292)],a+.003,b-.003,
               m if not deep else saffron,10,.073)
    skin.panel([(4.17,7.535),(4.057,9.74)],a+.003,b-.003,porcelain,10,.105)
    skin.panel([(4.014,9.971),(3.865,11.33)],a+.003,b-.003,frozen,10,.104)
    spine.panel([(4.24,5.743),(4.237,5.904)],a+.005,b-.005,cerulean,10,.08)
    if j%3 != 2:
        badges.panel([(4.248,5.779),(4.248,5.804)],a+.027,b-.07,wick,8,.02)
    for i in range(6):
        t = a+.025+i*.034
        badges.cube(polar(t,4.27,5.986),(.045,.034,.046),silver,t)
    if j%7 in (0,6,5):
        skin.panel([(4.252,6.324),(4.222,6.816)],a+.01,b-.01,iron,9,.038)
        skin.panel([(4.264,6.387),(4.241,6.745)],a+.024,b-.024,cerulean,9,.031)
        for i in range(2):
            t = a+.046+i*.131
            badges.cube(polar(t,4.258,6.55),(.022,.04,.325),pewter,t)
    if j%7==3:
        for i in range(3):
            badges.cube(polar(a+.114,4.244,6.27+i*.09),(.48,.032,.042),copper,a+.114)
for j in range(8):
    a = (j+.5)*tau/8+.05
    for u in (-.057,.057):
        spine.panel([(2.55,3.336),(2.81,3.379),(3.47,3.70),(3.94,4.14),
                     (4.25,4.671),(4.414,5.16),(4.411,5.51)],a+u-.009,a+u+.009,
                    silver,3,.098)
    spine.panel([(2.60,3.347),(2.86,3.412),(3.49,3.706),(3.97,4.164),
                 (4.261,4.669),(4.42,5.17),(4.412,5.498)],a-.046,a+.046,iron,6,.075)
    badges.panel([(3.72,3.914),(3.78,3.969)],a-.032,a+.032,wick,5,.035)
    badges.panel([(4.40,5.083),(4.43,5.174)],a-.044,a+.044,copper,5)
body.make("Dark nested curve", VES, hull, smooth=True)
seam.make("Spun latitudes", VES, hull, .005)
skin.make("Ceramic carapace", VES, hull, .012)
spine.make("Recesses and bright ribs", VES, hull, .006)
badges.make("Glass slits, straps, pins", VES, hull, .003)

# Accretions on ledges and thousands of individual crystal facets.
ledges=[(2.184,2.998),(2.421,3.276),(3.425,3.804),(4.34,5.546),(4.259,6.075),(4.18,7.482)]
for r,z in ledges:
    for i in range(36):
        a=rng.uniform(-1.84,1.54)
        width=rng.uniform(.018,.132)
        thickness=rng.uniform(.013,.055)
        for j in range(rng.randint(4,14)):
            t=a+rng.random()*width
            q=rng.uniform(.006,.024)
            h=thickness*rng.uniform(.4,2.)
            dust.bar(polar(t,r+.014,z+.013),polar(t+.004,r+.028,z-h),
                     q,snow if j%3 else ice,5,.002)
for i in range(720):
    a=rng.uniform(-1.48,1.43)
    z=rng.uniform(4.73,5.146)
    r=4.204+(z-4.695)*.328
    d=rng.uniform(.002,.012)
    dust.bar(polar(a,r-.006,z),polar(a,r+d,z),d,ice if i%4 else snow,5,.002)
coat = dust.make("Condensation and needles", RIM, hull)
animate(coat, "location", lambda f: (0.,.0009*sin(f*2.11),.0024*cos(f*1.47)),2)

# A fixed, sheltered camera, a small pre-lift push and a late tilt through the cloud.
def sight(f):
    x = .43-.27*ease(1,58,f)-1.64*ease(81,167,f)
    z = 4.04-.17*ease(1,40,f)+lift(f)-1.65*ease(62,107,f)-.94*ease(104,131,f)+.65*ease(138,173,f)
    return x,z

def camera_pos(f):
    return (.81-.72*ease(1,92,f),-43.+.18*ease(1,62,f),.635+.071*ease(1,48,f))

def camera_angles(f):
    x,z=sight(f)
    amp = (.006+.017*ease(16,32,f)+.081*ease(31,39,f)*(1.-.55*ease(45,77,f))
           +.083*math.exp(-((f-107)/10.)**2)-.021*ease(137,176,f))
    x+=amp*(.67*sin(.83*f)+.66*cos(1.314*f)+.28*sin(2.84*f))
    z+=amp*(.79*cos(.93*f)+.47*sin(1.78*f)+.44*cos(2.191*f))
    v=Vector((x,0,z))-Vector(camera_pos(f))
    rot=v.to_track_quat('-Z','Y').to_euler('XYZ')
    rot.rotate_axis('Z', -.021+.03*ease(42,133,f)+.003*sin(f*.113)+.012*amp*sin(1.05*f))
    return tuple(rot)

camdata=bpy.data.cameras.new("Compression")
cam=obj("Protected camera",camdata,RIG)
sc.camera=cam
camdata.sensor_fit='HORIZONTAL'
camdata.sensor_width=36.
camdata.clip_start=.17
camdata.clip_end=560.
camdata.dof.use_dof=True
camdata.dof.aperture_blades=9
camdata.dof.aperture_fstop=2.65
camdata.dof.aperture_ratio=1.09
animate(cam, 'location', camera_pos,3)
animate(cam, 'rotation_euler', camera_angles)
animate(camdata, 'lens',lambda f: 104.+8.*ease(1,66,f)-26.*ease(82,155,f)+2.3*ease(155,180,f),2)
animate(camdata.dof,'focus_distance',lambda f:
        math.hypot(39.3+1.8*ease(1,58,f),sight(f)[1])-
        26.*ease(91,109,f)*(1.-ease(111,135,f)),2)
for frame,label in [(1,'Rime'),(22,'Reflection'),(36,'White'),(56,'Release'),
                    (106,'Whiteout'),(134,'Breakwater'),(166,'Orbit')]:
    marker=sc.timeline_markers.new(label,frame=frame)
    if frame==1:
        marker.camera=cam

# Dome with high, wind-combed cirrus, a narrow peach horizon and an amber sun.
sky,nt,out=matbase("Ice sky  /  east")
option(sky,'use_backface_culling_shadow',True)
pos=node(nt,'ShaderNodeNewGeometry',-1960,180).outputs['Position']
direction=vec(nt,'NORMALIZE',vec(nt,'SUBTRACT',pos,(0.,-43.,.64),-1750,100),x=-1540,y=100)
height=parts(nt,direction,-1320,510)['Z']
air=remap(nt,height,-.29,.91,0.,1.,-1110,535)
grad=colorway(nt,air,[(0.,(.29,.32,.39)),(.105,(.85,.65,.49)),(.155,(1.86,1.17,.68)),
                         (.241,(.85,.75,.71)),(.38,(.30,.50,.67)),(.61,(.108,.25,.41)),
                         (.90,(.028,.083,.174)),(1.,(.011,.033,.085))],-845,665)
stretch=vec(nt,'MULTIPLY',direction,(3.2,4.7,22.),-1250,25)
cirrus=tex(nt,stretch,2.1,6.,.64,.39,-1030,90)
thin=remap(nt,cirrus,.44,.79,0.,.47,-789,116)
sunvec=tuple(Vector((.151,1.,.083)).normalized())
dist=vec(nt,'DISTANCE',direction,sunvec,-1160,-322)
dawn=remap(nt,dist,.035,.53,1.,0.,-917,-330)
glaze=mix(nt,grad,(1.33,1.12,.97),thin,-415,461)
sunside=mix(nt,glaze,(1.93,.78,.226),dawn,-172,365,'ADD')
haze=remap(nt,dist,.001,.119,1.,0.,-550,-130)
disk=remap(nt,dist,.0085,.0104,1.,0.,-535,-372)
halo=mix(nt,sunside,(3.15,1.21,.28),haze,81,314,'ADD')
sun=mix(nt,halo,(33.,18.1,6.95),disk,332,196,'ADD')
firelit(nt,out,sun,1.28)
ang,el=np.meshgrid(np.linspace(0,tau,96,endpoint=False),np.linspace(-1.32,1.56,38))
dome=np.stack((np.sin(ang)*np.cos(el),np.cos(ang)*np.cos(el),np.sin(el)),axis=-1)
sky_shell=mesh_obj("Aurora",dome*371.+[0.,-43.,.64],grid_indices(38,96),SKY,[sky],smooth=True)
option(sky_shell,'visible_shadow',False)
# Long layered silhouettes on the horizon. Atmospheric colour is painted into the geometry.
for layer,(y,top,c) in enumerate([(100.,6.2,(.63,.49,.421)),(66.,3.6,(.36,.38,.42)),(42.,2.1,(.156,.205,.259))]):
    ridge=glow("Aerial perspective %d"%layer,c,1.12)
    verts=[]
    for i in range(241):
        x=(i-120)*.55
        z=top+(.8*sin(.19*x+layer*2.)+.36*cos(.57*x+layer)+.22*sin(1.22*x)+rng.random()*.20)*(1.69-.32*layer)
        verts.extend([(x,y,-5.),(x,y,z)])
    mesh_obj("Ice shelf %d"%layer,verts,[(i,i+2,i+3,i+1) for i in range(0,480,2)],SKY,[ridge])

deck=finish("Wet stone",(.094,.135,.161),.41,.235,.37,.23)
gantry=finish("Galvanised frame",(.157,.192,.195),.61,.39,.24)
b0,b1,b2=(Batch() for i in range(3))
b0.cube((0,1,-.16),(78.,84.,.29),deck)
for i in range(-12,13):
    b0.cube((i*1.35,1,-.023),(1.337,28.,.05),pewter if i%5==0 else deck)
    for j in (-4,-1,4,9):
        b1.cube((i*1.35,j,.015),(1.31,.026,.024),iron)
for sgn in (-1,1):
    for k in range(32):
        b1.cube((sgn*(3.35+.06*k),-2,.05),(.035,15,.086),iron)
    b1.cube((sgn*5.56,-1,.18),(.78,15,.36),coal)
    for j in range(30):
        b1.cube((sgn*5.56,j*.37-6.,.381),(.72,.33,.055),pewter if j%3 else iron)
    # Light standards framing the launch apron well beyond the vehicle.
    for k in range(3):
        x=sgn*(8.92+2.51*k)+.4
        y=14.+11.*k+(6 if sgn>0 else 0)
        h=(12.-k*2.) if sgn<0 else 7.9+k*2.7
        for v in (-.51,.51):
            b1.cube((x+v,y,h/2),(.16,.42,h),gantry)
        for j in range(int(h)):
            b1.bar((x-.51,y,j+j%2),(x+.51,y,j+1-j%2),.067,iron,6)
            b1.cube((x,y-.08,j),(1.12,.22,.051),silver)
        b1.cube((x,y,h),(1.69,.87,.24),iron)
        b1.bar((x,y,h),(x,y,h+1.45),.038,iron)
        b2.cube((x,y,h+1.46),(.093,.10,.15),amber)
        for i in range(4):
            b1.cube((x-.58+.39*i,y-.4,h-.35),(.324,.21,.39),coal)
            b2.cube((x-.58+.39*i,y-.52,h-.35),(.247,.03,.30),wick)
        for z0 in (h*.41,h*.74):
            for j in range(16):
                def wire_point(idx):
                    u=idx/16.
                    return (x+sgn*9*u,y+u*3,z0-.91*sin(u*pi))
                b1.bar(wire_point(j),wire_point(j+1),.027,iron,5)
    for i in range(10):
        x = sgn*(5.85+i*1.84)
        b1.cube((x,12.,.61),(1.76,1.08,1.21),gantry)
        b2.cube((x,11.44,1.08),(.34,.04,.043),amber)
# A defocused edge on the protected side of the lens.
for sign,x,y,top in [(-1,-4.45,-15.,6.65),(1,5.44,-13.7,1.1)]:
    b1.cube((x,y,top*.5),(.47,.62,top),iron)
    for i in range(9):
        z=top*(i+.5)/9
        b1.cube((x,y,z),(.559,.70,.075),gantry)
        if i%3==0:
            b2.cube((x-sign*.233,y-.348,z+.03),(.048,.025,.085),amber)
    for z in (.39,.70):
        b1.bar((x,y,z),(x-sign*1.64,y+1.,z-.24),.048,iron)
b0.make("Reflecting apron",BASE)
b1.make("Pier silhouettes",BASE,edge=.009)
b2.make("Practical lights",BASE)

# Four fixed, frost-covered plinths. The thin line of daylight that opens between
# the dark caps and the silver hull is the first unambiguous cue of vertical motion.
feet,edgework=Batch(),Batch()
for a in (-1.435,1.435,-2.31,2.31):
    feet.panel([(6.32,.145),(6.32,.53),(5.72,1.11),(4.31,3.83),
                (4.16,3.979)],a-.125,a+.125,iron,7,.73)
    feet.panel([(3.91,3.60),(4.19,3.854),(4.13,3.98)],a-.143,a+.143,gantry,8,.51)
    feet.panel([(4.122,3.945),(4.116,4.002)],a-.148,a+.148,frozen,9,.477)
    feet.panel([(5.52,.11),(6.42,.15),(6.42,.51)],a-.167,a+.167,coal,9,1.93)
    for s in (-1.,1.):
        t=a+s*.131
        edgework.panel([(5.883,.704),(4.328,3.735)],t-.009,t+.009,pewter,2,.151)
        edgework.panel([(5.532,.73),(4.016,3.667)],t-.007,t+.007,gantry,2,.069)
        for j in range(6):
            z=.93+j*.435
            r=5.73-(z-.93)*.514
            edgework.bar(polar(t,r,z),polar(t,r-.51,z+.12),.027,iron,6)
        edgework.cube(polar(t,3.978,3.836),(.028,.24,.057),amber,t)
    for k in range(41):
        t=a+rng.uniform(-.139,.139)
        r=rng.choice((3.65,4.121))
        edgework.bar(polar(t,r,4.018),polar(t+.001,r-.023,3.99-rng.uniform(.01,.15)),
                     rng.uniform(.008,.024),snow,5,.002)
feet.make("Winter pedestals",BASE,edge=.021)
edgework.make("Frozen seams",BASE)

# Light is reflected up into the bellied hull. Softboxes supply distinct specular lines.
def lamp(name, kind, position, color, energy, target=None, size=1., size_y=None, parent=None, shadows=False):
    d=bpy.data.lights.new(name,kind)
    o=obj(name,d,LIT,parent)
    o.location=position
    d.color=color
    d.energy=energy
    d.use_shadow=shadows
    if target is not None:
        o.rotation_euler=(Vector(target)-Vector(position)).to_track_quat('-Z','Y').to_euler()
    if kind=='AREA':
        d.shape='RECTANGLE' if size_y is not None else 'DISK'
        d.size=size
        if size_y is not None:
            d.size_y=size_y
    if kind=='POINT':
        d.shadow_soft_size=size
    if kind=='SUN':
        d.angle=.058
    option(d,'use_shadow_jitter',False)
    option(d,'shadow_maximum_resolution',.045)
    return o

lamp("Sun on the ridge",'SUN',(5.,9.,2.5),(1.,.61,.317),3.18,(0,0,0),shadows=True)
lamp("Silk / high left",'AREA',(-8,-5,11),(.49,.745,1.),1510,(0,0,4.5),5.5,12,hull)
lamp("Sliver / east",'AREA',(7.5,.4,6.),(1.,.57,.214),1810,(0,0,4),2.1,8.,hull)
lamp("Horizon / cold",'AREA',(-1.,-10.,3.1),(.51,.732,1.),470,(0,0,4.8),11.,1.35,hull)
lamp("Rim / polar",'AREA',(-5.9,4.8,5.1),(.55,.87,1.),1780,(0,0,4.),3.85,6.,hull)
lamp("Wet floor",'AREA',(1.,-2.,10.),(.38,.56,.99),640,(0,0,0),9.)
def fever(f):
    return interp(f,[(1,0.),(11,.001),(20,.062),(26,.12),(30,.30),(36,1.65),
                     (42,1.05),(49,1.26),(61,.88),(89,1.03),(107,1.28),(137,.82),(174,1.),(180,1.03)])
def flutter(f, k=0):
    return 1.+.061*sin(1.873*f+k)+.072*sin(.469*f-1.53*k)+.034*cos(2.71*f+2.4*k)
for j,(p,c,w,s) in enumerate([((-1.54,-1.71,1.51),(1.,.229,.032),985,1.46),
                              ((1.35,-1.92,1.69),(1.,.393,.10),1170,1.22),
                              ((-.18,-.42,1.91),(.49,.74,1.),1330,1.69),
                              ((.4,1.6,1.),(1.,.282,.043),1140,1.88)]):
    o=lamp("Moving bounce %02d"%j,'POINT',p,c,0.,size=s,parent=hull)
    animate(o.data, 'energy',lambda f: w*fever(f)*flutter(f,j)*(ease(28,39,f) if j==2 else 1.))
    animate(o,'location',lambda f: (p[0]+.34*sin(f*.28+j),p[1]+.31*cos(.51*f-j),
                                   p[2]+.18*cos(.39*f+j)),2)
o=lamp("Pool of reflected gold",'AREA',(0,0,2.34),(1.,.285,.051),0.,(0,0,0),5.4)
animate(o.data,'energy',lambda f: 1330*fever(f)*flutter(f)*(1.-.95*ease(74,145,f)),2)

# Three animated, corrugated light membranes. Coordinates travel through the shells
# independently of their moving folds. Their visible edges are eroded by two octaves
# of crossing streaks, a changing view angle and an irregular longitudinal falloff.
def stream_mat(layer):
    m,t,dst=matbase(("Opal heart","Cobalt veil","Amber lace")[layer],True)
    co=node(t,'ShaderNodeTexCoord',-2050,20)
    co.object=mouth
    xyz=co.outputs['Object']
    z=parts(t,xyz,-1790,-615)['Z']
    velocity=node(t,'ShaderNodeCombineXYZ',-1810,30,"Upstream texture coordinates")
    curves(velocity.inputs['Z'],'default_value',[(1,0.),(23,1.2),(38,6.7+layer),(180,65.+layer*13.)])
    drift=vec(t,'ADD',xyz,velocity.outputs[0],-1590,95)
    flow=vec(t,'MULTIPLY',drift,(1.62,1.62,.44+.06*layer),-1400,222)
    cross=tex(t,flow,1.32+.27*layer,3.9,.64,.34,-1190,300)
    v=vec(t,'MULTIPLY',drift,(5.2,5.2,.87),-1400,-160)
    fine=tex(t,v,2.22,2.4,.55,.45,-1180,-72)
    braid=add(t,mul(t,cross,.76,-945,370),mul(t,fine,.24,-945,150),-753,340)
    geometry=node(t,'ShaderNodeNewGeometry',-1350,735)
    dot=vec(t,'DOT_PRODUCT',geometry.outputs['Normal'],geometry.outputs['Incoming'],-1090,740)
    facing=scalar(t,'ABSOLUTE',dot,x=-875,y=751)
    longitudinal=remap(t,z,-.023,-9.8,0.,1.,-1260,-546)
    fade=mul(t,longitudinal,(.26,.185,.143)[layer],-1001,-455)
    dens=add(t,braid,mul(t,facing,(.176,.126,.084)[layer],-698,632),-502,407)
    dens=scalar(t,'SUBTRACT',dens,fade,-302,378)
    colors=[
        [(.13,(1.,.124,.012)),(.39,(1.,.478,.086)),(.54,(1.,.842,.47)),
         (.67,(1.,.992,.965)),(.88,(.735,.888,1.))],
        [(.22,(.02,.094,.94)),(.43,(.023,.216,1.)),(.58,(.048,.66,1.)),
         (.71,(.52,.88,1.)),(.89,(1.,.94,.74))],
        [(.29,(.90,.041,.002)),(.49,(1.,.135,.005)),(.628,(1.,.336,.018)),
         (.71,(1.,.594,.102)),(.90,(1.,.98,.58))]][layer]
    col=colorway(t,dens,colors,-47,586)
    if layer==1:
        col=mix(t,col,(1.,.276,.022),remap(t,z,-.65,-4.05,0.,.85,-227,719),275,639)
    alpha=remap(t,dens,(.20,.322,.418)[layer],(.465,.693,.68)[layer],0.,(1.,.87,.71)[layer],-85,210)
    torn=add(t,attribute(t,'run',-771,-212),mul(t,braid,-.41,-565,-89),-358,-98)
    tail=remap(t,torn,(.47,.39,.31)[layer],.77,1.,0.,-50,-99)
    show=value(t,[(1,0.),(19,0.),(24+2*layer,.17),(31+layer,.73),(36+layer,1.),(180,1.)],124,-362)
    alpha=mul(t,show,mul(t,alpha,tail,192,111),463,93)
    power=value(t,[(f,(34.,11.,8.5)[layer]*fever(f)*flutter(f,layer)) for f in range(1,181)],59,-563)
    peak=remap(t,dens,.275,.759,.23,1.31,263,352)
    firelit(t,dst,col,mul(t,power,peak,526,359),alpha)
    return m

for layer,(radius,length) in enumerate([(1.54,12.7),(1.733,12.1),(1.81,11.44)]):
    cols=88
    rows=73 if layer!=2 else 89
    theta,u=np.meshgrid(np.linspace(0.,tau,cols,endpoint=False),np.linspace(0.,1.,rows))
    def fold(f):
        t=(f-22.)*.124
        a=theta+.114*np.sin(13.*u-t+layer)+.26*u*np.cos(t*1.36)
        travel=length*u-2.46*t
        p=a+layer*1.927
        flutes=(np.sin(7.*p+1.7*travel+.5*np.sin(3.*p+.67*t))*.42+
                np.sin(13.*p-2.26*travel+.77*np.sin(5.*p+t))*.29+
                np.sin(19.*p+4.82*travel-.43*t)*.163+
                np.sin(5.*p-.84*travel)*.53+
                np.sin(31.*p-6.01*travel)*.099)
        wave=.5*np.sin(2.98*travel+np.sin(2.*p))+.31*np.cos(1.1*travel+1.6*np.cos(3.*p))
        spreading=1.-np.exp(-u*9.)
        swell=((-.34,-.118,.14)[layer]*spreading+.083*np.sin(1.1*travel)*spreading+
               (.10+.24*layer)*np.sqrt(u)+(.14+.105*layer)*np.sin(5.7*u)*spreading)
        r=radius+swell+(.034+(.18+.086*layer)*np.sqrt(u))*(flutes+wave)
        z=-u*length*(1.+.061*np.cos(4.*p-2.3*t)+.056*flutes)+.064
        x=r*np.sin(a)+u*(.49*np.sin(.68*travel)+.31*np.sin(2.3*t))
        y=-r*np.cos(a)+u*(.374*np.cos(.53*travel)+.19*np.cos(t))
        return np.stack((x,y,z),axis=-1)
    times=list(range(20,180,3))+[180]
    shell=mesh_obj(("Light well","Blue caustic","Luminous eddies")[layer],fold(times[0]),
                   grid_indices(rows,cols,reverse=True),BEAM,[stream_mat(layer)],mouth,
                   smooth=True,props={'run':u})
    shell.location.y=-.055*layer
    sculpt(shell,times,fold)
    curves(shell,'scale',[(1,(.97,.97,.002)),(20+layer,(.97,.97,.002)),(26+layer,(.98,.98,.043)),
                          (30+layer,(.99,.99,.15)),(36+layer,(1.,1.,.44)),(45,(1.,1.,.92)),
                          (65,(1.,1.,1.)),(180,(1.,1.,1.))])

# Small incandescent braids stray outside the broader blue sheets.
m,t,dst=matbase("Torn gold",True)
option(m,'use_backface_culling',False)
age=attribute(t,"run",-1150,-122)
rim=attribute(t,"lace",-1090,268)
co=node(t,'ShaderNodeTexCoord',-1410,573)
co.object=mouth
scroll=node(t,'ShaderNodeCombineXYZ',-1410,35)
curves(scroll.inputs[2],'default_value',[(1,0.),(180,92.)])
pc=vec(t,'ADD',co.outputs['Object'],scroll.outputs[0],-1174,491)
nn=tex(t,vec(t,'MULTIPLY',pc,(4.,4.,.81),-958,547),1.94,3.5,.61,.28,-696,551)
al=mul(t,remap(t,nn,.285,.73,0.,.79,-420,129),rim,-195,135)
al=mul(t,al,remap(t,age,.35,.98,1.,0.,-372,-171),70,74)
al=mul(t,al,value(t,[(1,0.),(26,0.),(32,.45),(38,1.)],-97,-221),359,25)
color=colorway(t,nn,[(.28,(1.,.059,.002)),(.54,(1.,.298,.021)),(.76,(1.,.73,.214))],131,366)
firelit(t,dst,color,11.,al)
runs,steps,across=19,42,7
j,u,v=np.meshgrid(np.arange(runs),np.linspace(0.,1.,steps),np.linspace(-1.,1.,across),indexing='ij')
ph=j*2.4
def ribbons(f):
    time=(f-21)*.193
    w=u*7.-time
    theta=j*tau/runs+.12*np.sin(w+ph)+.014*np.sin(6.*w)+.135*v*(.14+np.sin(pi*u)**.6)
    r=1.795+np.sqrt(u)*(.74+.26*np.cos(w*1.74+ph)+.18*np.sin(4.1*w+2.*ph)+.045*np.sin(v*3.+w*5.))
    z=-u*(5.75+1.55*np.sin(ph+.33*time)+.56*np.cos(w+ph))-.035
    return np.stack((np.sin(theta)*r,-np.cos(theta)*r,z),axis=-1)
faces=np.vstack([grid_indices(steps,across,False,False,True)+idx*steps*across for idx in range(runs)])
ts=list(range(23,180,3))+[180]
silk=mesh_obj("Stray scrolls",ribbons(ts[0]),faces,BEAM,[m],mouth,smooth=True,props={'lace':1.-v*v,'run':u})
silk.location.y=-.24
sculpt(silk,ts,ribbons)
curves(silk,'scale',[(1,(1.,1.,.003)),(25,(1.,1.,.003)),(34,(1.,1.,.39)),(44,(1.,1.,1.))])

# A low, rippling radial wash of light underneath the contact cloud.
m,t,dst=matbase("Apron flash",True)
option(m,'use_backface_culling',False)
rad=attribute(t,'wash',-734,-68)
fade=remap(t,rad,.07,.95,1.,0.,-442,-68)
anim=value(t,[(1,0.),(28,0.),(32,.34),(37,1.),(46,.64),(68,.44),(95,.02),(104,0.)],-321,-301)
firelit(t,dst,colorway(t,rad,[(0.,(1.,.89,.41)),(.53,(1.,.232,.017)),(1.,(.96,.073,.004))]),8.,mul(t,anim,fade,331,-105))
a,r=np.meshgrid(np.linspace(0,tau,96,endpoint=False),np.linspace(.002,1.,18))
wash=mesh_obj("Skimming light",np.stack((np.sin(a)*r*6.1,-np.cos(a)*r*6.1,
              .19+.06*np.sin(4.*a+23.*r)+.06*np.cos(9.*a-16.*r)),axis=-1),
              grid_indices(18,96,reverse=True),BEAM,[m],props={'wash':r})
curves(wash,'scale',[(1,(.05,.05,1.)),(28,(.05,.05,1.)),(36,(.64,.64,1.)),(48,(1.,1.,1.))])

# A moving, continuous breaking wave for each depth. A periodic 3-D value lattice
# pushes and curls the skins. Only the sculpted keys are saved, no simulation cache.
lattice=np_rng.uniform(-1.,1.,(64,64,64)).astype(np.float32)
def field(x,y,z):
    i,j,k=(np.floor(a).astype(np.int32) for a in (x,y,z))
    x,y,z=x-i,y-j,z-k
    u,v,w=(a*a*(3.-2.*a) for a in (x,y,z))
    def line(j,k):
        return lattice[i&63,j&63,k&63]*(1.-u)+lattice[(i+1)&63,j&63,k&63]*u
    return (line(j,k)*(1.-v)+line(j+1,k)*v)*(1.-w)+(line(j,k+1)*(1.-v)+line(j+1,k+1)*v)*w

def vapour_shader(name,start,stop,opacity,scale,front,seed,veil=False):
    m,t,out=matbase(name,True)
    geom=node(t,'ShaderNodeNewGeometry',-2130,550)
    coord=node(t,'ShaderNodeTexCoord',-2110,-112).outputs['Generated']
    stretch=vec(t,'MULTIPLY',coord,(scale*4.1,scale*1.4,scale*1.64),-1900,20)
    wind=node(t,'ShaderNodeCombineXYZ',-2090,-445)
    curves(wind.inputs[0],'default_value',[(start,seed),(stop,seed+.45)])
    curves(wind.inputs[2],'default_value',[(start,.52),(stop,-1.38)])
    p=vec(t,'ADD',stretch,wind.outputs[0],-1680,25)
    w=value(t,[(start,seed),(stop,seed+1.3)],-1630,-492)
    billow=tex(t,p,2.65,4.5,.615,.54,-1450,176,w)
    mist=tex(t,p,11.8,3.6,.66,.28,-1440,-179)
    pockets=add(t,mul(t,billow,.77,-1210,195),mul(t,mist,.23,-1210,-60),-1027,88)
    normal=geom.outputs['Normal']
    ndl=vec(t,'DOT_PRODUCT',normal,(.46,-.38,.794),-1660,960)
    ndv=vec(t,'DOT_PRODUCT',normal,geom.outputs['Incoming'],-1656,684)
    face=scalar(t,'ABSOLUTE',ndv,x=-1450,y=710)
    soft_light=remap(t,ndl,-.89,.98,.085,.414,-1434,1037)
    ridge=attribute(t,'ridge',-1350,468)
    steep=mul(t,ridge,.323,-1102,555)
    steep=add(t,soft_light,steep,-910,878)
    soft_light=add(t,steep,mul(t,pockets,.57,-871,260),-651,823)
    silvering=remap(t,face,.09,.77,.175,0.,-1027,701)
    lit=add(t,soft_light,silvering,-442,800)
    palette=[(.22,(.023,.038,.059)),(.45,(.066,.079,.112)),(.61,(.156,.178,.204)),
             (.744,(.365,.385,.404)),(.84,(.652,.622,.57)),(.955,(1.35,1.08,.774))]
    if front:
        palette=[(.29,(.048,.064,.093)),(.54,(.153,.163,.176)),(.67,(.294,.285,.29)),
                 (.81,(.703,.595,.458)),(.98,(1.59,1.28,.902))]
    cool=colorway(t,lit,palette,-235,818)
    inner=attribute(t,'inner',-881,-425)
    flame=value(t,[(1,0.),(26,0.),(31,.36),(37,1.42),(45,.89),(58,1.05),
                   (75,.83),(91,.68),(108,1.16),(124,.62),(149,.24),(180,.09)],-657,-540)
    scatter=mul(t,inner,flame,-286,-410)
    ash=colorway(t,lit,[(.31,(.18,.036,.008)),(.55,(.70,.148,.017)),(.70,(1.62,.411,.056)),
                         (.877,(3.42,1.45,.36)),(1.,(5.,2.75,1.38))],-198,510)
    warm=mix(t,cool,ash,scatter,212,590,'ADD')
    broken=add(t,pockets,mul(t,face,.223,-677,203),-453,100)
    coverage=remap(t,broken,.32 if not veil else .438,.624 if not veil else .78,
                   .10 if not veil else 0.,1.,-195,165)
    fade=value(t,opacity,-177,-161)
    opacity_out=mul(t,coverage,fade,329,38)
    firelit(t,out,warm,1.14 if front else 1.01,opacity_out)
    return m

def sea(name,idx,span,depth,height_scale,start,stop,route,opacity,valley=.55,near=False,veil=False):
    rows,cols=((151,52) if not veil else (103,40))
    theta,x=np.meshgrid(np.linspace(0.,tau,cols,endpoint=False),np.linspace(-1.,1.,rows))
    seed=1.723*idx
    def bank(f,return_fields=False):
        age=(f-start)/(stop-start)
        s=age*2.5
        side=x+.042*np.sin(seed+age*3.1)+.042*np.sin(seed+theta+5.*x+1.95*age)
        a=theta+.26*np.cos(6.*side+s+seed)
        # Rotate the sampling domain through the crest to create an overturning lip.
        rot=a+age*3.85+.47*np.sin(7.*side+seed+s)
        u=6.5*side+seed-.27*np.sin(3.*side-s)+.39*np.sin(rot+seed)
        v=np.cos(rot)*1.63+seed+s*.18
        w=np.sin(rot)*1.53-1.2*seed+.47*s
        r0=field(u,v,w)
        r1=field(2.22*u+.54*r0,2.14*v+7.,2.21*w-.46*s)
        r2=field(4.52*u-2.,4.63*v-.24*r1,4.7*w+.59*s)
        r3=field(9.6*u,9.89*v,9.75*w+.82*s)
        n=.405*r0+.212*r1+.101*r2+.054*r3
        envelope=1.-valley*np.exp(-((side+.04*np.cos(s+seed))/.314)**2)
        envelope*=1.+.113*np.sin(11.*side+seed+s*1.9)+.095*np.sin(21.*side+seed-1.28*s)
        rad=(1.+n)*envelope
        px=span*(side+.046*r1+.023*r2+.022*np.cos(a*3.+seed+s))
        py=depth*(-np.cos(a)*rad+.233*np.sin(6.*side+seed+s)-.31*np.sin(a))
        pz=height_scale*(.38*envelope+.625*rad*np.sin(a)+.12*r0+.058*r1+.057*np.sin(seed+4.*side+1.76*s))
        if return_fields:
            lit=np.clip(.478+.43*r0+.27*r1+.23*r2+.10*r3+.13*np.sin(a),0.,1.)
            inner=np.clip((1.-.79*np.abs(x))*(.81-.32*np.sin(theta)),.07,1.)
            if near:
                inner*=.63
            return {'ridge':lit,'inner':inner}
        return np.stack((px,py,pz),axis=-1)
    samples=list(range(start,stop,6))+[stop]
    mat=vapour_shader(name,start,stop,opacity,1.24 if near else 1.95,near,seed,veil)
    o=mesh_obj(name,bank(start),grid_indices(rows,cols,reverse=True),FOG,[mat],smooth=True,
               props=bank(start,True))
    sculpt(o,samples,bank)
    curves(o,'location',[(f,(x,y,z)) for f,x,y,z,sw,sh in route])
    curves(o,'scale',[(f,(sw,max(.025,sw),sh)) for f,x,y,z,sw,sh in route])
    return o

sea("01 / backlit salt",1,12.,2.9,5.5,28,145,
    [(28,0,2.3,.08,.11,.012),(35,0,2.5,.04,.37,.17),(47,0,3.5,.10,.76,.53),
     (67,-.9,3.,.20,1.,.95),(93,1.,4.3,.51,1.39,1.44),(145,1.4,4.,2.4,1.65,2.18)],
    [(1,0.),(28,0.),(35,.96),(63,1.),(113,.89),(145,.15),(162,0.)],.31)
sea("02 / heavy skirt",2,11.,2.15,3.34,30,153,
    [(30,0,-.32,.01,.089,.013),(35,0,-1.46,0.,.357,.199),(46,0,-2.91,0.,.74,.41),
     (62,-.34,-3.74,.06,.98,.965),(84,.3,-6.12,.02,1.26,1.57),(106,-.3,-8.7,.38,1.43,1.96),
     (137,.41,-9.,1.38,1.65,2.85),(153,1.6,-9.4,1.87,1.81,2.93)],
    [(1,0.),(30,0.),(36,.93),(53,1.),(102,.96),(141,.62),(166,0.)],.69)
sea("03 / powder",3,11.,1.24,2.71,32,135,
    [(32,0.,-1.,.08,.14,.07),(43,.2,-3.54,.105,.65,.33),(62,-.6,-7.1,.085,1.,.84),
     (83,-.2,-12.69,.65,1.17,1.52),(109,-.7,-15.,.39,1.51,2.84),(135,-2.,-19.,1.28,1.9,3.3)],
    [(1,0.),(32,0.),(38,.48),(62,.58),(94,.69),(119,.34),(135,0.)],.53,False,True)
sea("04 / leading front",4,9.5,1.6,4.7,41,153,
    [(41,.0,-3.62,0.,.46,.019),(63,-.1,-10.1,0.,1.,.21),(81,.72,-17.33,0.,1.,.52),
     (94,1.4,-22.54,.06,1.07,.86),(105,.3,-26.16,.31,1.2,1.30),
     (119,-.7,-27.3,.52,1.26,1.55),(140,-1.6,-27.7,.73,1.29,1.46),(153,-1.7,-28.,1.,1.32,1.44)],
    [(1,0.),(41,0.),(53,.83),(82,.94),(101,1.),(119,.98),(132,.49),(153,0.)],.37)
sea("05 / over the glass",5,4.9,1.27,4.28,74,147,
    [(74,0.,-17.,-.3,1.26,.12),(90,-.09,-26.,-.13,1.2,.34),(99,.28,-31.65,.21,1.,.65),
     (107,.15,-33.75,.49,1.,1.22),(116,-.13,-34.45,.72,1.,1.32),
     (124,-.12,-34.72,.67,1.,1.01),(136,.3,-34.8,.28,1.,.84),(147,.63,-35.,.02,1.,.76)],
    [(1,0.),(74,0.),(87,.63),(99,.93),(104,1.),(117,1.),(128,.74),(139,.24),(147,0.)],.075,True)
sea("06 / torn sunlit veil",6,4.08,1.,4.25,83,153,
    [(83,-.1,-25.,-.43,1.31,.12),(99,.38,-32.,.13,1.16,.59),(105,.61,-34.1,.47,1.,1.08),
     (113,.43,-36.,.53,1.,1.22),(125,-.21,-36.52,.43,1.,1.04),(137,-.94,-36.93,.41,.97,.81),
     (153,-1.17,-36.98,.34,.95,.56)],
    [(1,0.),(83,0.),(97,.58),(109,.84),(121,.72),(137,.48),(153,0.)],.21,True,True)

# Thin cold condensation descending from the skirt long before the hot light arrives.
def breath(idx,angle,width,z0,radius):
    m,t,out=matbase("Suspended rime %02d"%idx,True)
    option(m,'use_backface_culling',False)
    point=node(t,'ShaderNodeTexCoord',-1460,300).outputs['Generated']
    vec0=vec(t,'MULTIPLY',point,(2.9,1.28,1.45),-1250,275)
    breeze=node(t,'ShaderNodeCombineXYZ',-1240,-171)
    curves(breeze.inputs[2],'default_value',[(1,.2),(33,1.06),(93,4.14)])
    p=vec(t,'ADD',vec0,breeze.outputs[0],-1010,280)
    k=tex(t,p,2.2,4.5,.63,.81,-792,397)
    cut=remap(t,k,.286,.773,0.,1.,-545,340)
    fade=attribute(t,"density",-549,-202)
    col=colorway(t,k,[(.29,(.16,.228,.27)),(.78,(.75,1.04,1.21))],-258,522)
    fade=mul(t,fade,value(t,[(1,.63),(16,.68),(27,.8),(35,.89),(54,.29),(84,0.)],-305,-200),26,-15)
    firelit(t,out,col,1.28,mul(t,cut,fade,349,106))
    a,u=np.meshgrid(np.linspace(-1.,1.,24),np.linspace(0,1,38))
    def loc(f):
        s=f*.059+idx*4.
        b=angle+a*width*(.43+.97*u)+u*.11*np.sin(5.*u-s)
        r=radius+.068+.49*u+.11*np.sin(6.*a+8.*u-s)*u
        x=r*np.sin(b)-u**2*(.16+.23*np.cos(s)+.71*ease(25,62,f))
        z=z0-u*(2.33+.46*np.cos(3.*a-s))+.14*np.sin(7.*a+12.*u-2.*s)*u
        return np.stack((x,-r*np.cos(b),z),axis=-1)
    o=mesh_obj("Cold drift %02d"%idx,loc(1),grid_indices(38,24,False,False,True),RIM,[m],hull,
               smooth=True,props={'density':(1.-a*a)**1.5*np.sin(pi*u)**.77})
    sculpt(o,list(range(1,87,5)),loc)

for i,args in enumerate([(-.91,.22,3.83,3.43),(.44,.23,3.32,2.51),(1.11,.173,4.14,3.82),
                         (-.37,.162,3.21,2.37),(-1.48,.35,5.54,4.33)]):
    breath(i,*args)

# Individually tumbling chips, batched into a single mesh. The smaller bits let go first.
split_faces=np.array([(0,1,4),(1,2,4),(2,3,4),(3,0,4),(1,0,5),(2,1,5),(3,2,5),(0,3,5)])
def particle_faces(n):
    return (split_faces[None,:,:]+6*np.arange(n)[:,None,None]).reshape(-1,3)

def frostfall():
    n=536
    rand=np_rng.uniform
    start=np.concatenate((rand(-4.,27.,48),rand(28.,63.,192),rand(59.,118.,128),rand(120.,181.,168)))
    a=rand(-1.64,1.64,n)
    ledge=np.asarray(ledges)[np_rng.choice(len(ledges),n,p=[.24,.21,.22,.16,.12,.05])]
    r,z0=ledge.T
    r=r+rand(.006,.084,n)
    size=rand(.008,.027,n)*(1.+(rand(0,1,n)>.86)*1.55)
    size[start<27]*=.54
    size[start>120]*=1.45
    spin=rand(-.41,.44,(n,1))
    lengths=np.stack((rand(.53,1.24,n),rand(.32,.61,n),rand(.73,2.09,n)),axis=-1)
    gem=np.array([[1.,0.,-.24],[.08,1.,.10],[-.91,.12,.33],[-.14,-.92,-.12],[.10,.11,1.],[-.18,.11,-1.]])
    shards=gem[None,:,:]*rand(.74,1.15,(n,6,3))*lengths[:,None,:]*size[:,None,None]
    px,py,pz=shards.transpose(2,0,1)
    speed=rand(.021,.171,n)*np.where(start<27,.167,1.)
    vx=speed*np.sin(a)+rand(-.038,.046,n)
    vy=-speed*np.cos(a)-rand(.0,.159,n)
    vz=rand(-.037,.095,n)*np.where(start<26,.3,1.)+.003*np.maximum(start-55.,0.)
    gravity=rand(.0049,.0093,n)
    phase=rand(0.,tau,n)
    def fly(f):
        age=np.maximum(f-start,0.)
        at=np.minimum(f,start)
        rot=a+.065+.033*np.clip((at-1.)/163.,0.,1.)+.001*np.sin(phase+at*1.61)
        x=r*np.sin(rot)+vx*age+.16*np.clip((at-75.)/98.,0.,1.)+.003*np.sin(phase+at*1.96)
        y=-r*np.cos(rot)+age*vy
        z=z0+.0015*np.maximum(at-55.,0.)**2+age*(vz-gravity*age)+.005*np.cos(phase+at*1.72)
        loc=np.stack((x,y,np.maximum(-1.,z)),axis=-1)
        angle=phase[:,None]+age[:,None]*spin+.034*np.sin(f*1.78)
        u=px*np.cos(angle)-pz*np.sin(angle)
        v=px*np.sin(angle)+pz*np.cos(angle)
        wobble=angle*1.723
        geom=np.stack((u*np.cos(wobble)-py*np.sin(wobble),u*np.sin(wobble)+py*np.cos(wobble),v),axis=-1)
        return geom+loc[:,None,:]
    ids=np_rng.choice(3,n*8,p=[.52,.42,.06])
    o=mesh_obj("Spindrift",fly(1),particle_faces(n),RIM,[ice,snow,pearl],ids=ids)
    sculpt(o,list(range(1,180,3))+[180],fly)
frostfall()

def cinders():
    n=445
    rand=np_rng.uniform
    start=np.r_[rand(26,53,155),rand(39,101,151),rand(98,179,139)]
    side=np_rng.choice([-1.,1.],n)
    floor=np.arange(n)<101
    direction=rand(-1.41,1.41,n)
    life=rand(5.2,17.,n)
    base=np.where(floor,.19,2.85+.0015*np.maximum(0.,start-55.)**2)
    vz=np.where(floor,rand(.04,.24,n),rand(-.58,-.24,n)+.0024*np.maximum(start-55.,0.))
    vx=side*np.where(floor,rand(.26,.49,n),rand(.025,.20,n))
    vy=rand(-.195,.028,n)
    width=rand(.0031,.0112,n)
    def streak(f):
        age=np.clip(f-start,0.,life)
        vis=np.maximum(0.,np.sin(pi*age/life))
        w=vis*width
        x=1.71*np.sin(direction)+age*vx
        y=-1.84*np.cos(direction)+age*vy
        z=base+age*(vz-.013*age)
        pos=np.stack((x,y,z),axis=-1)
        d=np.stack((vx,vy,vz-.026*age),axis=-1)*vis[:,None]*.245
        east=np.stack((w,w*.0,.24*w),axis=-1)
        north=np.stack((.0*w,w,w),axis=-1)
        return pos[:,None,:]+np.stack((east,north,-east,-north,d,-d),axis=1)
    light=glow("Amber sparks",(1.,.38,.047),15.)
    hot=glow("White sparks",(1.,.79,.38),26.)
    o=mesh_obj("Glitter through the haze",streak(22),particle_faces(n),BEAM,[light,hot],
               ids=np.repeat(np_rng.choice(2,n,p=[.69,.31]),8))
    sculpt(o,list(range(22,180,2))+[180],streak)
cinders()

# Optical pass. The EXR-valued offset field is generated here from the same random
# lattice as the spray. It is signed vector data, not a plate or a flame texture.
def signal_image(name,rgba_data):
    height,width=rgba_data.shape[:2]
    im=bpy.data.images.new(name,width=width,height=height,alpha=True,float_buffer=True,is_data=True)
    im.alpha_mode='CHANNEL_PACKED'
    im.colorspace_settings.name='Non-Color'
    im.pixels.foreach_set(np.ascontiguousarray(rgba_data,dtype=np.float32).ravel())
    im.update()
    im.pack()
    return im

def optics():
    nt=bpy.data.node_groups.new("Sedef  /  Optical print",'CompositorNodeTree')
    nt.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    target=node(nt,'NodeGroupOutput',1120,390)
    target.is_active_output=True
    layer=node(nt,"CompositorNodeRLayers",-1220,435)
    layer.scene=sc
    img=layer.outputs['Image']
    def composite_input(n,names):
        for key in names:
            s=n.inputs.get(key)
            if s is not None:
                return s
        return None
    def lens(n,k,v):
        p=n.inputs.get(k)
        if p is not None:
            p.default_value=v
    W,H=1920,1080
    try:
        disp=node(nt,"CompositorNodeDisplace",-309,435,"Shimmer")
        dvec=disp.inputs['Vector']
        sx=composite_input(disp,('X Scale','Scale X'))
        sy=composite_input(disp,('Y Scale','Scale Y'))
        data=np.ones((H,W,4),np.float32)
        for row in range(0,H,48):
            y,x=np.mgrid[row:min(H,row+48),:W].astype(np.float32)
            y-=210.
            x-=876.
            atten=np.exp(-np.square(x/528.)**1.5-(y/322.)**4)
            for k in range(2):
                z=np.full_like(x,17.2*k+1.4)
                n=(field(x/37.,y/61.,z)+.65*field(x/16.,y/22.,z+2.)+
                   .39*field(x/6.5,y/11.7,z+5.)+.19*field(x/3.,y/4.6,z+11.))
                data[row:row+48,:,k]=n*atten
        data[:,:,2]=0.
        texnode=node(nt,'CompositorNodeImage',-1290,-201,"Signed heat field")
        texnode.image=signal_image("Refraction field",data)
        field_out=texnode.outputs['Image']
        del data
        def shift(f):
            return (164.*ease(76,164,f)+13.*sin(f*.28)+7.*cos(f*.63),
                    177.*ease(83,170,f)+44.*sin(f*.265)+18.*sin(f*.543))
        try:
            motion=node(nt,'CompositorNodeTranslate',-896,-175,"Convection")
            put(nt,motion.inputs['Image'],field_out)
            if motion.inputs.get('X') is not None and motion.inputs.get('Y') is not None:
                for i,k in enumerate(('X','Y')):
                    animate(motion.inputs[k],'default_value',lambda f:shift(f)[i])
            else:
                offs=composite_input(motion,('Offset','Translation'))
                if offs is None:
                    raise KeyError('translation inputs')
                dim=len(offs.default_value)
                animate(offs,'default_value',lambda f:(*shift(f),0.)[:dim])
            field_out=motion.outputs[0]
        except (KeyError,RuntimeError,TypeError,ValueError,AttributeError) as err:
            print("Convection amplitude animation only:",err)
        def power(f):
            return interp(f,[(1,0.),(17,0.),(27,1.3),(36,6.7),(44,4.1),(81,5.4),(95,2.5),
                             (103,.22),(120,.26),(137,3.9),(163,4.3),(180,3.8)])
        if sx is not None and sy is not None:
            animate(sx,'default_value',lambda f:power(f)*(.87+.23*sin(.85*f)))
            animate(sy,'default_value',lambda f:power(f)*(.63+.24*cos(.71*f)))
        else:
            s=disp.inputs['Scale']
            if hasattr(s.default_value,'__len__'):
                dim=len(s.default_value)
                animate(s,'default_value',lambda f:(power(f)*flutter(f),power(f)*.68,0.)[:dim])
            else:
                animate(s,'default_value',lambda f:power(f)*flutter(f))
        put(nt,dvec,field_out)
        put(nt,disp.inputs['Image'],img)
        img=disp.outputs[0]
    except (RuntimeError,KeyError,AttributeError,TypeError,ValueError) as err:
        print("Optical displacement unavailable:",err)
    for i,(threshold,strength,size) in enumerate([(1.7,.31,.54),(6.1,.16,.85)]):
        glare=node(nt,"CompositorNodeGlare",10+i*270,430,"Halation" if i==0 else "Veiling light")
        option(glare,'glare_type','FOG_GLOW')
        option(glare,'quality','MEDIUM')
        if glare.inputs.get('Type') is not None:
            if not option(glare.inputs['Type'],'default_value','FOG_GLOW'):
                option(glare.inputs['Type'],'default_value','Fog Glow')
        if glare.inputs.get('Threshold') is not None:
            lens(glare,'Threshold',threshold)
            lens(glare,'Strength',strength)
            lens(glare,'Size',size)
            lens(glare,'Smoothness',.24)
            lens(glare,'Saturation',.93)
        else:
            option(glare,'threshold',threshold)
            option(glare,'size',7+i)
            option(glare,'mix',-.64-i*.13)
        put(nt,glare.inputs['Image'],img)
        img=glare.outputs['Image']
    # Slight optical corner falloff, with the same domain as the render layer.
    try:
        try:
            burn=node(nt,'ShaderNodeMix',749,411,"Edge falloff")
            burn.data_type='RGBA'
            burn.blend_type='MULTIPLY'
            burn.inputs[0].default_value=1.
            a,b=[p for p in burn.inputs if p.type=='RGBA']
            c=next(p for p in burn.outputs if p.type=='RGBA')
        except (RuntimeError,TypeError,IndexError,AttributeError,ValueError,StopIteration):
            burn=node(nt,'CompositorNodeMixRGB',749,411,"Edge falloff")
            burn.blend_type='MULTIPLY'
            burn.inputs[0].default_value=1.
            a,b,c=burn.inputs[1],burn.inputs[2],burn.outputs[0]
        y,x=np.mgrid[0:H,0:W].astype(np.float32)
        rr=((x-W/2.)/(W/2.))**2+((y-H/2.)/(H/2.))**2
        luma=1.-.088*rr-.055*rr**2
        matte=node(nt,'CompositorNodeImage',417,-154,"Lens falloff")
        matte.image=signal_image("Edge falloff",np.stack((luma,luma,luma,np.ones_like(luma)),axis=-1))
        put(nt,a,img)
        put(nt,b,matte.outputs['Image'])
        img=c
    except (RuntimeError,KeyError,AttributeError,TypeError,IndexError,ValueError) as err:
        print("Lens corner falloff skipped:",err)
    put(nt,target.inputs['Image'],img)
    sc.compositing_node_group=nt

optics()

# Sound is built in the time domain and in short bands of the Fourier spectrum.
# No samples. Frequencies below describe the score, not the visual object.
def make_sound(path):
    sr=48000
    count=6*sr
    t=np.arange(count,dtype=np.float64)/sr
    clock=t*30.+1.
    hz=np.fft.rfftfreq(count,1./sr)
    gen=np.random.default_rng(77238)
    def env(a,b):
        u=np.clip((clock-a)/(b-a),0.,1.)
        return u*u*(3.-2.*u)
    def air(low,high,tilt=0.):
        a=gen.standard_normal(len(hz))+1j*gen.standard_normal(len(hz))
        a*=np.minimum(1.,hz/low)**3/(1.+(hz/high)**6)
        a*=(45.+hz)**(-tilt)
        a[0]=0.
        sig=np.fft.irfft(a,n=count)
        return sig/(sig.std()+1.e-9)
    def delay(x,sec):
        k=int(sec*sr)
        return np.pad(x[:-k],(k,0))
    def kick(frame,sec,lo,hi,decay):
        u=np.maximum(0.,(clock-frame)/30.)
        phi=lo*u+(hi-lo)*decay*(1.-np.exp(-u/decay))
        return np.sin(tau*phi)*np.exp(-u/sec)*(1.-np.exp(-u*235.))
    cover=env(92,106)*(1.-env(115,135))
    bloom=env(25,38)
    tail=1.-.24*env(147,180)
    rumble=(.17*env(10,29)+.82*env(28,38))*(1.+.185*cover)*tail
    swells=1.+.115*air(1.8,6.)+.047*air(8.,17.)
    bed=air(28.,74.,.33)
    mid=air(71.,308.,.74)
    pressure=air(18.,43.)
    thump=kick(31.2,.48,33.,91.,.103)+.31*kick(54.,.31,44.,88.,.052)+.57*kick(98.,.54,28.,58.,.19)
    sub=.365*rumble*swells*(.75*bed+.38*pressure)+.45*thump
    sub+=.038*env(2,24)*(1.-env(31,56))*np.sin(tau*(42.*t+3.6*t*t))
    turbulence=air(190.,1680.,.55)
    roll=.17*np.tanh(1.35*bed+.51*mid+.21*turbulence)
    wide_air=air(395.,5200.,.41)
    crack=np.zeros((count,2),dtype=np.float64)
    def grain(frame,pan,strength,flight):
        begin=max(0,int((frame-1.)*sr/30.))
        n=min(int(sr*flight),count-begin)
        if n<6:
            return
        v=np.arange(n)/sr
        freq=gen.uniform(1690.,8110.)
        impulse=(.52*gen.normal(0.,1.,n)+np.sin(tau*freq*v)+
                 .35*np.sin(tau*freq*1.6*v+.2))*np.exp(-8.*v/flight)
        impulse*=strength*(1.-np.exp(-v*26000.))
        crack[begin:begin+n,0]+=impulse*math.sqrt(.5-.5*pan)
        crack[begin:begin+n,1]+=impulse*math.sqrt(.5+.5*pan)
    for i in range(61):
        frame=gen.uniform(1.,36.)
        grain(frame,gen.uniform(-.92,.92),gen.uniform(.007,.064),gen.uniform(.006,.054))
    for frame,pan in [(3.1,-.54),(9.8,.2),(17.2,.72),(22.8,-.29),(26.7,.05),(29.4,.56)]:
        grain(frame,pan,.089,.077)
        grain(frame+.24,pan+.09,.041,.062)
    for i in range(681):
        f=gen.uniform(30.,180.)
        grain(f,gen.uniform(-1.,1.),gen.uniform(.013,.177)*(.38 if 95<f<128 else 1.),gen.uniform(.005,.041))
    stereo=[]
    for ch in (0,1):
        h=air(630.,6700.,.75)
        breath=air(91.,880.,.52)
        sand=air(1900.,9400.,.27)
        local=.13*breath+.12*mid+.106*turbulence
        snap=(.066*h+.043*wide_air+.02*sand)*(.92+.16*air(8.,35.))
        near=.023*air(190.,2020.,.42)*(.38+env(2,21))*(1.-env(25,39))
        s=sub+near+rumble*(local*(1.-.40*cover)+roll)
        s+=snap*(.036+.29*env(13,30)+.72*bloom)*(1.-.76*cover)*tail
        s+=.113*cover*air(34.,112.)+.051*env(117,138)*tail*air(680.,3480.,.62)
        s+=crack[:,ch]
        s+=.22*delay(s,.082+.009*ch)+.123*delay(s,.141-.013*ch)+.079*delay(s,.237+.011*ch)
        s+=.052*delay(s,.343-.031*ch)
        stereo.append(s)
    track=np.stack(stereo,axis=-1)
    track=np.tanh(track*1.38)*.908
    track-=np.mean(track,axis=0)
    taper=env(1.,1.84)*(1.-env(175.8,181.))
    track*=taper[:,None]
    track+=gen.triangular(-1.,0.,1.,track.shape)/65536.
    pcm=np.rint(np.clip(track,-.97,.97)*32767.).astype('<i2')
    with wave.open(str(path),'wb') as sound:
        sound.setnchannels(2)
        sound.setsampwidth(2)
        sound.setframerate(sr)
        sound.writeframes(pcm.tobytes(order='C'))
    with wave.open(str(path),'rb') as check:
        assert (check.getnframes(),check.getnchannels(),check.getframerate(),check.getsampwidth())==(288000,2,48000,2)

wav=HERE/"sound.wav"
make_sound(wav)
editor=sc.sequence_editor_create()
audio=editor.strips.new_sound("Sedef / stereo",str(wav),channel=1,frame_start=1)
audio.volume=1.
option(sc,'sync_mode','AUDIO_SYNC')

# Set sampled camera curves, the mesh basis and all animated socket values linear.
# Blender 5 places F-Curves on channel bags in action strips.
for action in bpy.data.actions:
    for layer in action.layers:
        for strip in layer.strips:
            for bag in getattr(strip,"channelbags",()):
                for curve in bag.fcurves:
                    for point in curve.keyframe_points:
                        point.interpolation='LINEAR'
                    curve.update()

# Pack the generated data and keep the neighbouring WAV as an independent stem.
try:
    bpy.ops.file.pack_all()
except RuntimeError as err:
    print("Pack report:",err)
if audio.sound is not None and getattr(audio.sound,"packed_file",None) is None:
    if hasattr(audio.sound,'pack'):
        try:
            audio.sound.pack()
        except RuntimeError as err:
            print("Using adjacent sound.wav:",err)
    if getattr(audio.sound,"packed_file",None) is None:
        audio.sound.filepath="//sound.wav"
sc.camera=cam
sc.frame_set(1)
bpy.context.view_layer.update()
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.region_3d.view_perspective='CAMERA'
            space.overlay.show_overlays=False
            space.shading.type='SOLID'
            space.shading.color_type='MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/"film.blend"),relative_remap=True)
