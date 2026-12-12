"""Actias • one-off hero model for Beyond the Render.

In Blender, call build() after creating the 'First out • Actias' collection
instance. Its five original actions drive new meshes in a private collection.
No handlers, textures, scene setup, edits to the swarm or external imports.
All coordinates use the local space of the existing Wild • silkmoth model.
"""
from array import array
from math import pi, tau, sin, cos, hypot, sqrt, atan2, exp
from random import Random

import bpy
from mathutils import Vector as Vec


# Linear scene-referred radiances. Deep indigo around the eye marks remains dark
# through the latch flash. Chromatic shifts belong to the nacre, not a new light.
INK = (.0008, .0024, .011)
DEEP = (.002, .013, .047)
COBALT = (.006, .054, .144)
BLUE = (.012, .135, .282)
VIOLA = (.092, .063, .245)
VIOLET = (.205, .209, .561)
HELIOTROPE = (.457, .447, .834)
SEA = (.008, .223, .286)
MALACHITE = (.012, .362, .412)
JADE = (.024, .501, .503)
MINT = (.075, .726, .652)
OPAL = (.237, .971, .892)
ICE = (.461, 1.154, 1.223)
SILK = (1.002, 1.636, 1.639)
PEARL = (.581, 2.226, 2.494)
STAR = (1.951, 3.885, 3.713)
ATTRIBUTE = 'Iridescence'
IDENTITY = 'Actias selene • silk and ocelli'


def clamp(x):
    return min(1., max(0., x))


def smooth(a, b, x):
    u = clamp((x-a)/(b-a))
    return u*u*(3-2*u)


def mix(a, b, q):
    return tuple(x+(y-x)*q for x, y in zip(a, b))


def mul(c, t):
    return (c[0]*t, c[1]*t, c[2]*t)


def spline(points, u):
    """Interpolating Catmull-Rom with linear end tangents, u in knot numbers."""
    n = len(points)-1
    u = min(n, max(0., u))
    i = min(n-1, int(u))
    t = u-i
    b, c = points[i], points[i+1]
    a = points[i-1] if i else mix(b, c, -1.)
    d = points[i+2] if i+1<n else mix(c, b, -1.)
    h = t*t*(3.-2.*t)
    j = .5*t*(1.-t)**2
    k = -.5*t*t*(1.-t)
    return tuple(q+(r-q)*h+(r-p)*j+(s-q)*k for p,q,r,s in zip(a,b,c,d))


def sample(points, n):
    return [spline(points, (len(points)-1)*i/n) for i in range(n+1)]


def nacre():
    """Single pigment shader. Object-space grain follows the animated wings."""
    mat = bpy.data.materials.new('Actias • moonstone scales')
    mat.diffuse_color = (*JADE, 1.)
    mat.use_nodes = True
    tree = mat.node_tree
    nodes = tree.nodes
    link = tree.links.new
    nodes.clear()
    def mk(kind, x, y, label):
        n = nodes.new('ShaderNode'+kind)
        n.location = (x, y)
        n.label = label
        return n
    attr = mk('VertexColor', -1020, 340, 'Hand-painted scale pigment')
    attr.layer_name = ATTRIBUTE
    coord = mk('TexCoord', -1240, -110, 'Local wing space')
    grain = mk('TexNoise', -1030, -75, 'Micro scales')
    grain.inputs['Scale'].default_value = 272.
    grain.inputs['Detail'].default_value = 1.5
    grain.inputs['Roughness'].default_value = .61
    link(coord.outputs['Object'], grain.inputs['Vector'])
    ranges = mk('MapRange', -810, -75, 'Satin grain')
    ranges.inputs['From Min'].default_value = .275
    ranges.inputs['From Max'].default_value = .725
    ranges.inputs['To Min'].default_value = .54
    ranges.inputs['To Max'].default_value = 1.46
    link(grain.outputs['Fac'], ranges.inputs['Value'])
    base = mk('VectorMath', -587, 218, 'Dusted membrane')
    base.operation = 'SCALE'
    link(attr.outputs['Color'], base.inputs[0])
    link(ranges.outputs[0], base.inputs['Scale'])
    facing = mk('LayerWeight', -578, -90, 'Silk sheen')
    nac = mk('MixRGB', -350, 168, 'Blue shift at grazing angles')
    nac.blend_type = 'MULTIPLY'
    nac.inputs[2].default_value = (1.24, 1.13, 1.52, 1.)
    link(facing.outputs['Facing'], nac.inputs[0])
    link(base.outputs[0], nac.inputs[1])
    scatter = mk('VectorMath', -120, 420, 'Light response')
    scatter.operation = 'SCALE'
    scatter.inputs['Scale'].default_value = .245
    link(nac.outputs[0], scatter.inputs[0])
    p = mk('BsdfPrincipled', 157, 405, 'Iridescent silk')
    link(scatter.outputs[0], p.inputs['Base Color'])
    link(nac.outputs[0], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 1.
    p.inputs['Roughness'].default_value = .485
    p.inputs['Metallic'].default_value = .13
    p.inputs['Specular IOR Level'].default_value = .13
    p.inputs['Coat Weight'].default_value = .015
    p.inputs['Coat Roughness'].default_value = .42
    out = mk('OutputMaterial', 532, 405, 'Moon moth')
    link(p.outputs[0], out.inputs[0])
    return mat


class Silk:
    """Shared topology builder for tapered filaments, scalloped scales and wing cells."""
    def __init__(self, side):
        self.side = side
        self.verts = []
        self.faces = []
        self.colors = array('f')

    def vertex(self, xyz, rgb):
        x,y,z = xyz
        self.verts.append((self.side*x, y, z))
        self.colors.extend((*rgb, 1.))
        return len(self.verts)-1

    def face(self, *indices):
        self.faces.append(indices if self.side>0 else indices[::-1])

    def bridge(self, prev, row, reverse=False, loop=False):
        if reverse:
            prev, row = row, prev
        for i in range(0 if loop else 1, len(row)):
            self.face(prev[i-1], prev[i], row[i], row[i-1])

    def fibre(self, points, radius, color, sides=5):
        """Round or slightly faceted, parallel-transported, tapered hair."""
        axis = None
        last = None
        points = [Vec(p) for p in points]
        end = len(points)-1
        for j, p in enumerate(points):
            tangent = (points[min(end, j+1)]-points[max(0, j-1)]).normalized()
            if axis is None:
                axis = Vec((0,0,1)) if abs(tangent.z)<.93 else Vec((1,0,0))
            axis = (axis-tangent*axis.dot(tangent)).normalized()
            across = tangent.cross(axis)
            r = radius(j/end) if callable(radius) else radius
            c = color(j/end) if callable(color) else color
            row = [self.vertex(p+r*(axis*cos(tau*i/sides)+across*sin(tau*i/sides)), c) for i in range(sides)]
            if last:
                self.bridge(last, row, loop=True)
            last = row

    def fit_to_source(self, data):
        """Match each source part's rest bounding box, preserving its pivot."""
        def bounds(coords):
            return [(min(axis),max(axis)) for axis in zip(*coords)]
        src = bounds([v.co[:] for v in data.vertices])
        dst = bounds(self.verts)
        # Keep the left/right correspondence and match the dimensions directly
        # on the new vertices. Do not touch scale, rotation or any pose key.
        factors = [(hi-lo)/(d-c) for (lo,hi),(c,d) in zip(src,dst)]
        offsets = [lo-k*c for (lo,_),(c,_),k in zip(src,dst,factors)]
        a,b,c = factors
        i,j,k = offsets
        self.verts = [(a*x+i,b*y+j,c*z+k) for x,y,z in self.verts]

    def finish(self, name, mat):
        data = bpy.data.meshes.new(name)
        data.from_pydata(self.verts, [], self.faces, shade_flat=False)
        data.color_attributes.new(name=ATTRIBUTE, type='FLOAT_COLOR', domain='POINT')
        data.color_attributes[ATTRIBUTE].data.foreach_set('color', self.colors)
        data.materials.append(mat)
        data.update()
        return data


# The original authored tips and leading- and trailing-edge stations, in metres.
FORE = [
    (.017,.061), (.079,.097), (.175,.166), (.278,.222), (.389,.249), (.472,.26),
    (.494,.248), (.485,.214), (.463,.139), (.432,.078), (.408,.028), (.38,-.006),
    (.346,-.034), (.292,-.054), (.239,-.071), (.173,-.067), (.099,-.053), (.024,-.036)
]
TRAIN_I = [
    (.025,.002), (.02,-.056), (.061,-.165), (.087,-.20), (.122,-.224),
    (.155,-.241), (.178,-.279), (.177,-.32), (.165,-.376), (.149,-.417)
]
TRAIN_O = [
    (.028,.018), (.259,-.008), (.362,-.047), (.341,-.113), (.297,-.189),
    (.255,-.226), (.226,-.288), (.213,-.35), (.186,-.397), (.151,-.421)
]


def fore_edge(t):
    x,y = spline(FORE, t)
    d = smooth(6.1,7.35,t)*smooth(16.5,15.,t)
    q = d*(.0034+.0015*cos(1.8*t))*sin(pi*t)**2
    a = .18-.26*(t-6.)
    return (x-q*cos(a), y-q*sin(a))


def hind_edge(t):
    x,y = spline(TRAIN_O,t)
    q = .0045*sin(t*pi*1.8)**2*smooth(1.7,2.3,t)*smooth(5.45,4.75,t)
    return x-q*.75,y+q*.67


def fore(t,u):
    return mix((.013,.026), fore_edge(t), u)


def hind(t,u):
    return mix(spline(TRAIN_I,t), hind_edge(t), u)


def sheen(x, y):
    return (.93+.056*sin(109*x+92*y+sin(172*y))+.064*cos(186*y-141*x+sin(53*x))
            +.047*sin(494*y-273*x)+.055*cos(88*x-66*y))


def coat_f(t,u,x,y):
    # Deep roots feather into a sea-green discal cell. The postdiscal band
    # sweeps independently of the venation so it never reads as a radial fan.
    a = atan2(y-.026,x-.013)
    d = hypot(x-.013,y-.026)
    glow = .52+.24*sin(11*a+7*d)+.14*cos(4*a-11*d)+.08*cos(46*a-17*d)
    pigment = mix(SEA, MINT, clamp(glow))
    under = mix(DEEP,BLUE,smooth(.021,.141,d))
    pigment = mix(under,pigment,smooth(.027,.181,d))
    pigment = mix(pigment,JADE,.21*smooth(.12,.25,d))
    notch = (.008+.019*smooth(5.6,7.4,t))*sin(pi*t)**2
    cut = .902-.050*cos(.85*t)+.002*sin(18*t)-notch
    # The lighter submarginal thread defines small lunettes inside the border.
    wave = exp(-((u-cut+.054)/.025)**2)
    pigment = mix(pigment, OPAL, .41*wave*smooth(4.,8.,t))
    edging = mix(COBALT,DEEP,.58+.29*cos(t*6.4))
    edging = mix(edging, BLUE, smooth(.948,1.,u)*.81)
    pigment = mix(pigment,edging,smooth(cut-.02,cut+.015,u))
    pigment = mix(pigment,OPAL,.86*smooth(.968,.999,u)*smooth(6.8,5.8,t))
    return mul(pigment,sheen(x,y))


def coat_h(t,u,x,y):
    k = atan2(y+.023,x-.02)
    r = hypot(x-.02,y+.023)
    tint = mix(SEA,MINT,clamp(.5+.24*cos(13*k+6*r)+.24*sin(29*y-20*x)))
    tint = mix(DEEP,tint,smooth(.038,.169,r))
    tail = smooth(4.38,6.8,t)
    tint = mix(tint,mix(JADE,OPAL,.66+.33*sin(pi*u)),.88*tail)
    p = u+.018*sin(10*t)+.021*cos(7*t)
    inner = smooth(.101-.024*tail,.146-.024*tail,p)
    outer = smooth(.907+.061*tail,.849+.061*tail,p)
    tint = mix(tint,OPAL,(.28*exp(-((p-.814)/.034)**2)+.23*exp(-((p-.183)/.043)**2))*(1.-tail))
    blue = mix(COBALT,BLUE,.44+.44*sin(7*t))
    tint = mix(blue,tint,inner*outer)
    tint = mix(tint,ICE,.23*tail)
    return mul(tint,sheen(x,y))


class Wing(Silk):
    def __init__(self, side, is_fore):
        super().__init__(side)
        self.front = is_fore
        self.rng = Random(14083+side*233+int(is_fore)*352)
        self.xy = fore if is_fore else hind
        self.paint = coat_f if is_fore else coat_h
        self.top = 17 if is_fore else 9
        self.spot = (.297,.095) if is_fore else (.193,-.129)

    def z(self,x,y):
        # Shared camber, including a low relief rippling out along the venation.
        if self.front:
            base = .008+.024*sin(6.05*x)+.052*y-.082*y*y
            return base + .00168*sin(23*atan2(y-.026,x-.013)+9*x)*smooth(.08,.34,x)
        base = -.018+.023*sin(7*x)+.029*y+.44*min(0,y+.15)**2
        return base + .00145*sin(17*atan2(y+.036,x-.024)+7*y)*smooth(-.05,-.22,y)

    def pin(self,x,y,lift,c):
        return self.vertex((x,y,self.z(x,y)+lift),c)

    def membrane(self):
        n = 17*9 if self.front else 9*16
        m = 62 if self.front else 47
        previous = None
        for j in range(n+1):
            row = []
            t = self.top*j/n
            for i in range(m+1):
                u = i/m
                if self.front:
                    u = .002+.998*(u+.31*u*(1-u))
                x,y = self.xy(t,u)
                row.append(self.pin(x,y,0.,self.paint(t,u,x,y)))
            if previous:
                self.bridge(previous, row, reverse=True)
            previous = row

    def stripe(self, points, width, c, lift=.00153, spine=None):
        """Double-sided satin trace. Optional raised midrib with a darker edge."""
        for s in (1,-1):
            last = None
            for j,(x,y) in enumerate(points):
                u = j/(len(points)-1)
                ax,ay = points[max(0,j-1)]
                bx,by = points[min(len(points)-1,j+1)]
                a = atan2(by-ay,bx-ax)
                r = width(u) if callable(width) else width
                col = c(u) if callable(c) else c
                dx,dy = sin(a)*r,-cos(a)*r
                row = [self.pin(x+dx,y+dy,s*lift,col)]
                if spine:
                    g = spine(u) if callable(spine) else spine
                    row.append(self.pin(x,y,s*(lift+.53*r),g))
                row.append(self.pin(x-dx,y-dy,s*lift,col))
                if last:
                    self.bridge(last,row,reverse=(s>0))
                last = row

    def mark(self,x,y,rx,ry,angle,c,lift=.0028,n=13,roundness=0.):
        """A tiny irregular lenticular marking on both faces of the wing."""
        points=[]
        for j in range(n):
            a = tau*j/n
            t = rx*cos(a)
            b = ry*sin(a)*(1-roundness*cos(a))
            points.append((x+t*cos(angle)-b*sin(angle),y+t*sin(angle)+b*cos(angle)))
        for s in (1,-1):
            ring = [self.pin(a,b,s*lift,c) for a,b in points]
            self.face(*(ring if s>0 else ring[::-1]))

    def dust(self):
        """3D individual overlapping scales, swept with the local grain."""
        rng = self.rng
        for i in range(2390 if self.front else 1720):
            if self.front:
                t = rng.uniform(.94,16.28)
                u = .052+.932*sqrt(rng.random())
            else:
                t = rng.uniform(1.08,7.97)
                if t>5.12 and rng.random()<.61:
                    t -= 3.
                u = rng.uniform(.035,.965)
            x,y = self.xy(t,u)
            x0,y0 = self.spot
            if hypot(x-x0,(y-y0)*1.24)<.046:
                continue
            a = atan2(y-(.026 if self.front else -.037),x-.015)
            if not self.front:
                a += (-1.73-a)*smooth(4.,6.33,t)
            a += rng.gauss(0.,.105)
            h = rng.uniform(.00043,.00087)
            # Four-point elliptical scale with a trailing blunt tip.
            l = rng.uniform(.00146,.00429)
            w = rng.uniform(.00045,.00138)
            c = self.paint(t,u,x,y)
            c = mul(c,rng.uniform(.42,1.66))
            if rng.random()<.092:
                c = mix(c,ICE,rng.uniform(.13,.49))
            tip = mul(c,rng.uniform(1.08,1.76))
            dx,dy = cos(a),sin(a)
            for s in (1,-1):
                f = self.pin(x-l*dx, y-l*dy, s*h*.6,c)
                g = self.pin(x+.5*l*dx+w*dy, y+.5*l*dy-w*dx,s*h,c)
                j = self.pin(x+l*dx,y+l*dy,s*(h+.0003),tip)
                k = self.pin(x+.5*l*dx-w*dy,y+.5*l*dy+w*dx,s*h,c)
                if s>0:
                    self.face(f,g,j,k)
                else:
                    self.face(k,j,g,f)

    def vein(self, keys, r=.0031, branch=False, phase=0.):
        dist = sum(hypot(a[0]-b[0],a[1]-b[1]) for a,b in zip(keys,keys[1:]))
        points = sample(keys,max(11,int(dist*130)))
        def width(u):
            return (.95-.46*u+.041*cos(17*u+phase))*r
        def colour(u):
            return mix(DEEP,SEA,.074+.133*sin(pi*u))
        def core(u):
            return mix(BLUE if branch else COBALT,OPAL,(.57+.33*sin(u*5+phase))*(1.-.74*smooth(.18,.76,u)))
        self.stripe(points,width,colour,.00116 if branch else .00134,core)
        # Short distal side branches follow the veins rather than crossing cells.
        if not branch:
            for m,sign in ((.54,1),(.74,-1)):
                i = int((len(points)-1)*m)
                x,y = points[i]
                a,b = points[min(len(points)-1,i+1)]
                q = atan2(b-y,a-x)
                l = min(.035,dist*.19)
                mid = x+.6*l*cos(q+sign*.41), y+.6*l*sin(q+sign*.41)
                tip = x+l*cos(q+sign*.54),y+l*sin(q+sign*.54)
                self.stripe(sample([(x,y),mid,tip],7),lambda u:.00138*(1.-.92*u),lambda u:mix(COBALT,SEA,u),.00103)

    def primary(self):
        r = (.017,.026)
        def end(t):
            return fore(t,.995)
        # The radial cell forks behind the costa. A second pair of veins
        # brackets the ocellus, the submedian branches bend into the margin.
        lines = [
            [r,(.078,.073),(.161,.119),(.242,.172),(.313,.196),(.407,.222),end(6.48)],
            [r,(.082,.061),(.144,.089),(.209,.117),(.284,.138),(.391,.160),end(7.56)],
            [r,(.075,.040),(.168,.055),(.243,.059),(.307,.050),(.363,.041),end(9.46)],
            [r,(.081,.021),(.149,.016),(.215,.004),(.299,-.001),end(10.51)],
            [r,(.078,.011),(.157,-.008),(.222,-.026),end(12.51)],
            [r,(.066,.001),(.109,-.017),(.151,-.043),end(14.51)],
        ]
        for j,keys in enumerate(lines):
            self.vein(keys,.00378-.00012*j,False,.5*j)
        for j,keys in enumerate((
            [(.161,.119),(.199,.157),end(2.57)],
            [(.242,.172),(.291,.202),end(3.78)],
            [(.313,.196),(.363,.225),end(4.87)],
            [(.284,.138),(.315,.161),(.342,.179),end(6.97)],
            [(.391,.160),(.42,.141),end(8.47)],
            [(.209,.117),(.243,.111),(.255,.083),(.243,.059)],
            [(.243,.059),(.257,.043),(.269,.022),(.299,-.001)],
            [(.222,-.026),(.273,-.036),end(13.5)],
            [(.215,.004),(.273,-.012),end(11.51)],
            [(.109,-.017),(.114,-.038),end(15.51)]
        )):
            self.vein(keys,.00218,True,.62*j)
        # Polished, scaled costa and a narrow blue-white hairline on the border.
        self.stripe([fore_edge(6.23*i/116) for i in range(117)],
                    lambda u:.0052-.0017*u,ICE,.0022,SILK)
        self.stripe([fore_edge(6.13+10.87*i/177) for i in range(178)],
                    lambda u:.0016+.00051*cos(u*5),MINT,.0020,PEARL)
        # Pearly, paired, slightly comma-shaped marginal moons.
        for j in range(7):
            t = 8.+j
            x,y=fore(t,.946)
            a = atan2(y-.026,x-.013)
            f = sin(pi*j/6.)
            r = .0053+.0023*f
            self.mark(x,y,1.51*r,1.18*r,a,DEEP,.00235,17,.21)
            self.mark(x+.0014*cos(a),y+.0014*sin(a),1.14*r,.84*r,a,ICE,.0028,17,.28)
            self.mark(x,y,.65*r,.61*r,a,SILK,.0032)
            self.mark(x-.014*cos(a),y-.014*sin(a),.0023,.00185,a,OPAL,.00218,10)

    def train(self):
        def end(t):
            return hind(t,.989)
        r = (.027,-.04)
        for j,keys in enumerate((
            [r,(.096,-.051),(.184,-.052),(.26,-.059),end(2.61)],
            [r,(.11,-.074),(.178,-.082),(.234,-.096),end(3.22)],
            [r,(.086,-.084),(.134,-.137),(.199,-.182),(.236,-.192),end(4.61)],
            [r,(.065,-.105),(.123,-.178),(.168,-.213),(.19,-.255),(.193,-.294),(.182,-.344),(.169,-.388)]
        )):
            self.vein(keys,.00338,False,j)
        for j,keys in enumerate((
            [(.234,-.096),(.255,-.129),(.28,-.155),end(3.93)],
            [(.134,-.137),(.149,-.102),(.178,-.082)],
            [(.199,-.182),(.228,-.167),(.255,-.129)],
            [(.199,-.182),(.225,-.219),end(5.65)],
            [(.123,-.178),(.134,-.209),hind(4.58,.018)],
            [(.065,-.105),(.086,-.148),hind(2.89,.024)]
        )):
            self.vein(keys,.00213,True,j)
        self.stripe([hind_edge(1.74+7.26*i/142) for i in range(143)],.00293,ICE,.00193,PEARL)
        self.stripe(sample(TRAIN_I,160),.00223,MINT,.0019,ICE)
        # The comet on the train fades to a needle point at its distal tip.
        self.stripe(sample([(.241,-.182),(.224,-.212),(.208,-.25),(.202,-.290),
                            (.196,-.329),(.176,-.384),(.154,-.415)],50),
                    lambda u:.00028+.0034*sin(pi*u)**.6,ICE,.00277,PEARL)
        for j in range(5):
            t = 2.57+.496*j
            x,y = hind(t,.946)
            a = -.41-.14*j
            r = .00335+.00082*sin(pi*j/4.)
            self.mark(x,y,1.31*r, .77*r,a,ICE,.00257,13,.26)
            self.mark(x-.008*cos(a),y-.008*sin(a),.00152,.00124,a,OPAL,.0021,8)

    def ocellus(self):
        """A saturated orbital border, iridescent radial iris and pearl window."""
        x,y = self.spot
        theta = .11 if self.front else -.29
        def polar(r, a):
            rho = r*(1.+.026*sin(3*a+.25)+.013*cos(5*a-.32)+.006*sin(11*a))
            p,q = rho*cos(a),.803*rho*sin(a)
            return x+p*cos(theta)-q*sin(theta),y+p*sin(theta)+q*cos(theta)
        # Pigment changes on concentric rings; jitter accentuates the fine
        # scales of the annulus without building detached hovering discs.
        stops = [
            (.001, INK), (.016, INK), (.021, DEEP), (.024, INK), (.026, COBALT),
            (.0275, VIOLET), (.031, HELIOTROPE), (.033, VIOLA),
            (.035, DEEP), (.038, INK), (.043, INK), (.044, COBALT),
            (.046, OPAL), (.0476, ICE), (.0495, MINT), (.051, SEA)
        ]
        count = 84
        rr = [self.rng.uniform(-1.,1.) for i in range(count)]
        for sign in (1,-1):
            prev = None
            for r,c in stops:
                ring = []
                for j in range(count):
                    a = tau*j/count
                    w = exp(-((r-.030)/.0046)**2)
                    q = .0015*rr[j] if r>.049 else .00082*w*rr[j]
                    p,b = polar(r+q,a)
                    k = (1.+w*(.29*rr[j]+.41*cos(a+1.9))) * (1.+.115*sin(a-1.))
                    lift = (.00327+.00148*(1-r/.053))*sign
                    ring.append(self.pin(p,b,lift,mul(c,k)))
                if prev:
                    self.bridge(prev,ring,reverse=(sign>0),loop=True)
                else:
                    self.face(*(ring if sign>0 else ring[::-1]))
                prev = ring
        # The moon-window is luminous but the surrounding ink remains deep.
        self.mark(x+.0017,y+.0009,.0138,.0118,theta+.41,OPAL,.00495,42,.105)
        self.mark(x+.0032,y+.0021,.0119,.0091,theta+.44,SILK,.00542,42,.085)
        self.mark(x+.0071,y+.0045,.0062,.0050,theta,STAR,.00582,24)
        self.mark(x-.0093,y-.0073,.0021,.0018,theta,PEARL,.00577,13)
        self.stripe([polar(.0309-.00089*sin(pi*j/26),3.49+1.96*j/26)
                     for j in range(27)], lambda u:.00006+.00139*sin(pi*u),ICE,.00474)
        for i in range(86):
            a = self.rng.random()*tau
            r = self.rng.uniform(.050,.057)
            p,b = polar(r,a)
            c = self.rng.choice([MINT,OPAL,MALACHITE,SEA,ICE])
            self.mark(p,b,self.rng.uniform(.0012,.0039),.00065,a+theta,c,.00295,5,.14)

    def fringe(self):
        """A fine staggered fringe, in line with the distal lacquered edge."""
        rng = self.rng
        if self.front:
            runs = [(fore_edge,6.49,16.92,286)]
        else:
            runs = [(hind_edge,2.21,8.58,218), (lambda t:spline(TRAIN_I,t),2.8,8.47,143)]
        for h,(edge,a,b,n) in enumerate(runs):
            for i in range(n):
                t = a+(b-a)*(i+rng.random())/n
                x,y = edge(t)
                x1,y1 = edge(t+.013)
                ang = atan2(y1-y,x1-x)+(.5*pi if h==0 else -.5*pi)
                ang += rng.uniform(-.35,.25)
                dx,dy = cos(ang),sin(ang)
                l = rng.uniform(.0011,.00435)
                w = rng.uniform(.00036,.00098)
                c = rng.choice([MINT,SEA,OPAL,BLUE])
                p = self.pin(x-.0016*dx-w*dy,y-.0016*dy+w*dx,.0001,c)
                q = self.pin(x-.0016*dx+w*dy,y-.0016*dy-w*dx,.0001,c)
                r = self.pin(x+dx*l,y+dy*l,rng.uniform(-.0011,.0014),ICE)
                self.face(p,q,r)

    def sculpt(self):
        self.membrane()
        self.dust()
        if self.front:
            self.primary()
        else:
            self.train()
        self.ocellus()
        self.fringe()


class Moth(Silk):
    def __init__(self):
        super().__init__(1)
        self.rng = Random(77931)

    def ellipsoid(self, center, radii, pigment, length=22, around=28):
        x,y,z = center
        a,b,c = radii
        last = None
        for i in range(length+1):
            u = i/length
            q = (u-.5)*(pi-.009)
            r = cos(q)
            dy = sin(q)
            row = []
            for j in range(around):
                t = j*tau/around
                dx = r*sin(t)
                dz = r*cos(t)
                rgb = pigment(dx,dy,dz) if callable(pigment) else pigment
                row.append(self.vertex((x+a*dx,y+b*dy,z+c*dz),rgb))
            if last:
                self.bridge(last,row,loop=True)
            else:
                self.face(*row[::-1])
            last = row
        self.face(*last)

    def tuft(self, p, forward, normal, length, width, c0, c1):
        # Tapered, folded fibre with a split hue on the two sides of a keel.
        f = Vec(forward).normalized()
        n = Vec(normal).normalized()
        tangent = f.cross(n).normalized()
        if tangent.length<.8:
            return
        p = Vec(p)
        mid = p+length*(f*.48+n*.17)
        tip = p+length*(f+n*.25)
        a = self.vertex(p-.29*width*tangent,c0)
        b = self.vertex(p+.29*width*tangent,c0)
        d = self.vertex(mid-.73*width*tangent,mix(c0,c1,.64))
        e = self.vertex(mid+.73*width*tangent,mix(c0,c1,.47))
        f = self.vertex(tip,c1)
        self.face(a,b,e,d)
        self.face(d,e,f)

    def abdomen(self):
        # Shingled abdominal segments with a soft indigo joint under each tip.
        stations = [
            (-.204,-.010,.0004,.0005),(-.188,-.010,.0092,.0093),
            (-.169,-.010,.0121,.0124),(-.147,-.009,.0149,.0153),
            (-.125,-.008,.0178,.0181),(-.100,-.007,.0191,.0197),
            (-.077,-.005,.0204,.0211),(-.052,-.003,.0203,.0212),
            (-.031,-.002,.0197,.0209),(-.011,.001,.0186,.0198)
        ]
        n = 42
        last = None
        for i in range(9*11+1):
            t = i/11
            y,z,rx,rz = spline(stations,t)
            row = []
            for j in range(n):
                angle = tau*j/n
                u = (t+.19*cos(angle*2)-.22)%1
                r = 1.-.106*exp(-((u-.18)/.132)**2)+.037*sin(pi*u)
                dx,dz = sin(angle),cos(angle)
                base = mix(INK,COBALT,.38+.36*cos(2*angle))
                accent = .37+.26*cos(angle*4)+.11*sin(t*1.3)
                dust = mix(SEA,ICE,clamp(accent))
                band = smooth(.23,.37,u)*smooth(.93,.52,u)
                c = mix(base,dust,.83*band)
                c = mix(c,BLUE,.47*smooth(.28,.07,abs(dx)))
                c = mix(c,OPAL,.59*exp(-((abs(dx)-.71)/.083)**2))
                c = mix(c,ICE,.72*smooth(1.86,.003,t))
                row.append(self.vertex((rx*r*dx,y,z+rz*r*dz),c))
            if last:
                self.bridge(last,row,loop=True)
            else:
                self.face(*row[::-1])
            last = row
        self.face(*last)
        for j in range(460):
            t = self.rng.uniform(.99,8.75)
            y,z,rx,rz = spline(stations,t)
            a = tau*self.rng.random()
            v = sin(a),0,cos(a)
            p = (rx*.97*v[0],y,z+rz*.97*v[2])
            forward = (self.rng.uniform(-.28,.28),-1.,.035)
            l = self.rng.uniform(.003,.0076)
            c = self.rng.choice((SEA,JADE,ICE,BLUE,MINT))
            self.tuft(p,forward,v,l,.0014,DEEP,c)

    def mantle(self):
        # A pearled collar, a dark velvet saddle and a small pale dorsal stripe.
        def coat(dx,dy,dz):
            k = smooth(.18,.81,abs(dx))
            c = mix(DEEP,SEA,.29+.43*abs(dz))
            c = mix(c,ICE,.81*k)
            c = mix(c,OPAL,.52*smooth(.15,.026,abs(dx)))
            c = mix(c,SILK,.89*exp(-((dy-.574+.34*abs(dx))/.216)**2))
            return mul(c, .97+.11*cos(11.*dx))
        self.ellipsoid((0,.018,.005),(.0327,.0546,.0368),coat,42,44)
        rng = self.rng
        for i in range(2170):
            a = rng.uniform(0,tau)
            h = rng.uniform(-.96,.94)
            w = sqrt(1-h*h)
            dx = w*sin(a)
            dz = w*cos(a)
            normal = Vec((dx,h*.51,dz)).normalized()
            origin = (.0323*dx,.018+.054*h,.005+.0365*dz)
            f = Vec((dx*.46+rng.gauss(0.,.106),-1.,dz*.25+rng.gauss(0.,.093)))
            c = coat(dx,h,dz)
            pearl = smooth(.13,.67,h)
            bright = rng.uniform(.75,1.6)
            length = rng.uniform(.0047,.0134)
            edge = mix(mul(c,bright),ICE,.05+pearl*.38)
            if i%9==0:
                edge = mix(edge,OPAL,.35)
            self.tuft(origin,f,normal,length,rng.uniform(.00083,.0021),mul(c,.47),edge)
        def face(dx,dy,dz):
            x = clamp(.18+.37*dy+.64*abs(dz))
            return mix(DEEP,JADE,x*x)
        self.ellipsoid((0,.084,.011),(.0228,.028,.0221),face)
        for _ in range(335):
            a = rng.uniform(0,tau)
            h = rng.uniform(.1,.97)
            w = sqrt(1-h*h)
            dx,dz = w*sin(a),w*cos(a)
            p = (.0225*dx,.084+.0276*h,.011+.022*dz)
            n = (dx,h*.8,dz)
            c = rng.choice((ICE,OPAL,MINT,SILK))
            self.tuft(p,(dx*.34,.41,dz),n,rng.uniform(.0023,.0065),.0016,SEA,c)
        for side in (-1,1):
            def eye(dx,dy,dz):
                reflected = max(0.,.54*side*dx+.33*dy+.77*dz)
                return mix(mix(INK,COBALT,.22+.21*dz),OPAL,reflected**42)
            self.ellipsoid((side*.0178,.094,.0138),(.0116,.0124,.0126),eye,16,23)
            self.ellipsoid((side*.0239,.099,.0235),(.00194,.00185,.00182),SILK,6,9)

    def antenna(self,side):
        route = [
            (.008*side,.103,.020),(.018*side,.128,.026),
            (.036*side,.151,.037),(.061*side,.173,.045),
            (.092*side,.195,.051),(.126*side,.215,.050)
        ]
        self.fibre(sample(route,37),lambda t:.00323*(1-t)**.68+.00021,
                   lambda t:mix(OPAL,SILK,smooth(.017,.45,t)),7)
        for i in range(1,38):
            u = i/38
            p = Vec(spline(route,5.*u))
            q = Vec(spline(route,5.*u+.019))
            forward = (q-p).normalized()
            outward = Vec((side*forward.y,-side*forward.x,.074))
            for s in (1,-1):
                r = sin(pi*u)**.81
                size = r*(.0206 if s>0 else .0131)
                d = outward*s
                a = p+size*(d*.6+forward*.075)
                b = p+size*(d*.95+forward*.33+Vec((0,0,.05)))
                self.fibre([p,a,b],lambda t:(.00068+.00048*r)*(1-t*.93),
                           lambda t:mix(MINT if s>0 else JADE,ICE,t),4)
        self.ellipsoid(route[-1],(.00094,.00087,.00083),PEARL,6,7)

    def sculpt(self):
        self.abdomen()
        self.mantle()
        self.antenna(1)
        self.antenna(-1)


def build(hero=None):
    """Install on one Empty. Repeated calls are idempotent. Return that Empty."""
    if hero is None:
        targets = [o for o in bpy.context.scene.objects
                   if o.name.startswith('First out • Actias') and o.instance_type=='COLLECTION']
        if len(targets)!=1:
            raise ValueError('Expected one First out • Actias instance, got %d. Pass the Empty to build(hero).'%len(targets))
        hero = targets[0]
    old = hero.instance_collection
    if old is None:
        raise ValueError('Actias needs its original animated silkmoth collection')
    if old.get('hero_model')==IDENTITY:
        return hero
    expected = ('Thorax','Train.L','Fore.L','Train.R','Fore.R')
    parts = [(o,next((part for part in expected if part in o.name),'')) for o in old.objects]
    if len(parts)!=len(expected) or set(p for o,p in parts)!=set(expected):
        raise ValueError('Unexpected source parts in '+old.name)
    # Copy each part, inheriting its existing animation slot and exact scale.
    # No changes to the old collection or its materials, including when shared.
    private = bpy.data.collections.new('Actias • First Flight')
    private.instance_offset = old.instance_offset
    private['hero_model'] = IDENTITY
    mat = nacre()
    for source,part in parts:
        if part=='Thorax':
            model = Moth()
        else:
            model = Wing(-1 if part.endswith('.L') else 1,part.startswith('Fore'))
        model.sculpt()
        model.fit_to_source(source.data)
        obj = source.copy()
        obj.name = 'Actias • '+part
        obj.data = model.finish(obj.name,mat)
        private.objects.link(obj)
    hero.instance_collection = private
    return hero
