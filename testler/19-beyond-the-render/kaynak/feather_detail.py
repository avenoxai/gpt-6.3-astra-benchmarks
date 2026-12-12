"""Corvus / macro feather layer, an optional in-memory addition to an existing reel.

    import feather_detail
    detail = feather_detail.build()
    # detail is one mesh object; the caller owns the visibility schedule.

The function does not call operators, move time, change lighting or edit any
existing materials, geometry or animation. It adds swept micro-barbs directly
on the original vanes and grooms the orbit against the sculpt in rest space.
The returned geometry is deformed by the original native armature. No external
files, handler, driver, simulation cache, texture, or script execution on reopen.
"""
from collections import defaultdict
from random import Random
from math import pi,sin,cos
from array import array
import bpy
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree

TAG='RV.coverts.v1'
TAU=2*pi
X=V((1,0,0))
Y=V((0,1,0))
Z=V((0,0,1))

def smooth(x):
    x=max(0.,min(1.,x))
    return x*x*(3-2*x)

def _material(name,color,roughness,metallic,level,coat):
    """Muted feather colours in linear light. No emission or clear glass."""
    key='RV Macro • '+name
    prev=bpy.data.materials.get(key)
    if prev and prev.get('source')==TAG:return prev
    m=bpy.data.materials.new(key)
    m['source']=TAG
    m.diffuse_color=(*color,1.)
    m.use_nodes=True
    shader=next(v for v in m.node_tree.nodes if v.type=='BSDF_PRINCIPLED')
    for k,v in [('Base Color',(*color,1.)),('Metallic',metallic),('Roughness',roughness),('Specular IOR Level',level),
                ('Anisotropic',.08),('Coat Weight',coat),('Coat Roughness',.23)]:
        shader.inputs[k].default_value=v
    return m

def _palette():
    return [
        _material('Umber down',(.0033,.0044,.0061),.659,.019,.082,0.),
        _material('Midnight barb',(.0052,.0081,.0127),.543,.051,.121,.006),
        _material('Quill vane',(.0079,.0115,.0169),.490,.063,.145,.009),
        _material('Blue-black filament',(.0092,.0130,.0187),.421,.083,.176,.014),
        _material('Wet tip',(.009,.015,.021),.344,.104,.173,.039),
        _material('Bound rain',(.007,.013,.018),.22,.128,.21,.16),
    ]

class _Groom:
    def __init__(self,rng,density):
        self.verts=[];self.faces=[];self.tags=array('i')
        self.weights=defaultdict(list)
        self.rng=rng;self.density=density
        self.strands=0;self.beads=0
        self.lod=Random(41283)
    def vertex(self,p):
        # Same weight quantisation as the native sternum -> skull transition.
        i=len(self.verts)
        weight=round(50*smooth((p.y-.111)/.107))
        self.weights[weight].append(i)
        self.verts.append(tuple(p))
        return i
    def face(self,material,*v):
        self.faces.append(v);self.tags.append(material)
    def fibre(self,P,n,w,mat,wet=False):
        """Rooted, tapered 3D fibre using a twisted strip, no bevel modifier."""
        tangent=P[-1]-P[0]
        if tangent.length<.00018:return
        tangent.normalize()
        lat=tangent.cross(n)
        if lat.length<1e-5:return
        lat.normalize()
        up=lat.cross(tangent)
        slope=self.rng.uniform(-.25,.25)
        w*=self.rng.uniform(.81,1.18)
        # Keep full detail on camera-facing crown and orbit. Reduce the
        # hidden side under the bill and behind the head in these profile shots.
        if P[0].x<-.008 and self.lod.random()>.15:return
        if P[0].z<.044 and P[0].y<.18 and self.lod.random()>.23:return
        if len(P)==4 and (P[0].x<-.003 or (P[-1]-P[0]).length<.0022):
            P=[P[0],P[1].lerp(P[2],.46),P[-1]]
        ids=[];N=len(P)
        for i in range(N-1):
            q=i/(N-1)
            half=w*(.50+.59*sin((q+.09)*pi))*(1.-q*.34)
            side=half*(lat+up*(slope+q*.23))
            ids.append((self.vertex(P[i]-side),self.vertex(P[i]+side)))
        tip=self.vertex(P[-1])
        for j,(a,b) in enumerate(zip(ids,ids[1:])):
            self.face(mat,a[0],a[1],b[1],b[0])
        self.face(4 if wet else mat,ids[-1][0],ids[-1][1],tip)
        self.strands+=1
    def bead(self,c,n,along,r):
        """Tiny ellipsoid with the long axis parallel to runoff. Buried equator."""
        if r<=0 or c.x<-.008:return
        side=along.cross(n).normalized()
        axis=n.cross(side).normalized()
        peak=self.vertex(c+n*(.83*r))
        belt=[];rim=[]
        for i in range(6):
            a=TAU*i/6
            ring=(side*cos(a)+axis*(1.44*sin(a)))*r
            belt.append(self.vertex(c+.80*ring+n*(.51*r)))
            rim.append(self.vertex(c+ring-n*(.43*r)))
        for j in range(6):
            self.face(5,belt[j-1],belt[j],peak)
            self.face(5,rim[j-1],rim[j],belt[j],belt[j-1])
        self.beads+=1
    def finish(self,rig):
        me=bpy.data.meshes.new('RV.Macro • surface barbs')
        me.from_pydata(self.verts,[],self.faces,shade_flat=False)
        for m in _palette():me.materials.append(m)
        me.polygons.foreach_set('material_index',self.tags)
        me.update()
        obj=bpy.data.objects.new('RV.Macro • face and mantle',me)
        rig.users_collection[0].objects.link(obj)
        obj.parent=rig
        base=obj.vertex_groups.new(name='sternum')
        head=obj.vertex_groups.new(name='skull')
        for w,ids in self.weights.items():
            if w<50:base.add(ids,1.-w/50.,'REPLACE')
            if w>0:head.add(ids,w/50.,'REPLACE')
        mod=obj.modifiers.new('Tendon • same pose as crown','ARMATURE')
        mod.object=rig
        mod.use_deform_preserve_volume=True
        obj['source']=TAG
        obj['individual filaments']=self.strands
        obj['dew beads']=self.beads
        obj['quality density']=self.density
        return obj

def _blades(me,orbit=False):
    """Read a sequence of disconnected feather grids from the original UV topology."""
    uv=me.uv_layers['Vanes'].data
    polys=me.polygons
    vertices=me.vertices
    i=0
    while i<len(polys):
        face=polys[i]
        if orbit:
            uv0=uv[face.loop_start].uv
            if len(face.vertices)!=4 or abs(uv0.x+1.)>1e-4 or abs(uv0.y)>1e-4:
                i+=1
                continue
        x,y,z,w=face.vertices[:]
        if y!=x+1 or z!=w+1 or w-x not in (3,5,7):
            raise ValueError('Unexpected feather topology at '+me.name+' '+str(i))
        cols=w-x
        n=round(1/uv[face.loop_start+2].uv.y)
        if n<2 or n>12:raise ValueError('Unexpected UV intervals')
        i+=n*(cols-1)
        p=vertices[x+cols//2].co
        q=vertices[x+n*cols+cols//2].co
        if max(p.y,q.y)<.139 or min(p.y,q.y)>.315:continue
        if max(p.z,q.z)<.017:continue
        # Follow the actual displaced sculpt, including individual size variation.
        yield [[vertices[x+row*cols+j].co.copy() for j in range(cols)] for row in range(n+1)]

def _existing(g,me,scapular,orbit=False):
    rng=g.rng;U=rng.uniform
    for rows in _blades(me,orbit):
        n=len(rows)-1; mid=len(rows[0])//2
        p=rows[0][mid];q=rows[-1][mid]
        tangent=(q-p).normalized()
        wrow=rows[n//2]
        normal=(wrow[-1]-wrow[0]).cross(tangent).normalized()
        if normal.length<.99:continue
        width=(wrow[-1]-wrow[0]).length*.5
        length=(q-p).length
        if length<(.0015 if orbit else .0028) or width<.00015:continue
        fine=not scapular
        prob=1. if orbit else .83 if fine else .96
        if rng.random()>prob:continue
        def on(t,u):
            # Interpolate the rest-space surface and permit a short free tip.
            a=min(n-1,max(0,int(t*n))); b=min(mid*2-1,max(0,int((u+1)*mid)))
            v=(u+1)*mid-b
            c=rows[a][b].lerp(rows[a][b+1],v)
            d=rows[a+1][b].lerp(rows[a+1][b+1],v)
            return c.lerp(d,t*n-a)
        wet=normal.z>.33 and rng.random()<.17
        if scapular or rng.random()<.34:
            # Fine central rachis. The root is sunk to avoid a floating line.
            t1=U(.73,.96);t0=U(.15,.35)
            W=min(.000108,width*.073)
            points=[on(t0+(t1-t0)*j/4,.0)+normal*W*(.5 if j else -.5) for j in range(5)]
            g.fibre(points,normal,W,rng.choice((1,2,2,3)),wet)
        for side in (-1,1):
            count=round(g.density*(U(5,9) if scapular else (U(2.5,4.5) if orbit else U(1.25,3.2))))
            # Repeated filaments share the feather's local grain, with jitter in both pitch and spacing.
            reach=U(.18,.33) if fine else U(.14,.26)
            for j in range(count):
                t0=.18+.57*((j+U(.18,.82))/count)
                sweep=reach*U(.81,1.24)
                if t0+sweep>.973:sweep=.974-t0
                lateral=U(.04,.50)
                frac=U(.89,1.25) if scapular else U(1.14,1.54)
                w=U(.000061,.000129) if scapular else U(.000052,.000103)
                w=min(w,width*.19)
                up=U(.000089,.000225) if scapular else U(.000074,.00017)
                lengthen=U(.0002,.0016) if fine else U(.00025,.00245)
                def at(t):
                    d=t0+sweep*(.89*t+.11*t*t)
                    a=side*(lateral+(frac-lateral)*(1.22*t-.22*t*t))
                    return on(d,a)+normal*(up*(.84*sin(2.14*t)+.36*t)-.000055*(1-t)**3)+tangent*lengthen*t*t
                pts=[at(t) for t in (0.,.37,.72,1.)]
                mat=rng.choice((0,1,1,1,2,2,2,3))
                g.fibre(pts,normal,w,mat,wet and j==count-1 and side==1)
                if rng.random()<.12:
                    # A finer branch shares a base but drops at a different angle.
                    tip=pts[3]+normal*U(-.00016,.00014)+side*tangent.cross(normal)*U(.00009,.00034)
                    g.fibre([pts[1],pts[2].lerp(tip,.16),tip],normal,w*.49,mat)
        if (scapular or orbit or width>.00082) and p.x>=-.009:
            # A dry-etched break at the tip, flowing with the barb rather than
            # repeating the hard triangular outline below it.
            for _ in range(rng.randint(2,4) if scapular else 2):
                u=U(-.86,.86)
                side=1 if u>=0 else -1
                t=U(.44,.68);a=on(t,u)
                b=on((t+.90)*.5,u*.96)+normal*U(.0001,.00020)
                c=on(.9,u*1.23)+normal*U(.00012,.00023)
                d=q+tangent*U(.00017,.00125)+normal*U(-.00001,.00025)+tangent.cross(normal)*u*width*.236
                w=min(width*.156,U(.000067,.000136))
                g.fibre([a,b,c,d],normal,w,rng.choice((0,1,1,2,2,3)))
        if wet and rng.random()<.19:
            g.bead(on(U(.61,.83),U(-.36,.36)),normal,tangent,U(.00012,.00029))

def _orbit(g,sculpt,side):
    """Extend the orbital plumage into the cheek, keeping the cornea unobstructed."""
    rng=g.rng;U=rng.uniform
    n=V((side,.29,.07)).normalized()
    u=V((-.29,side,0.)).normalized()
    v=n.cross(u).normalized()
    center=V((.044*side,.2385,.09085))
    def sample(a,r):
        plane=center+u*(r*cos(a))+v*(.874*r*sin(a))
        pt,normal,_,_=sculpt.ray_cast(plane+n*.065,-n,.13)
        if pt is None:return plane+n*.0044,n
        return pt,normal if normal.dot(n)>0 else -normal
    def safe(points):
        # Inner margin stays outside the cornea and its animated lid.
        for p in points:
            d=p-center
            if (u.dot(d)/.01125)**2+(v.dot(d)/.00980)**2<1.0:return False
        return True
    # Orbital line broken by irregular groups. Longer filaments drift aft toward the crown.
    for layer in (0,1,2):
        nclumps=round(g.density*(96 if layer==0 else 121))
        for i in range(nclumps):
            angle=TAU*(i+U(-.5,.5))/nclumps
            radius=U(.01172,.0129) if layer==0 else U(.013,.0168) if layer==1 else U(.0164,.0219)
            size=U(.00235,.0040) if layer==0 else U(.0038,.0082)
            elevation=U(.00021,.00081)
            bias=U(.03,.29)
            direction=U(-.09,.09)+side*sin(angle)*bias
            color=rng.choice((0,1,1,1,2,2,3))
            for j in range(rng.randint(3,6)):
                a=angle+U(-.019,.019)
                r=radius+U(-.00042,.00042)
                distal_angle=a+direction+U(-.041,.041)
                end=r+size*U(.7,1.16)
                p,np=sample(a,r)
                q,nq=sample(distal_angle,end)
                if layer==0:
                    scale=.0059+.00038*sin(a*3.1)+U(-.00032,.00031)
                    p+=n*max(0,scale-(p-center).dot(n))
                up=(np+nq+n).normalized()
                p-=up*.00014
                q+=up*(elevation+U(.00008,.00072))
                b=p.lerp(q,.32)+up*(elevation*.89)+u*U(-.00014,.00014)
                c=p.lerp(q,.72)+up*(elevation*.74)+v*U(-.00021,.00021)
                points=[p,b,c,q]
                if not safe(points):continue
                w=U(.000071,.00015) if layer<2 else U(.000066,.000122)
                g.fibre(points,up,w,color,False)
                if j==0 and rng.random()<.39:
                    q2=q+u*U(-.00029,.00029)+v*U(-.00029,.00029)
                    if safe([q2]):g.fibre([b,c,q2],up,w*.54,color)
    # Sweep the upper brow diagonally across the radial under-feathers.
    # Keep the eye boundary open and preserve the actual eyelid.
    for i in range(round(90*g.density)):
        a=U(.12,pi-.07)
        r=U(.0123,.0165)
        pt,normal=sample(a,r)
        h=max(.0053,(pt-center).dot(n))
        for j in range(rng.randint(3,6)):
            p=pt+n*(h-(pt-center).dot(n))-.0001*n+v*U(-.00026,.00028)
            target=a+side*U(.12,.51)*(.48+.52*sin(a))
            q,nq=sample(target,r+U(.0014,.0068))
            q+=n*max(.00155,.0062-(q-center).dot(n))
            mid=p.lerp(q,.41)+n*U(.00053,.00099)+v*U(.00023,.00055)
            d=p.lerp(q,.78)+n*U(.0004,.00075)+u*U(-.00027,.00027)
            pts=[p,mid,d,q]
            if safe(pts):
                g.fibre(pts,n,U(.000048,.000108),rng.choice((0,1,1,2,2,3)))
    # Dense short lashes, just grazing the outermost skin ring. Leave the pupil,
    # iris, lower lid and both specular highlights completely intact.
    for i in range(round(138*g.density)):
        a=U(.14,pi-.14)
        r=U(.01145,.01225);p=center+u*(r*cos(a))+v*(r*.86*sin(a))+n*U(.00655,.00679)
        q=p+u*(U(.00069,.00166)*cos(a))-Y*U(.00012,.00086)+v*(U(.00042,.0016)*sin(a))+n*U(.00049,.00135)
        if safe([p,q]):g.fibre([p,p.lerp(q,.55)+n*.00026,q],n,U(.000048,.000099),rng.choice((0,1,2)))

def build(rig=None,*,density=1.,seed=80651):
    """Return a single optional skinned detail object in the active reel.
    Existing layers are returned unchanged. density=1 is intended for 4K.
    Caller controls render visibility and scene persistence.
    """
    if rig is None:
        rigs=[o for o in bpy.context.scene.objects if o.type=='ARMATURE' and o.name.startswith('RV.Tendons')]
        if len(rigs)!=1:raise ValueError('Select an A or C reel with exactly one Corvus armature, or supply rig=...')
        rig=rigs[0]
    for ob in rig.children:
        if ob.get('source')==TAG:return ob
    def mesh(part):
        return next(o.data for o in rig.children if o.type=='MESH' and o.name.startswith('RV.'+part+' '))
    mantle=mesh('01')
    sculpt=BVHTree.FromPolygons([v.co for v in mantle.vertices],[list(p.vertices) for p in mantle.polygons])
    g=_Groom(Random(seed),density)
    _existing(g,mesh('02'),True)
    _existing(g,mesh('03'),False)
    _existing(g,mesh('07'),False,orbit=True)
    for s in (1,-1):_orbit(g,sculpt,s)
    o=g.finish(rig)
    print('CORVUS MACRO',o.name,g.strands,'filaments',g.beads,'wet tips',len(o.data.vertices),'vertices',len(o.data.loop_triangles),'triangles',flush=True)
    return o
