"""The released animals / Beyond the Render
Original native instance models, no textures, deferred handlers, or external dependencies.
Local Y is the direction of travel. Each 240-frame performance loops at f1441.
Usage: col=fauna.make('silkmoth', phase=.36); empty.instance_type='COLLECTION';
empty.instance_collection=col
"""
from math import sin,cos,pi,sqrt,atan2
from mathutils import Vector as V
import bpy

TAU=pi*2
def palette():
    # Base in linear RGB. Frontal wing pigments shift to silvery blue at glancing angles.
    swatches=(
        ('abyss',(.006,.024,.062),.42),
        ('lapis',(.019,.109,.245),.85),
        ('jade',(.027,.38,.404),.88),
        ('aqua',(.083,.67,.695),1.23),
        ('pearl',(.55,.884,.967),1.56),
        ('pulse',(.26,.94,1.),3.25),
        ('indigo',(.086,.102,.337),.77),
        ('ice',(.139,.332,.625),1.10),
    )
    out=[]
    for label,c,intensity in swatches:
        name='Wild • '+label
        m=bpy.data.materials.get(name)
        if m is None:
            m=bpy.data.materials.new(name)
            m.use_nodes=True
            m.diffuse_color=(*c,1.)
            tr=m.node_tree
            p=next(n for n in tr.nodes if n.type=='BSDF_PRINCIPLED')
            p.inputs['Base Color'].default_value=(*c,1)
            p.inputs['Roughness'].default_value=.32
            p.inputs['Metallic'].default_value=.27
            p.inputs['Coat Weight'].default_value=.25
            p.inputs['Coat Roughness'].default_value=.22
            p.inputs['Emission Strength'].default_value=intensity
            layer=tr.nodes.new('ShaderNodeLayerWeight')
            layer.location=(-700,210)
            shade=tr.nodes.new('ShaderNodeValToRGB')
            shade.location=(-458,200)
            shade.color_ramp.elements[0].color=(*c,1.)
            shade.color_ramp.elements[1].color=(min(.99,c[0]*1.8+.03),min(1.,c[1]*1.2+.085),min(1.,c[2]*1.47+.118),1.)
            tr.links.new(layer.outputs['Facing'],shade.inputs['Fac'])
            tr.links.new(shade.outputs[0],p.inputs['Emission Color'])
        out.append(m)
    return out

def lerp(seq,t):
    t=max(0,min(1,t))*(len(seq)-1)
    k=min(len(seq)-2,int(t))
    return tuple(a+(b-a)*(t-k) for a,b in zip(seq[k],seq[k+1]))

def path(seq,n):
    return [lerp(seq,i/n) for i in range(n+1)]

def animate(target,data_path,idx,fn):
    # 24 fps. Explicit endpoint duplicates f1201 at 1441 for motion blur.
    if target.animation_data is None or target.animation_data.action is None:
        action=bpy.data.actions.new('Wild • '+target.name)
        slot=action.slots.new(target.id_type,target.name)
        bag=action.layers.new('Life').strips.new(type='KEYFRAME').channelbag(slot,ensure=True)
        adt=target.animation_data_create()
        adt.action=action
        adt.action_slot=slot
    else:
        adt=target.animation_data
        bag=adt.action.layers[0].strips[0].channelbag(adt.action_slot)
    curve=bag.fcurves.new(data_path=data_path,index=idx)
    points=curve.keyframe_points
    points.add(241)
    data=[v for k in range(241) for v in (1201+k,fn(k/240))]
    points.foreach_set('co',data)
    for p in points:p.interpolation='LINEAR'
    curve.modifiers.new('CYCLES')
    curve.update()

class Mesh:
    def __init__(self,col,mats,label,s=1):
        self.col=col;self.mats=mats;self.label=label;self.s=s
        self.v=[];self.f=[];self.tags=[]
    def p(self,x,y,z):
        self.v.append((self.s*x,y,z));return len(self.v)-1
    def face(self,tag,*indices):
        self.f.append(indices if self.s>0 else indices[::-1]);self.tags.append(tag)
    def rows(self,a,b,tag,close=False):
        for i in range(0 if close else 1,len(a)):
            self.face(tag(i) if callable(tag) else tag,a[i-1],a[i],b[i],b[i-1])
    def patch(self,n,k,fn,ink):
        old=None
        for j in range(k+1):
            row=[self.p(*fn(i/n,j/k)) for i in range(n+1)]
            if old is not None:
                self.rows(old,row,(lambda i:ink((i-.5)/n,(j-.5)/k)) if callable(ink) else ink)
            old=row
    def loft(self,seq,n,tag):
        # Rings sorted along Y. Sculpt around an elliptical cross section.
        old=None
        for i,(y,x,z,rx,rz) in enumerate(seq):
            row=[self.p(x+rx*sin(TAU*j/n),y,z+rz*cos(TAU*j/n)) for j in range(n)]
            if old is None:self.face(tag if isinstance(tag,int) else tag[0],*row[::-1])
            else:self.rows(old,row,tag if isinstance(tag,int) else tag[(i-1)%len(tag)],True)
            old=row
        self.face(tag if isinstance(tag,int) else tag[-1],*old)
    def filament(self,seq,r,tag,n=5):
        old=axis=None
        for j,p in enumerate(seq):
            d=(V(seq[min(len(seq)-1,j+1)])-V(seq[max(0,j-1)])).normalized()
            if axis is None:axis=V((0,0,1)) if abs(d.z)<.9 else V((0,1,0))
            axis=(axis-d*axis.dot(d)).normalized()
            v=d.cross(axis)
            w=r[j] if isinstance(r,(tuple,list)) else r
            row=[self.p(*(V(p)+(axis*cos(TAU*i/n)+v*sin(TAU*i/n))*w)) for i in range(n)]
            if old:self.rows(old,row,tag,True)
            old=row
    def ribbon(self,pts,z,w,ink,both=True):
        for s in ((1,-1) if both else (1,)):
            old=None
            for j,(x,y) in enumerate(pts):
                a,b=pts[max(0,j-1)],pts[min(j+1,len(pts)-1)]
                th=atan2(b[1]-a[1],b[0]-a[0])
                radius=w(j/(len(pts)-1)) if callable(w) else w
                dx,dy=sin(th)*radius,-cos(th)*radius
                row=[self.p(x+i*dx,y+i*dy,z(x+i*dx,y+i*dy)+s*.0023) for i in (1,-1)]
                if old:self.rows(old,row,ink)
                old=row
    def dot(self,x,y,z,r,ink,n=9,layer=.0035,aspect=1,both=True):
        for s in ((1,-1) if both else (1,)):
            row=[]
            for j in range(n):
                a=j*TAU/n;dx=r*cos(a);dy=r*sin(a)*aspect
                row.append(self.p(x+dx,y+dy,z(x+dx,y+dy)+s*layer))
            self.face(ink,*row)
    def finish(self):
        name=self.col.name+' • '+self.label
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f,shade_flat=False)
        for m in self.mats:mesh.materials.append(m)
        mesh.polygons.foreach_set('material_index',self.tags)
        mesh.update()
        o=bpy.data.objects.new(name,mesh)
        self.col.objects.link(o)
        return o

# Each z is analytic. Ornament hugs the same camber as the pigment below it.
def moon_moth(col,mats,phase):
    def f(t):return 34*TAU*t+phase
    body=Mesh(col,mats,'Thorax')
    body.loft([(-.204,0,-.01,.001,.001),(-.174,0,-.009,.012,.012),(-.13,0,-.008,.015,.015),
               (-.095,0,-.008,.017,.019),(-.068,0,-.004,.02,.02),(-.039,0,-.003,.018,.018),
               (-.004,0,0,.028,.029),(.04,0,.002,.028,.032),(.071,0,.008,.019,.017),
               (.092,0,.012,.022,.022),(.108,0,.011,.016,.014),(.116,0,.01,.001,.001)],10,[2,3,7,3,1,2,4,3,1,2,4])
    for s in (-1,1):
        ant=[(.008*s,.1,.02),(.025*s,.14,.03),(.06*s,.17,.045),(.091*s,.193,.052),(.126*s,.215,.05)]
        body.filament(ant,[.0035,.003,.0025,.0016,.0004],4,5)
        for j in range(1,12):
            p=V(lerp(ant,j/12));q=p+V((s*.012,-.015,.002))*sin(pi*j/12)
            body.filament([p,q],[.0018,.0002],3,3)
        body.loft([(.081,.016*s,.013,.002,.002),(.094,.017*s,.013,.012,.011),(.103,.017*s,.013,.001,.001)],8,0)
    o=body.finish()
    animate(o,'rotation_euler',0,lambda t:.067*sin(f(t)-.56))
    for s in (-1,1):
        for fore in (False,True):
            m=Mesh(col,mats,('Fore' if fore else 'Train')+('.R' if s==1 else '.L'),s)
            if fore:
                rim=[(.017,.061),(.079,.097),(.175,.166),(.278,.222),(.389,.249),(.472,.26),(.494,.248),(.485,.214),(.463,.139),(.432,.078),(.408,.028),(.38,-.006),(.346,-.034),(.292,-.054),(.239,-.071),(.173,-.067),(.099,-.053),(.024,-.036)]
                root=(.013,.026);spot=(.297,.095)
                def z(x,y):return .008+.024*sin(6.05*x)+.052*y-.082*y*y
            else:
                rim=[(.021,.015),(.14,.012),(.259,-.011),(.321,-.023),(.362,-.047),(.345,-.106),(.321,-.154),(.294,-.188),(.258,-.22),(.226,-.286),(.208,-.355),(.177,-.402),(.147,-.42),(.164,-.377),(.177,-.323),(.177,-.28),(.155,-.241),(.118,-.222),(.088,-.2),(.065,-.165),(.024,-.061)]
                root=(.024,-.061);spot=(.193,-.129)
                def z(x,y):return -.018+.023*sin(7*x)+.029*y+.44*min(0,y+.15)**2
            # Star fan over the radial wing, with additional quads for the trailing train.
            if fore:
                def surface(u,v):
                    x,y=lerp(rim,1-u)
                    a=root[0]+(x-root[0])*v;b=root[1]+(y-root[1])*v
                    return a,b,z(a,b)
                m.patch(len(rim)-1,7,surface,lambda u,v:1 if v>.86 else 7 if v<.16 else (2 if (int(u*17)%4 or v>.58) else 3))
                veins=[rim[i] for i in [2,3,5,7,8,9,10,12,14,15,16]]
                for j,(x,y) in enumerate(veins):
                    ctrl=(.117+.4*(x-.25),.039+.42*(y-.05))
                    m.ribbon([root,ctrl,((ctrl[0]+x)*.5,(ctrl[1]+y)*.5+.007),(x,y)],z,lambda h:.0027-.0016*h,1 if j%3 else 3)
                for j in range(7):
                    x,y=rim[8+j];m.dot(x-.028,y+.003,z,.005+.003*sin(pi*j/6),4,8)
                m.ribbon(rim[:7],z,.0053,4)
            else:
                left=[(.025,.002),(.02,-.056),(.061,-.165),(.087,-.20),(.122,-.224),(.155,-.241),(.178,-.279),(.177,-.32),(.165,-.376),(.149,-.417)]
                right=[(.028,.018),(.259,-.008),(.362,-.047),(.341,-.113),(.297,-.189),(.255,-.226),(.226,-.288),(.213,-.35),(.186,-.397),(.151,-.421)]
                def lower(u,v):
                    x,y=lerp(left,1-v);a,b=lerp(right,1-v);x+=(a-x)*u;y+=(b-y)*u
                    return x,y,z(x,y)
                m.patch(9,15,lower,lambda u,v:1 if u<.12 or u>.86 else (3 if v<.4 else 2))
                for j in range(5):
                    m.ribbon([(.034,-.041),(.085+j*.024,-.091),lerp(right,.26+j*.065)],z,.0018,1)
                m.ribbon(right,z,.0027,4)
                m.ribbon(left,z,.0026,3)
                m.ribbon([(.242,-.183),(.211,-.236),(.196,-.29),(.193,-.336),(.171,-.394)],z,.0026,5)
            m.ribbon(rim[:12] if fore else rim[2:10],z,.002,3)
            a,b=spot
            for j,(r,tag) in enumerate([(.047,3),(.043,0),(.034,6),(.027,0),(.012,4)]):
                m.dot(a,b,z,r,tag,21,.004+.0012*j,.76)
            m.dot(a+.007,b+.004,z,.007,5,11,.010)
            o=m.finish()
            animate(o,'rotation_euler',1,lambda t:-s*(.18+.89*sin(f(t)+(.17 if fore else -.28))+.105*sin(2*f(t)-.5)))
            animate(o,'rotation_euler',2,lambda t:s*.068*cos(f(t)+(.15 if fore else -.2)))

def waves(o,fn,phase,cycles):
    """Two orthogonal shape keys propagate a continuous wave without per-vertex drivers."""
    rest=o.shape_key_add(name='Undisturbed')
    for j in (0,1):
        k=o.shape_key_add(name=('Crest','Wake')[j])
        k.slider_min=-1.;k.slider_max=1.
        for p,base in zip(k.data,rest.data):
            p.co=base.co+V(fn(*base.co,j*pi*.5))
        animate(k.id_data,k.path_from_id('value'),0,lambda t:sin(cycles*TAU*t+phase+j*pi*.5))

def ray(col,mats,phase):
    period=9
    m=Mesh(col,mats,'Hood')
    m.loft([(-.212,0,-.01,.005,.005),(-.156,0,-.01,.043,.021),(-.084,0,-.004,.074,.032),
            (.007,0,.001,.101,.048),(.101,0,.006,.098,.05),(.15,0,.006,.071,.039),
            (.167,0,.003,.048,.018),(.169,0,.002,.002,.001)],14,[1,1,2,1,1,4,0])
    for s in (1,-1):
        m.loft([(.116,s*.061,0,.026,.024),(.162,s*.073,-.008,.022,.021),(.197,s*.066,-.021,.016,.019),
                (.219,s*.048,-.029,.012,.013),(.236,s*.037,-.025,.002,.002)],8,[2,3,4,2])
        m.loft([(.086,s*.088,.017,.003,.002),(.102,s*.09,.018,.015,.011),(.116,s*.085,.015,.002,.002)],8,0)
        m.loft([(.102,s*.1,.019,.004,.004),(.109,s*.1,.019,.005,.005),(.114,s*.1,.018,.002,.002)],6,5)
        for j in range(5):
            y=.092-j*.021
            m.filament([(s*.026,y,-.041),(s*.048,y-.006,-.037),(s*.066,y-.011,-.031)],.0018,4,3)
    o=m.finish()
    animate(o,'rotation_euler',0,lambda t:.048*sin(period*TAU*t+phase-.32))
    m=Mesh(col,mats,'Whip')
    pts=[(.017*sin(i*.4),-.138-.387*i/22,-.008-.02*sin(i*.24)) for i in range(23)]
    m.filament(pts,[.011*(1-i/22)**2+.0016 for i in range(23)],3,6)
    m.filament(pts[18:],[.003,.005,.005,.003,.0004],5,6)
    o=m.finish()
    def tail(x,y,z,a):
        h=max(0,(-y-.138)/.387)
        return .095*h*h*sin(a-h*5),0,.043*h*sin(a-h*4+.93)
    waves(o,tail,phase,period)
    for s in (1,-1):
        m=Mesh(col,mats,'Fin'+('.R' if s==1 else '.L'),s)
        def z(x,y):return .026*sin(8*x)+.13*y-.29*y*y
        contour=[(.039,-.169,.144),(.088,-.138,.132),(.152,-.103,.122),(.218,-.086,.108),
                 (.282,-.074,.083),(.342,-.069,.054),(.406,-.064,.021),(.451,-.064,-.016),
                 (.498,-.077,-.073)]
        def fin(u,v):
            x,b,f=lerp(contour,u);y=b+v*(f-b)
            return x,y,z(x,y)
        m.patch(24,11,fin,lambda u,v:4 if v>.925 else 1 if v<.105 else 7 if u>.82 or .67<v<.79 else 6 if v<.25 else 1)
        for j,k in enumerate((.09,.23,.52,.831,.95)):
            m.ribbon([fin(h/13,k)[:2] for h in range(14)],z,.0027 if j in (0,4) else .0017,3 if j%2==0 else 2)
        for j in range(21):
            u=.08+.70*(j/21)
            v=.54+.12*sin(8.1*u)+.09*sin(j*5.)
            x,y,_=fin(u,v);r=.003+.003*(.5+.5*sin(3.147*j))
            m.dot(x,y,z,r,4 if j%3 else 5,7,.004)
            if j%3==0:m.dot(x,y-.028,z,.003,3,6,.004)
        o=m.finish()
        def sweep(x,y,z,a):
            h=max(0.,(abs(x)-.046)/.46)
            return 0,.015*h*h*sin(a-h*2.3),.195*h**1.33*sin(a-h*2.1+y*3.8)
        waves(o,sweep,phase,period)

def swift(col,mats,phase):
    def fl(t):return 25*TAU*t+phase
    m=Mesh(col,mats,'Keel')
    m.loft([(-.216,0,.005,.003,.004),(-.161,0,.007,.022,.02),(-.115,0,.009,.031,.033),
            (-.021,0,.007,.047,.046),(.034,0,.006,.053,.053),(.102,0,.01,.046,.047),
            (.144,0,.017,.033,.031),(.161,0,.02,.022,.019),(.181,0,.02,.002,.002)],12,[1,1,6,1,7,4,1,0])
    for s in (-1,1):
        m.loft([(.104,s*.037,.021,.005,.005),(.121,s*.037,.023,.009,.009),(.132,s*.032,.02,.002,.002)],7,0)
        m.filament([(s*.037,.14,.024),(s*.047,.121,.028),(s*.046,.089,.032)],.0029,5)
    o=m.finish()
    animate(o,'rotation_euler',0,lambda t:.055*cos(fl(t)-.2))
    for s in (-1,1):
        m=Mesh(col,mats,'Fork'+('.R' if s==1 else '.L'),s)
        for j in range(5):
            x=.118-j*.024;y=-.329+.029*j
            def feather(u,v):
                h=u;w=.016*(.04+sin(pi*h)**.53)
                return .012+x*h+w*(v-.5)*2,-.106+(y+.106)*h,.009-.019*h-.002*j+.006*sin(pi*h)
            m.patch(9,3,feather,3 if j==0 else 1 if j%2 else 7)
        o=m.finish()
        animate(o,'rotation_euler',2,lambda t:s*.09*sin(fl(t)-.84))
        animate(o,'rotation_euler',0,lambda t:.123*cos(fl(t)-.34))
        m=Mesh(col,mats,'Sickle'+('.R' if s==1 else '.L'),s)
        air=[(.022,-.092,.103),(.086,-.065,.113),(.155,-.046,.127),(.227,-.018,.121),
             (.285,-.016,.088),(.345,-.041,.041),(.421,-.135,-.062),(.498,-.184,-.182)]
        def z(x,y):return .024*sin(7*x)+.145*y+.01
        def wing(u,v):
            x,b,f=lerp(air,u);y=b+(f-b)*v
            return x,y,z(x,y)
        m.patch(21,7,wing,lambda u,v:4 if v>.88 else 2 if v>.69 else 1 if v<.26 else 7)
        for i in range(13):
            h=i/12
            x=.474-.412*h
            y=-.182+.12*sin(pi*h)-.015*h
            tip=V((x,y,0))
            p=V(wing(.84-.76*h,.47));p.z=0
            n=(tip-p).cross(V((0,0,1))).normalized()
            def blade(u,v):
                w=.026*(.03+.97*sin(u*pi)**.54)*(.76+.31*h)
                x,y,_=p.lerp(tip,u)+n*((2*v-1)*w+.011*sin(u*pi))
                return x,y,z(x,y)-.006*u-.001*i+.004*sin(pi*v)
            m.patch(10,3,blade,lambda u,v:3 if v<.22 else 1 if i%2 else 6)
        for i,k in enumerate((.19,.54,.835)):
            pts=[wing(j/16,k)[:2] for j in range(17)]
            m.ribbon(pts,z,.0033 if i==2 else .0018,5 if i==2 else 3)
        o=m.finish()
        animate(o,'rotation_euler',1,lambda t:-s*(.12+.65*sin(fl(t))))
        animate(o,'rotation_euler',2,lambda t:s*.12*cos(fl(t)-.65))
        def bend(x,y,z,a):
            h=max(0.,(abs(x)-.17)/.33)
            return 0.,0.,-.107*h*h*sin(a+1.17)
        waves(o,bend,phase,25)

def make(kind,phase=0):
    """Build an unlinked collection. Instance it via an Empty on the stage."""
    func={'silkmoth':moon_moth,'manta':ray,'swift':swift}[kind]
    col=bpy.data.collections.new('Wild • '+kind)
    col['phase_radians']=float(phase)
    func(col,palette(),float(phase))
    # Horizontal envelope respects the one-unit stage even under maximal yaw.
    size={'silkmoth':.965,'swift':.953,'manta':.99}[kind]
    for o in col.objects:o.scale=(size,)*3
    return col
