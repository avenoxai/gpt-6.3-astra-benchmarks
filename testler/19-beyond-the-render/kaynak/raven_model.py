"""Corvus. Native armature skinned in anatomical space. All custom textures are
procedural and self-contained, including vane/rachis ribbing and keratin grooves.
No Alembic files, auto-run scripts, app handlers or external dependencies.
"""
from math import sin,cos,pi,sqrt,exp,radians
from random import Random
from collections import defaultdict
from array import array
import bpy
from mathutils import Vector as V, Quaternion as Q, Matrix
from raven_motion import BONES, MARKERS, motion, ss, ramp, bell, mirror, live_time, EYE
from time import perf_counter
R=Random(70218)
U=R.uniform
Z=V((0,0,1))
Y=V((0,1,0))
X=V((1,0,0))
sides=[('R',1),('L',-1)]
def node(tree,typ,x,y=0,inputs=None):
    n=tree.nodes.new('ShaderNode'+typ)
    n.location=(x,y)
    for name,value in (inputs or {}).items():
        if hasattr(value,'is_output'): tree.links.new(value,n.inputs[name])
        else: n.inputs[name].default_value=value
    return n

def material(name, rgb, rough=.4, metallic=0, sheen=0, coat=0, spec=.36, emit=0, noise=0, barb=0):
    m=bpy.data.materials.new('RV • '+name)
    m.use_nodes=True
    m.diffuse_color=(*rgb,1.)
    nt=m.node_tree
    nt.nodes.clear()
    c=(*rgb,1.)
    def n(*a,**k): return node(nt,*a,**k)
    bs=n('BsdfPrincipled',660,240,{'Base Color':c, 'Roughness':rough,'Metallic':metallic,'Coat Weight':coat,'Coat Roughness':.18,
                   'Specular IOR Level':spec, 'Sheen Weight':sheen,'Sheen Roughness':.36,
                   'Emission Color':c,'Emission Strength':emit})
    out=n('OutputMaterial',1010,260,{'Surface':bs.outputs[0]})
    def op(x,y,k,a,b=None):
        v=n('Math',x,y,{0:a})
        v.operation=k
        if b!=None:
            if hasattr(b,'is_output'):nt.links.new(b,v.inputs[1])
            else:v.inputs[1].default_value=b
        return v.outputs[0]
    if noise or barb:
        tc=n('TexCoord',-1880,350)
        n1=n('TexNoise',-1460,590,{'Vector':tc.outputs['Object'],'Scale':noise or 72,'Detail':2.,'Roughness':.63})
        height=n1.outputs['Fac']
        if barb:
            # feather UV = signed distance to rachis, longitudinal parameter
            uv=n('SeparateXYZ',-1660,50,{0:tc.outputs['UV']})
            a=op(-1470,30,'ABSOLUTE',uv.outputs['X'])
            b=op(-1270,-100,'MULTIPLY',a,.12)
            g=op(-1050,50,'SUBTRACT',uv.outputs['Y'],b)
            j=op(-1050,380,'MULTIPLY',height,.047)
            d=op(-850,60,'ADD',g,j)
            freq=op(-665,80,'MULTIPLY',d,barb*2*pi)
            waves=op(-485,80,'SINE',freq)
            ridges=op(-285,0,'MULTIPLY',waves,.22)
            height=op(-85,70,'ADD',ridges,height)
            bs.inputs['Anisotropic'].default_value=.47
            bs.inputs['Anisotropic Rotation'].default_value=.25
            tangent=n('Tangent',415,-450)
            tangent.direction_type='UV_MAP'
            nt.links.new(tangent.outputs[0],bs.inputs['Tangent'])
        bump=n('Bump',370,10,{'Height':height,'Distance':.00013 if barb else .000145,'Strength':.36 if barb else .51})
        nt.links.new(bump.outputs[0],bs.inputs['Normal'])
        rampnode=n('ValToRGB',170,540,{'Fac':height})
        rampnode.color_ramp.elements[0].color=tuple(v*.40 for v in rgb)+(1.,)
        rampnode.color_ramp.elements[1].color=tuple(v*1.62 for v in rgb)+(1.,)
        nt.links.new(rampnode.outputs['Color'],bs.inputs['Base Color'])
        if barb or name.startswith('Underplumage'):
            facing=n('LayerWeight',440,-630,{'Blend':.50})
            factor=n('ValToRGB',680,-495,{'Fac':facing.outputs['Facing']})
            factor.color_ramp.elements[0].position=.31
            factor.color_ramp.elements[0].color=(.0,.0,.0,1.)
            factor.color_ramp.elements[1].position=.87
            factor.color_ramp.elements[1].color=(.85,.85,.85,1.)
            matte=n('BsdfDiffuse',890,-285,{'Color':rampnode.outputs['Color'],'Roughness':.72,'Normal':bump.outputs[0]})
            mixed=n('MixShader',1170,125,{0:factor.outputs[0],1:bs.outputs[0],2:matte.outputs[0]})
            nt.links.new(mixed.outputs[0],out.inputs[0]);out.location.x=1400

    return m

def palette():
    return {
      'flight':material('Obsidian | primary vanes',(.008,.012,.018),.431,.09,.013,.012,.17,barb=125),
      'ink':material('Petrol | flight coverts',(.008,.013,.018),.453,.08,.014,.008,.18,barb=79),
      'ebony':material('Midnight | velvet',(.005,.008,.014),.50,.055,.014,0,.15,barb=47),
      'hackle':material('Hackle | violet glints',(.009,.011,.019),.454,.085,.016,.015,.193,barb=49),
      'down':material('Underplumage',(.004,.006,.008),.63,.03,.007,0,.085,noise=760),
      'spine':material('Rachis | slate',(.013,.019,.024),.39,.11,.007,.016,.158),
      'bill':material('Rhamphotheca | graphite',(.011,.014,.020),.324,.063,0,.081,.28,noise=510),
      'billface':material('Culmen | blue stone',(.014,.018,.023),.382,.045,0,.019,.20,noise=500),
      'gape':material('Commissure | oxblood',(.027,.007,.008),.48,.06,0,.012),
      'recess':material('Recess | occlusion',(.001,.00065,.00055),.58,0,0,0,.14),
      'skin':material('Slate | tarsus',(.012,.013,.018),.53,.055,0,.01,.18,noise=620),
      'pupil':material('Cornea | night glass',(.0012,.002,.003),.081,.11,0,.52,.41),
      'iris':material('Iris | smoked umber',(.055,.029,.0145),.14,.09,0,.55,.45),
      'irisdark':material('Iris | limbal band',(.019,.013,.008),.13,.06,0,.50,.41),
      'irisfine':material('Iris | fibres',(.102,.062,.029),.145,.08,0,.47,.47),
      'glint':material('Cornea | sky catchlight',(.49,.76,1.),.065,.14,0,.60,.47,1.56),
      'bead':material('Rain | pearled barb',(.007,.015,.024),.086,.36,0,.63,.52),
    }

def create_obj(name,data=None,parent=None):
    o=bpy.data.objects.new('RV.'+name,data)
    group.objects.link(o)
    if parent is not None:o.parent=parent
    return o

def weight(a,b,x):
    if x<=.005:return a
    if x>=.995:return b
    return (a,b,round(x*50)/50)

def vertebra(p):
    return weight('sternum','skull',ramp(p[1],.111,.218))

def wing_w(p):
    x=abs(p[0])
    k='.'+('R' if p[0]>=0 else 'L')
    if x<.106:return weight('sternum','humerus'+k,ramp(x,.031,.103))
    if x<.263:return weight('humerus'+k,'ulna'+k,ramp(x,.114,.263))
    if x<.413:return weight('ulna'+k,'carpus'+k,ramp(x,.27,.409))
    return weight('carpus'+k,'remiges'+k,ramp(x,.42,.56))

class Skin:
    def __init__(self,name,skin='sternum'):
        self.name=name
        self.skin=skin
        self.vertices=[]
        self.uv=[]
        self.faces=[]
        self.tags=[]
        self.weights=defaultdict(list)
        self.slots={}
    def vertex(self,p,u=0,v=0):
        i=len(self.vertices)
        self.vertices.append(tuple(p))
        self.uv.append((u,v))
        w=self.skin(p) if callable(self.skin) else self.skin
        self.weights[w].append(i)
        return i
    def face(self,ind,tag):
        self.faces.append(ind)
        self.tags.append(self.slots.setdefault(tag,len(self.slots)))
    def strip(self,a,b,tag,closed=True,flip=False):
        for j in range(0 if closed else 1,len(a)):
            q=(a[j-1],a[j],b[j],b[j-1])
            self.face(q[::-1] if flip else q,tag)
    def finish(self):
        me=bpy.data.meshes.new('RV.'+self.name)
        me.from_pydata(self.vertices,[],self.faces,shade_flat=False)
        for name in self.slots:me.materials.append(mats[name])
        me.polygons.foreach_set('material_index',array('i',self.tags))
        if any(tag in self.slots for tag in ('ink','ebony','hackle','flight','iris')):
            import numpy as np
            idx=np.empty(len(me.loops),dtype=np.int32)
            me.loops.foreach_get('vertex_index',idx)
            uv=np.asarray(self.uv,dtype=np.float32)[idx]
            me.uv_layers.new(name='Vanes').data.foreach_set('uv',uv.ravel())
        me.update()
        o=create_obj(self.name,me,rig)
        vg={}
        for w,indices in self.weights.items():
            names=[(w,1)] if isinstance(w,str) else [(w[0],1-w[2]),(w[1],w[2])]
            for k,val in names:
                if k not in vg:vg[k]=o.vertex_groups.new(name=k)
                vg[k].add(indices,val,'REPLACE')
        mod=o.modifiers.new('Tendon • armature deformation','ARMATURE')
        mod.object=rig
        mod.use_deform_preserve_volume=True
        return o

def tube(m,pts,rs,tag,n=7):
    if isinstance(rs,(int,float)):rs=[rs]*len(pts)
    pts=list(map(V,pts))
    axis=None
    old=None
    for i,(p,r) in enumerate(zip(pts,rs)):
        f=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        if axis is None:axis=Z if abs(f.z)<.93 else Y
        axis=(axis-f*axis.dot(f)).normalized()
        h=f.cross(axis)
        row=[m.vertex(p+r*(axis*cos(j*2*pi/n)+h*sin(j*2*pi/n)),j/n,i/(len(pts)-1)) for j in range(n)]
        if old is not None:m.strip(old,row,tag)
        else:m.face(row[::-1],tag)
        old=row
    m.face(old,tag)

def oval(m,c,r,tag,n=14,rings=8,mat=None):
    c=V(c); old=None
    if isinstance(r,(int,float)):r=(r,r,r)
    for i in range(rings+1):
        t=(i+.018)/(rings+.036)*pi-pi*.5
        row=[]
        for j in range(n):
            a=2*pi*j/n
            v=V((r[0]*cos(a)*cos(t),r[1]*sin(a)*cos(t),r[2]*sin(t)))
            row.append(m.vertex(c+(mat@v if mat is not None else v),j/n,i/rings))
        if old is not None:m.strip(old,row,tag)
        old=row

def vane(m,p,q,w,normal,tag='flight',n=11,bend=0.,lift=0.,asym=0.,strut=False,split=0,kind='long',shell=None):
    p,q,normal=V(p),V(q),V(normal)
    d=(q-p).normalized()
    lat=d.cross(normal).normalized()
    norm=lat.cross(d).normalized()
    shape=(-1,-.7,-.27,0,.27,.7,1) if n>=9 else (-1,-.48,0,.48,1) if n>4 else (-1,0,1)
    shaft=[]; widths=[]
    old=None
    notches={R.randint(n//2,n-1):(R.choice((-1,1)),U(.08,.29)) for _ in range(split)}
    for i in range(n+1):
        t=i/n
        if kind=='long':b=(.22+.78*sin(pi*t**1.10)**.42)*(1.0-.08*t)
        elif kind=='round':b=.13+.87*sin(pi*t**1.18)**.37
        else:b=.02+.98*sin(pi*t**.84)**.76
        if kind=='finger':b=(.23+.77*sin(pi*t)**.38)*(1-.54*ramp(t,.45,.81))
        if i==n:b=.012
        c=p.lerp(q,t)+lat*(bend*sin(t*pi))+norm*lift*sin(t*pi)
        camber=w*(.042+.034*t)*b
        row=[]
        for z in shape:
            k=z*(1+asym*z)
            if i in notches and (notches[i][0]*z)>.98:k*=1-notches[i][1]
            k*=1+U(-.014,.014)
            point=c+lat*k*w*b+norm*(camber*(1-z*z)+w*.013*(1-abs(z))**3*b)
            if shell is not None:
                x=abs(point.x)
                aft,front,mid,depth=sample(AIR,x)
                proj=(front-point.y)/(front-aft)
                if 0.<proj<1.:
                    surface=air(x,proj,1,shell,.0015+.0009*(1-z*z)*t)
                    point.z=shell*max(surface.z*shell,point.z*shell)
            row.append(m.vertex(point,z,t))
            if strut and z==0:
                shaft.append(point+norm*w*.005)
                widths.append(w*(.028*(1-t)**1.14+.002))
        if old is not None:m.strip(old,row,tag,False)
        old=row
    if strut:tube(m,shaft,widths,'spine',5)

def sample(seq,x):
    if x<=seq[0][0]:return seq[0][1:]
    for i,(a,b) in enumerate(zip(seq,seq[1:])):
        if x<=b[0]:
            t=(x-a[0])/(b[0]-a[0])
            z=seq[max(0,i-1)]; c=seq[min(len(seq)-1,i+2)]
            h=b[0]-a[0]
            return tuple((2*t**3-3*t*t+1)*a[j]+(t**3-2*t*t+t)*h*(b[j]-z[j])/(b[0]-z[0])+(-2*t**3+3*t*t)*b[j]+(t**3-t*t)*h*(c[j]-a[j])/(c[0]-a[0]) for j in range(1,len(a)))
    return seq[-1][1:]

# y, radius x, dorsal, ventral. Coverage tapered at the bill and rump.
TOR=[(-.242,.003,-.003,-.009),(-.205,.029,.016,-.023),(-.170,.039,.033,-.029),
     (-.125,.053,.050,-.042),(-.068,.068,.064,-.067),(0,.077,.078,-.081),
     (.048,.079,.085,-.074),(.103,.072,.090,-.056),(.137,.065,.098,-.038),
     (.158,.062,.108,-.022),(.186,.061,.125,-.003),(.210,.059,.135,.010),
     (.235,.053,.138,.025),(.256,.045,.130,.036),(.272,.034,.116,.045),
     (.286,.018,.098,.058),(.291,.003,.081,.070)]
def bodyp(y,a,h=0):
    w,d,v=sample(TOR,y); z=(d+v)*.5; r=(d-v)*.5
    return V(((w+h)*sin(a),y,z+(r+h)*cos(a)))
def body():
    m=Skin('01 • mantle / sculpt',vertebra)
    old=None
    for i in range(97):
        y=-.242+.533*i/96
        row=[m.vertex(bodyp(y,j*2*pi/52)) for j in range(52)]
        if old:m.strip(old,row,'down')
        old=row
    m.finish()
    m=Skin('02 • scapulars / throat streamers',vertebra)
    for i in range(43):
        y=-.159+.425*(1-(1-i/43)**1.52)
        size=1-.57*ramp(y,.128,.238)
        radius=(sample(TOR,y)[0]+(sample(TOR,y)[1]-sample(TOR,y)[2])*.5)*.5
        n=round(2*pi*radius/(.0093*size))
        for j in range(n):
            a=2*pi*(j+U(-.16,.16)+.5*(i%2))/n
            f=y+U(-.006,.006)*size
            if .225<f<.285 and abs(cos(a)-.236)<.34:continue
            shag=.076<f<.242 and cos(a)<-.26
            long=U(.032,.051)*size*(1.9 if shag else 1.)
            width=U(.0063,.0098)*size
            y2=max(-.236,f-long)
            st=bodyp(f,a,-.0017*size)
            en=bodyp(y2,a+U(-.05,.05),size*(U(.003,.006) if not shag else U(.018,.042)))
            normal=V((sin(a),0,cos(a)))
            tag=R.choice(('hackle','ink','ebony','ebony','ebony'))
            vane(m,st,en,width,normal,tag,5 if shag else 4,bend=U(-.002,.002)*size,lift=.0022*size,
                 kind='point')
    m.finish()
    # Very fine brow/forehead contour and tapered nasal bristles extending over the culmen.
    m=Skin('03 • crown / vibrissae',vertebra)
    for i in range(2600):
        y=U(.17,.28); a=U(-pi,pi)
        if .225<y<.274 and abs(cos(a)-.222)<.284:continue
        length=U(.005,.014)
        st=bodyp(y,a,.0014)
        en=bodyp(y-length,a+U(-.04,.04),U(.0021,.0046))
        vane(m,st,en,U(.00027,.00096),(sin(a),0,cos(a)),R.choice(('down','hackle','ebony','ebony')),3,kind='point')
    for i in range(110):
        a=U(-1.2,1.2)
        y=U(.263,.279)
        p=bodyp(y,a,.0002)
        q=V((.019*sin(a), U(.291,.315),.081+.022*cos(a)+U(-.002,.002)))
        vane(m,p,q,U(.0006,.0017),(sin(a),0,cos(a)),'ebony',4,lift=.001,kind='point')
    # Fine loral and cheek fans, following the taper from the bill to the orbit.
    for side,s in sides:
        for i in range(320):
            y=U(.258,.286)
            a=s*U(1.11,2.02)
            y2=max(.2565,y-U(.006,.017))
            if y2>=y-.001:continue
            st=bodyp(y,a,.00055)
            en=bodyp(y2,a+U(-.06,.06),U(.0018,.0044))
            vane(m,st,en,U(.00027,.00125),(sin(a),0,cos(a)),R.choice(('ebony','hackle','down')),4,lift=.00085,kind='point')
        for i in range(190):
            a=s*U(1.01,1.95)
            st=bodyp(U(.221,.228),a,.0009)
            en=bodyp(U(.199,.217),a+U(-.11,.12),U(.0016,.0043))
            vane(m,st,en,U(.0004,.0016),(sin(a),0,cos(a)),R.choice(('ebony','hackle','down')),4,lift=.0014,kind='point')
    m.finish()
    # Glints are sparse and embedded, never floating spheres on the silhouette.
    m=Skin('04 • beaded rain',vertebra)
    for i in range(187):
        y=U(-.10,.265); a=U(-1.24,1.24)
        r=.00033+.00088*R.random()**3
        p=bodyp(y,a,.0030 if y<.139 else .0020)
        oval(m,p,(r,1.4*r,r*.76),'bead',6,4)
    m.finish()

BILL=[(.243,.034,.086,.056,.039),(.263,.030,.105,.061,.042),(.284,.025,.104,.065,.045),
      (.303,.020,.100,.067,.049),(.326,.014,.093,.068,.052),(.346,.008,.082,.066,.057),
      (.355,.005,.073,.063,.060),(.358,.0037,.069,.059,.0555),(.361,.0023,.063,.054,.052),(.3629,.00018,.051,.050,.049)]
def beak():
    for upper in (True,False):
        m=Skin('05 • maxilla' if upper else '06 • mandible','skull' if upper else 'jaw')
        old=None
        for i in range(85):
            y=.246+(.1169 if upper else .110)*(1-(1-i/84)**1.72)
            w,d,g,b=sample(BILL,y)
            row=[]
            for j in range(38):
                a=2*pi*j/38
                ca=cos(a); sa=sin(a)
                if upper:
                    z=g+(d-g)*max(0,ca)**1.27+.0011*min(ca,0)
                    x=sa*w*(1-.28*max(0,ca))
                else:
                    z=g-.0015+.00055*max(ca,0)+(g-b-.0015)*min(ca,0)
                    x=sa*w*.94
                row.append(m.vertex((x,y,z)))
            if old:
                for j in range(38):
                    v=cos((j-.5)*2*pi/38)
                    tag='bill' if upper else 'billface'
                    if (upper and v<0) or (not upper and v>0):tag='gape'
                    m.face((old[j-1],old[j],row[j],row[j-1]),tag)
            else:m.face(row,'bill')
            old=row
        m.face(old[::-1],'bill')
        if upper:
            for side,s in sides:
                # Small elliptical nares under displaced bristles.
                p=V((s*.0184,.291,.087))
                orient=Q((0,1,0),radians(s*59))@Q((1,0,0),radians(4))
                oval(m,p,(.0033,.0073,.00084),'recess',20,8,orient)
                arc=[p+orient@V((.0035*cos(a*pi/12),.0074*sin(a*pi/12),.0005)) for a in range(25)]
                tube(m,arc,.00029,'billface',6)
                pts=[]
                for j in range(17):
                    y=.266+.088*j/16
                    w,d,g,b=sample(BILL,y)
                    pts.append((s*w,y,g+.0005))
                tube(m,pts,[.0008*(1-.88*j/16) for j in range(17)],'skin',5)
                for i in range(10):
                    y=U(.291,.34)
                    w,d,g,b=sample(BILL,y)
                    a=U(.26,.97)
                    rad=U(.00025,.00069)
                    p=V((s*w*sin(a)*(1-.28*cos(a)),y,g+(d-g)*cos(a)**1.27))
                    oval(m,p,(rad,rad*1.55,rad*.8),'bead',10,6)
        else:
            oval(m,(0,.289,.0611),(.010,.035,.0033),'gape',22,12)
        m.finish()


def iris_shader(m):
    tr=m.node_tree
    bs=next(n for n in tr.nodes if n.type=='BSDF_PRINCIPLED')
    def n(*args,**kw):return node(tr,*args,**kw)
    def op(x,y,kind,a,b):
        k=n('Math',x,y,{0:a,1:b});k.operation=kind
        return k.outputs[0]
    uv=n('TexCoord',-1750,270)
    sep=n('SeparateXYZ',-1540,220,{0:uv.outputs['UV']})
    y=op(-1340,70,'MULTIPLY',sep.outputs[1],.027)
    vec=n('CombineXYZ',-1140,230,{0:sep.outputs[0],1:y})
    silk=n('TexNoise',-930,240,{'Vector':vec.outputs[0],'Scale':151.,'Detail':3.,'Roughness':.67,'Distortion':.43})
    cloud=n('TexNoise',-933,-100,{'Vector':uv.outputs['UV'],'Scale':18.,'Detail':2.,'Roughness':.53})
    angle=op(-693,310,'MULTIPLY',silk.outputs[0],.79)
    edge=op(-695,85,'MULTIPLY',cloud.outputs[0],.21)
    combined=op(-496,322,'ADD',angle,edge)
    ir=n('ValToRGB',-292,440,{'Fac':combined})
    ir.color_ramp.elements[0].position=.27;ir.color_ramp.elements[0].color=(.005,.003,.002,1)
    ir.color_ramp.elements[1].position=.73;ir.color_ramp.elements[1].color=(.158,.085,.026,1)
    e=ir.color_ramp.elements.new(.51);e.color=(.039,.020,.008,1)
    limb=n('ValToRGB',-413,-120,{'Fac':sep.outputs[1]})
    limb.color_ramp.elements[0].position=.59
    limb.color_ramp.elements[1].position=.69
    for a,b in [(.83,.86),(.97,.08),(1.,0)]:
        e=limb.color_ramp.elements.new(a);e.color=(b,b,b,1)
    mix=n('MixRGB',156,401,{0:limb.outputs[0],1:(.0007,.0012,.002,1),2:ir.outputs[0]})
    tr.links.new(mix.outputs[0],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=.108
    bs.inputs['Coat Roughness'].default_value=.079

def eyes():
    iris_shader(mats["iris"])
    m=Skin('07 • eyes / limbal detail','skull')
    for side,s in sides:
        base=mirror(EYE,s)-V((.0086*s,.0025,.00065))
        n=V((s,.29,.07)).normalized()
        u=V((-.29,s,0.)).normalized()
        v=n.cross(u).normalized()
        # frame X radial; Y tangential; Z elevation.
        mat=Matrix((n,u,v)).transposed()
        oval(m,base,(.01135,.0121,.01125),'pupil',52,32,mat)
        def rim(a,r,off=0):
            return base+u*(r*cos(a))+v*(r*sin(a))+n*(.01159*sqrt(max(0,1-(r/.0121)**2))+off)
        row=None
        for k in range(17):
            r=.00845*(k+.007)/16
            new=[m.vertex(rim(2*pi*j/144,r,.00010),j/144,k/16) for j in range(145)]
            if row:
                for j in range(1,145):
                    m.face((row[j-1],new[j-1],new[j],row[j]),'iris')
            else:m.face(new,'pupil')
            row=new
        # Dorsal orbital shelf, orbital rings, wet caruncle.
        for k in range(3):
            arc=[];rs=[]
            for j in range(49):
                a=2*pi*j/48
                r=.01132+.00118*k
                p=base+u*(r*cos(a))+v*(r*.86*sin(a))+n*(.0068-.00082*k+.00024*sin(a)+.00022*sin(3*a+.48))
                arc.append(p)
                rs.append((.00046 if k==0 else .00093)*(.98+.13*sin(a)+.076*sin(7*a)))
            tube(m,arc,rs,('billface','skin','down')[k],9)
        oval(m,rim(2.04,.005,.00018),(.00024,.00068,.00048),'glint',10,6,mat)
        oval(m,rim(2.41,.00445,.00023),.00015,'glint',8,5)
        for i in range(156):
            a=i/156*2*pi
            center=u*cos(a)+v*sin(a)
            p=base+u*(.0121*cos(a))+v*(.01065*sin(a))+n*(.0053+.0004*sin(a))
            q=p+center*U(.003,.008)-Y*U(.0004,.002)+n*U(-.001,.001)
            vane(m,p,q,U(.0004,.00115),n,R.choice(('down','ebony','hackle')),4,lift=.0005,kind='point')
        # Membrane shutter: arc rotating over the cornea. Closed shape is a cap
        # matching the frontal corneal curvature, animated by native shape keys.
        lid=Skin('08 • nictitating veil.'+side,'skull')
        closed=[]; old=None
        for j in range(15):
            row=[]
            for l in range(21):
                a=(l/20-.5)*pi
                b=pi/2-j/14*.038
                phi=pi/2-j/14*pi
                def cap(c):
                    return base+u*(.0127*sin(a))+v*(.01265*cos(a)*sin(c))+n*(.01237*cos(a)*cos(c))
                row.append(lid.vertex(cap(b)))
                closed.append(cap(phi))
            if old:lid.strip(old,row,'billface',False)
            old=row
        ob=lid.finish()
        ob.shape_key_add(name='Rest')
        key=ob.shape_key_add(name='Blink')
        for p,co in zip(key.data,closed):p.co=co
        for t in (1.32,3.72,7.57,11.51,14.49,19.68,23.04,29.6,32.53,35.6,38.6,40.43,43.56,47.93,51.72,55.86,59.02):
            for dt,z in ((-2,0),(0,1),(1,.87),(3,0)):
                key.value=z
                key.keyframe_insert('value',frame=round(t*24)+1+dt)
    m.finish()
# airfoil stations x, aft, front, midline, half depth
AIR=[(.018,-.138,.144,.029,.034),(.065,-.143,.131,.041,.032),(.133,-.129,.115,.049,.028),
     (.22,-.102,.116,.051,.024),(.32,-.079,.137,.052,.019),(.39,-.050,.134,.051,.016),
     (.457,-.018,.125,.045,.009),(.521,.043,.114,.041,.004),(.542,.082,.096,.041,.0006)]
def air(x,t,s,k,h=0):
    b,f,z,r=sample(AIR,x)
    return V((s*x,f+(b-f)*t,z+r*(k*max(0,4*t*(1-t))**.58-.59*t*t)+k*h))
def wing(side,s):
    m=Skin('10 • patagium.'+side,wing_w)
    old=None
    for i in range(49):
        x=.018+.524*i/48
        row=[]
        for j in range(36):
            a=2*pi*j/36
            row.append(m.vertex(air(x,.5-.5*cos(a),s,1 if sin(a)>0 else -1)))
        if old:m.strip(old,row,'down',True,s==-1)
        old=row
    m.finish()
    m=Skin('11 • remiges.'+side,wing_w)
    prim=[(.513,.099,.672,.144,.026),(.505,.090,.739,.108,.031),(.493,.076,.776,.043,.034),
          (.477,.068,.768,-.026,.037),(.452,.057,.731,-.086,.038),(.435,.044,.670,-.133,.038),
          (.419,.042,.608,-.154,.037),(.399,.036,.551,-.176,.036),(.379,.030,.504,-.189,.036),
          (.359,.021,.459,-.20,.036)]
    for i,(x,y,x2,y2,w) in enumerate(prim):
        start=V((s*x,y,.039-.001*i))
        end=V((s*x2,y2,.021-.003*i+U(-.002,.002)))
        vane(m,start,end,w,Z,'flight',34,bend=-s*.016,lift=.0024,asym=.18*s,strut=True,split=3,kind='finger' if i<6 else 'long')
    for i in range(14):
        t=i/13
        start=V((s*(.35-.287*t),.05-.036*t,.034+.004*t))
        end=V((s*(.429-.352*t),-.207-.042*sin(pi*t)-.029*t,.002-.009*sin(pi*t)+.015*t))
        vane(m,start,end,U(.023,.027),Z,R.choice(('flight','flight','ink')),24,bend=.013*s,lift=.007,
             strut=True,split=2,kind='round')
    m.finish()
    m=Skin('12 • coverts.'+side,wing_w)
    for k in (1,-1):
        for tier,(n,l,w) in enumerate(((21,1.28,.026),(27,1.03,.022),(30,.79,.018),(37,.58,.015),(39,.4,.012),(45,.26,.011))):
            for j in range(n):
                x=.043+(.459+.008*sin(tier))*(j+.35*R.random())/n
                # Divide the innermost coverts from the more swept hand.
                t=ramp(x,.285,.512)
                d=.252*t+.092*(1-t)
                xend=x+d*(l*.33)+U(-.004,.004)
                start=air(x,max(.017,.34*l-.12),s,k,-.001)
                end=air(x,min(l,1),s,k,.0028)
                end.x=s*xend
                end.y+=U(-.008,.008)-(max(0,l-1)*.083)
                if l>.99:end.z+=k*.0007-.0038
                tag=R.choice(('ink','flight','ebony')) if tier<3 else R.choice(('ink','ebony','ebony','hackle'))
                vane(m,start,end,w*U(.86,1.08),Z*k,tag,10 if tier<3 else 6,bend=s*k*U(-.002,.006),
                     lift=.0059+max(0,l-1)*.008,asym=.09*k*s,kind='round',strut=tier==0,shell=k)
    for j in range(4):
        vane(m,(s*(.31+j*.014),.123,.06),(s*(.451+j*.009),.162-j*.011,.056),.012,Z,'flight',12,bend=.009*s,strut=True)
    m.finish()
    m=Skin('13 • leading edge rain.'+side,wing_w)
    for j in range(87):
        x=U(.074,.476); t=U(.05,.43)
        p=air(x,t,s,1,.0059)
        r=U(.0004,.0012)
        oval(m,p,(r,1.6*r,.74*r),'bead',6,4)
    m.finish()

def tail():
    m=Skin('14 • rectrices','fan')
    for side,s in sides:
        for i in range(6):
            t=i/5
            p=V((s*(.004+.029*t),-.13,.016-.011*t))
            q=V((s*(.011+.095*t),-.407+.091*t**1.49,-.014-.022*t))
            vane(m,p,q,.026-.002*t,Z,'flight',21,bend=-s*.006,lift=.012,asym=-.12*s,kind='round',split=3,strut=True)
        for k in (1,-1):
            for j in range(8):
                t=j/7
                p=V((s*(.001+.037*t),-.136,.024*k-.008*t))
                q=V((s*(.006+.062*t),-.286+.049*t,.019*k-.012*t))
                vane(m,p,q,.013,Z*k,'ink',10,bend=-s*.003,lift=.008,kind='round')
    m.finish()
def round_path(pts):
    x=list(map(V,pts))
    for k in range(2):
        x=[x[0]]+[v for a,b in zip(x,x[1:]) for v in (a.lerp(b,.25),a.lerp(b,.75))]+[x[-1]]
    return x

def feet():
    m=Skin('15 • tarsi / claw sheaths')
    for _,s in sides:
        oval(m,(s*.036,-.093,-.042),(.023,.05,.02),'down',18,12)
        arc=[(s*.038,-.089,-.051),(s*.038,-.12,-.052),(s*.033,-.15,-.049),(s*.029,-.182,-.043)]
        tube(m,arc,[.011,.009,.006,.0059],'skin',10)
        for j in range(10):
            p=V(arc[1]).lerp(V(arc[-1]),j*.10)
            oval(m,p,(.0081-.00014*j,.0041,.0079-.0002*j),'skin',9,5)
        for i in range(4):
            x=(i-1)*.007
            if i==3:
                p=[(s*.031,-.184,-.043),(s*.034,-.172,-.052),(s*.036,-.161,-.053)]
                q=[p[-1],(s*.038,-.155,-.051),(s*.038,-.154,-.047)]
            else:
                y=-.207-(i==1)*.009
                p=[(s*.029,-.182,-.043),(s*(.029+x),y+.01,-.043),(s*(.029+x),y,-.047),(s*(.029+x),y,-.054)]
                q=[p[-1],(s*(.029+x),y+.004,-.058),(s*(.028+x),y+.011,-.058),(s*(.028+x),y+.016,-.054)]
            tube(m,round_path(p),.003,'skin',9)
            q=round_path(q)
            tube(m,q,[.003*(1-i/(len(q)-1))+.00009 for i in range(len(q))],'bill')
    m.finish()

def skeleton(root):
    data=bpy.data.armatures.new('RV • Corvus skeleton')
    obj=create_obj('Tendons',data,root)
    data.display_type='OCTAHEDRAL'
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for name,(a,b,par) in BONES.items():
        bone=data.edit_bones.new(name)
        bone.head=a; bone.tail=b
        if par:bone.parent=data.edit_bones[par]
    bpy.ops.object.mode_set(mode='OBJECT')
    for tag,(bone,p) in MARKERS.items():
        o=create_obj(tag,None,obj)
        o.empty_display_type='PLAIN_AXES'
        o.empty_display_size=.009
        o.parent_type='BONE'
        o.parent_bone=bone
        b=data.bones[bone]
        o.matrix_basis=Matrix.Translation((0.,-b.length,0.))@b.matrix_local.inverted()@Matrix.Translation(p)
    return obj

def animate():
    """Bake rest-frame quaternions without application callbacks."""
    action=bpy.data.actions.new('RV • flight performance | 24 fps')
    slot=action.slots.new(rig.id_type,rig.name)
    bag=action.layers.new('Aerodynamic stroke').strips.new(type='KEYFRAME').channelbag(slot,ensure=True)
    basis={n:b.matrix_local.to_quaternion() for n,b in rig.data.bones.items()}
    frames=range(1,1442)
    curves={n:[array('f') for _ in range(4)] for n in BONES if n!='sternum'}
    for f in frames:
        rot=motion((f-1)/24.)
        for name,coords in curves.items():
            key=basis[name].inverted()@rot[name]@basis[name]
            for dst,val in zip(coords,key):dst.extend((f,val))
    for name,coords in curves.items():
        bone=rig.pose.bones[name]
        bone.rotation_mode='QUATERNION'
        for i,values in enumerate(coords):
            fc=bag.fcurves.new(data_path=bone.path_from_id('rotation_quaternion'),index=i)
            pts=fc.keyframe_points
            pts.add(len(frames))
            pts.foreach_set('co',values)
            for p in pts:p.interpolation='LINEAR'
            fc.update()
    adt=rig.animation_data_create(); adt.action=action; adt.action_slot=slot

def create():
    global rig,mats,group
    R.seed(70218)
    start=perf_counter()
    scene=bpy.context.scene
    group=bpy.data.collections.new('CORVUS • hero')
    scene.collection.children.link(group)
    root=create_obj('Corvus')
    root.empty_display_type='PLAIN_AXES'
    root.empty_display_size=.15
    root['Character']='Corvus | Beyond the Render'
    root['Timebase']='24 fps / 1 to 1440'
    root['Performance']='Grip f1009 • break f1069 • release f1134'
    rig=skeleton(root)
    mats=palette()
    body()
    beak()
    eyes()
    for side,s in sides:wing(side,s)
    tail()
    feet()
    animate()
    bpy.context.view_layer.update()
    print('[Corvus]',len(group.objects),'parts',sum(len(o.data.vertices) for o in group.objects if o.type=='MESH'),'vertices,',round(perf_counter()-start,3),'s',flush=True)
    return root
