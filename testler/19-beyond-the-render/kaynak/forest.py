"""Rainforest. Foreground-to-horizon instanced conifer woodland for Beyond the Render.
Use from Blender 5.3: forest.build() or forest.build(quality='draft').
All mesh prototypes are local to the returned collection, animated without handlers.
"""
import bpy
from array import array
from math import cos, sin, hypot, pi, tau, exp, tanh
from mathutils import Vector as V
from pathlib import Path
from random import Random

ASSETS = Path(__file__).resolve().parents[1] / 'assets' / 'forest'
Z = V((0,0,1))
F = 'RF · '


def mix(a,b,t):
    return a*(1-t)+b*t


def clamp(x):
    return min(1.,max(0.,x))


def unit(a):
    return V((cos(a),sin(a),0))


def height(x,y):
    """Sloping banks, exposed shelves, undulating stream bed."""
    u = abs(x-meander(y))
    s = u-(1.09+.24*sin(y*.72)+.25*sin(.137*y))
    d = max(0,s)
    steepness = .18+.09*cos(.32*y-.3*x)
    g = .16*sin(2.6*x+sin(y))*sin(1.7*y-.5*x)+.07*sin(6.4*x+.9*y)*cos(3.9*y)
    g += .3*cos(.83*x+.29*y)+.17*cos(1.12*x+1.35*y)
    return -.075+.265*tanh(2.5*s) + d*(steepness+0.032*sin(.51*x+y*.17))+min(.56,d*.37)+g*(.12+.88*clamp(d*.7))


def meander(y):
    return .69*sin(.235*y)+.32*sin(.52*y-.74)


def half(y):
    return 24+y*18/67


def make_materials(draft):
    """PBR scans and specular foliage, with a moving rain disturbance in the stream."""
    palette={}
    def material(key,title,color,rough):
        m=bpy.data.materials.new(F+title)
        m.use_nodes=True
        m.diffuse_color=(*color,1)
        palette[key]=m
        nt=m.node_tree
        nt.nodes.clear()
        p=nt.nodes.new('ShaderNodeBsdfPrincipled'); p.location=(140,80)
        p.inputs['Base Color'].default_value=(*color,1)
        p.inputs['Roughness'].default_value=rough
        o=nt.nodes.new('ShaderNodeOutputMaterial'); o.location=(455,80)
        nt.links.new(p.outputs[0],o.inputs['Surface'])
        return nt,p

    def textured(key,title,col,rgh,scan,mult,strength):
        nt,p=material(key,title,col,rgh)
        if draft:
            return
        for port,normal in (('diff',False),('nor_gl',True)):
            s=nt.nodes.new('ShaderNodeTexImage')
            s.location=(-655,-300 if normal else 110)
            s.image=bpy.data.images.load(str(ASSETS/(scan+'_'+port+'_2k.jpg')),check_existing=True)
            if normal:
                s.image.colorspace_settings.name='Non-Color'
                n=nt.nodes.new('ShaderNodeNormalMap'); n.location=(-260,-310)
                n.inputs['Strength'].default_value=strength
                nt.links.new(s.outputs[0],n.inputs['Color'])
                nt.links.new(n.outputs[0],p.inputs['Normal'])
            else:
                n=nt.nodes.new('ShaderNodeMixRGB'); n.location=(-230,95)
                n.blend_type='MULTIPLY'; n.inputs[0].default_value=1.; n.inputs[2].default_value=(*mult,1.)
                nt.links.new(s.outputs[0],n.inputs[1]); nt.links.new(n.outputs[0],p.inputs['Base Color'])
    textured('trunk','Rain blackened cedar',(.065,.049,.043),.56,'bark_brown_02',(.56,.64,.68),.95)
    textured('humus','Forest litter',(.071,.086,.045),.61,'forest_floor',(.28,.51,.34),.84)
    textured('rock','Lichen gneiss',(.061,.092,.067),.41,'mossy_rock',(.57,.68,.65),1.12)
    textured('strata','Gneiss cross section',(.038,.047,.045),.65,'mossy_rock',(.27,.33,.33),1.35)
    material('bark','Saturated branches',(.057,.039,.03),.72)
    material('root','Root shade',(.041,.032,.023),.73)
    material('lichen','Witch hair',(.105,.155,.062),.72)
    for key,title,col,rgh in (
          ('needles','Old spruce',(.013,.051,.031),.55),
          ('tips','Silver tips',(.036,.111,.059),.45),
          ('pinna','Sword fern',(.036,.138,.050),.35),
          ('veil','New growth',(.099,.225,.052),.37),
          ('sedge','Sedge',(.051,.14,.042),.43),
          ('alder','Young alder',(.028,.094,.039),.36)):
        nt,p=material(key,title,col,rgh)
        p.inputs['Specular IOR Level'].default_value=.25
        if draft:
            continue
        info=nt.nodes.new('ShaderNodeObjectInfo'); info.location=(-865,110)
        ramp=nt.nodes.new('ShaderNodeValToRGB'); ramp.location=(-595,115)
        lo,hi=ramp.color_ramp.elements
        lo.color=(*(c*.55 for c in col),1)
        hi.color=(col[0]*1.62,col[1]*1.4,col[2]*1.25,1)
        nt.links.new(info.outputs['Random'],ramp.inputs[0])
        nt.links.new(ramp.outputs[0],p.inputs['Base Color'])
        if key in ('alder','pinna','veil','tips'):
            o=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL')
            o.location=(761,74)
            s=nt.nodes.new('ShaderNodeBsdfTranslucent'); s.location=(126,345)
            s.inputs[0].default_value=(*(c*1.85 for c in col),1)
            m=nt.nodes.new('ShaderNodeMixShader'); m.location=(454,103)
            m.inputs[0].default_value=.245
            nt.links.new(p.outputs[0],m.inputs[1]);nt.links.new(s.outputs[0],m.inputs[2]);nt.links.new(m.outputs[0],o.inputs['Surface'])
    nt,p=material('stream','The glass brook',(.008,.026,.026),.103)
    p.inputs['IOR'].default_value=1.333
    p.inputs['Metallic'].default_value=.22
    p.inputs['Coat Weight'].default_value=.3
    p.inputs['Coat Roughness'].default_value=.074
    if not draft:
        def node(t,x,z):
            n=nt.nodes.new('ShaderNode'+t); n.location=(x,z); return n
        g=node('NewGeometry',-1280,75)
        m=node('VectorMath',-1070,75); m.operation='ADD'
        nt.links.new(g.outputs['Position'],m.inputs[0])
        v=m.inputs[1]
        # A linear UV drift supplies current. Falloff at the end of shot is intentional.
        for f in range(1,722,60):
            v.default_value=(0,.031*f,0); v.keyframe_insert('default_value',frame=f)
        s=node('VectorMath',-825,65); s.operation='MULTIPLY'
        s.inputs[1].default_value=(1.38,.49,.65)
        nt.links.new(m.outputs[0],s.inputs[0])
        n=node('TexNoise',-590,55)
        n.inputs['Scale'].default_value=6.5
        n.inputs['Detail'].default_value=3.
        n.inputs['Roughness'].default_value=.52
        nt.links.new(s.outputs[0],n.inputs['Vector'])
        b=node('Bump',-235,48)
        b.inputs['Strength'].default_value=.37
        b.inputs['Distance'].default_value=.032
        nt.links.new(n.outputs['Fac'],b.inputs['Height'])
        nt.links.new(b.outputs[0],p.inputs['Normal'])
    return palette


class Model:
    """Batched mesh writer supporting material slots and optional cylindrical UVs."""
    def __init__(self,uv=False):
        self.v=[];self.f=[];self.slots=[];self.mid=array('i');self.tex=array('f') if uv else None
    def vertex(self,p):
        i=len(self.v); self.v.append(tuple(p)); return i
    def face(self,material,vertices,uv=()):
        if material not in self.slots: self.slots.append(material)
        self.f.append(vertices); self.mid.append(self.slots.index(material))
        if self.tex is not None:
            if uv:self.tex.extend(uv)
            else:self.tex.extend([0.,0.]*len(vertices))
    def mesh(self,palette,title,smooth=False):
        d=bpy.data.meshes.new(F+title)
        d.from_pydata(self.v,[],self.f)
        for key in self.slots:d.materials.append(palette[key])
        d.polygons.foreach_set('material_index',self.mid)
        if smooth: d.polygons.foreach_set('use_smooth',[True]*len(self.f))
        if self.tex is not None:
            uv=d.uv_layers.new(name='Basin')
            uv.data.foreach_set('uv',self.tex)
        d.update()
        return d
    def prism(self,a,b,ra,rb,key,n=3):
        delta=b-a
        if delta.length<.0001:return
        tx=delta.orthogonal().normalized(); ty=delta.normalized().cross(tx)
        i=len(self.v)
        for j in range(n):
            u=tau*j/n; offset=cos(u)*tx+sin(u)*ty
            self.vertex(a+offset*ra); self.vertex(b+offset*rb)
        for j in range(n):
            a0=i+j*2; a1=i+(j+1)%n*2
            self.face(key,(a0,a1,a1+1,a0+1))
    def frond(self,base,end,side,thickness,key,fold=.03):
        """Creased pointed foliage. The hinge catches a sharp strip of soft sky."""
        i=len(self.v)
        p=mix(base,end,.39)
        self.vertex(base); self.vertex(p-side*thickness); self.vertex(p+Z*fold)
        self.vertex(p+side*thickness); self.vertex(end)
        self.face(key,(i,i+1,i+4,i+2));self.face(key,(i,i+2,i+4,i+3))
    def blade(self,a,b,w,key,tip=0.):
        i=len(self.v)
        self.vertex(a-w); self.vertex(a+w); self.vertex(b+w*tip)
        if tip:
            self.vertex(b-w*tip)
            self.face(key,(i,i+1,i+2,i+3))
        else:
            self.face(key,(i,i+1,i+2))


def terrain(pal,draft):
    ny,nx=(72,52) if draft else (306,192)
    soil=Model(True)
    for iy in range(ny+1):
        y=-67*(1-iy/ny)
        for ix in range(nx+1):
            s=ix*2/nx-1
            x=s*(.43+.57*abs(s))*half(y)
            soil.vertex((x,y,height(x,y)))
            if ix and iy:
                k=len(soil.v)-1
                face=(k-nx-2,k-nx-1,k,k-1)
                uv=tuple(v*.409 for j in face for v in soil.v[j][:2])
                soil.face('humus',face,uv)
    yield soil.mesh(pal,'Moss bank',True)
    rim=Model(True)
    edges=(list(range(nx+1)), [nx+j*(nx+1) for j in range(ny+1)], list(reversed(range(ny*(nx+1),len(soil.v)))), [j*(nx+1) for j in reversed(range(ny+1))])
    for edge in edges:
        for j,q in enumerate(edge):
            x,y,z=soil.v[q]
            u=x if len(edge)==nx+1 else y
            for layer,(dx,dz) in enumerate(((1,z),(.999,z-.31),(.997,z-.47),(.992,-1.1),(.985,-2.55),(.978,-2.87))):
                # Flat reveal plane with an undercut edge. 
                k=rim.vertex((x*dx,y*dx,dz))
                if j and layer:
                    face=(k-7,k-1,k,k-6)
                    uv=tuple(v for l in face for v in ((rim.v[l][0] if len(edge)==nx+1 else rim.v[l][1])*.21,rim.v[l][2]*.28))
                    rim.face('humus' if layer<=1 else 'strata',face,uv)
    i=len(rim.v)
    for x,y in ((-6,-67),(-24,0),(24,0),(6,-67)):rim.vertex((x*.978,y*.978,-2.87))
    rim.face('strata',tuple(range(i,i+4)),(0.,0.,-4.,14.,4.,14.,2.,0.))
    yield rim.mesh(pal,'Sheared earth')
    water=Model()
    nw=8 if draft else 23
    for j in range(ny+1):
        y=-67*(1-j/ny)
        for l in range(nw+1):
            x=meander(y)+2.18*(l*2/nw-1)
            z=.117+.0074*cos(8*y+x*4)*sin(x*5.1+.71*y)+.003*sin(3.*x-4.93*y)
            k=water.vertex((x,y,z))
            if j and l:water.face('stream',(k-nw-2,k-nw-1,k,k-1))
    yield water.mesh(pal,'Cold river',True)


def fir(r,pal,id,draft,kind):
    """A spruce has a widening buttress, scarred leader and swept sprays of needles."""
    m=Model(True)
    g=r.uniform
    sap=kind=='junior'
    snag=kind=='snag'
    trunk=kind=='giant'
    H=g(16.,21.7) if trunk else (g(11.2,20.5) if kind=='edge' else (g(4.2,10.4) if snag else g(2.5,5.2)))
    R=g(.39,.59) if trunk else (g(.19,.36) if kind=='edge' else (g(.16,.40) if snag else g(.054,.119)))
    profile=unit(g(0,tau))
    bent=profile*g(0,.052)
    def core(f):
        return bent*f*f*H + profile*.17*sin(6.1*f)*min(1.,R*2.3) + Z*(H*f)
    def radius(f):
        return R*max(.013,1-.8*max(0.,f)**.71-.2*max(0.,f)**5)*(1.+.47*exp(-max(f,0)*H*1.8))
    ring=7 if draft else (19 if trunk else (12 if not sap else 7))
    rings=[-.105,-.025,.0,.012,.035,.071,.12,.18,.25,.32,.41,.50,.62,.73,.84,.91,.96,1.]
    if draft:rings=[-.08,0,.045,.18,.42,.72,1.]
    phase=g(0,tau)
    for j,f in enumerate(rings):
        c=core(f)
        for k in range(ring):
            a=k*tau/ring
            h=(.55+.45*sin(6*a+.59*f+phase))**3
            q=radius(f)*(1+g(-.05,.05)+.045*cos(3.*a+f*.74)+.35*h*exp(-max(0,f)*H))
            m.vertex(c+unit(a)*q)
        if j:
            upper=j*ring
            for k in range(ring):
                p=upper+k; n=upper+(k+1)%ring
                uf=1 if sap else (2 if not trunk else 3)
                u,v=(k/ring*uf-1.9,j*.01+H*rings[j-1]*.49)
                du,dv=uf/ring,H*(f-rings[j-1])*.49
                m.face('trunk',(p-ring,n-ring,n,p),(u,v,u+du,v,u+du,v+dv,u,v+dv))
    if snag:
        m.face('bark',tuple(range(upper,upper+ring)))
        for a in range(8):
            offset=.036*unit(a)
            m.prism(core(1.)+offset,core(1.)+offset*2+Z*g(.01,.28),.013,.001,'bark')
    if not draft and not sap:
        for i in range(7):
            a=phase+i*tau/7
            axis=unit(a)
            fork=unit(a+g(-.58,.58))
            v0=axis*(R*.63)+Z*R*g(.77,2.3)
            v1=axis*R*1.48+Z*.08
            v2=v1+fork*R*g(1.1,2.6)-Z*g(.04,.35)
            m.prism(v0,v1,.45*R,.36*R,'bark',7)
            m.prism(v1,v2,.38*R,.18*R,'bark',5)
            for sign in (-1,1):
                m.prism(v2,v2+unit(a+.42*sign)*R*2.1-Z*R*.94,.19*R,.013,'root',4)
    bcount=(r.randint(11,22) if snag else (r.randint(35,43) if sap else r.randint(68,94)))
    if draft:bcount=max(6,bcount//4)
    crown=(max(.41,8.12/H) if trunk else g(.12,.31))
    if sap:crown=g(.09,.19)
    w=(g(2.2,3.5) if trunk else (g(1.55,2.75) if not sap else g(.47,1.15)))
    for j in range(bcount):
        f=clamp((j+g(.07,.91))/bcount)
        z=mix(crown,.996,f) if not snag else mix(.18,.958,f)
        start=core(z)
        a=j*2.39996+phase+g(-.3,.3)
        axis=unit(a); side=unit(a+.5*pi)
        reach=w*(1-f)**.62*g(.6,1.17)
        lean=mix(-.24,.68,f)+g(-.23,.19)
        if snag:
            lean=g(.2,.85); reach*=.6
        arc=g(.12,.35)
        lopsided=g(-.17,.18)
        def bough(t):
            return start+reach*(axis*t + Z*(lean*t+arc*t*(t-1)*2.6) +side*(lopsided*t*t))
        thick=radius(z)*g(.085,.184)
        segments=1 if draft else 3
        for k in range(segments):
            t=k/segments; u=(k+1)/segments
            m.prism(bough(t),bough(u),thick*(1-.94*t),thick*(1-.94*u),'bark')
        if snag:
            for t in (.38,.69):
                d=axis*.39+side*g(-.47,.47)+Z*g(.17,.41)
                m.prism(bough(t),bough(t)+d*reach,thick*.58,.0014,'bark')
            continue
        if draft:
            m.frond(start,bough(1.05),side,.27*reach,'needles',.25)
            m.frond(start-Z*.04,bough(1.1)-Z*.08,Z,.21*reach,'needles',.02)
            continue
        # Staggered lateral shoots, alternately curled or pendant.
        count=r.randint(7,11) if not sap else r.randint(6,9)
        color='tips' if r.random()<.18 else 'needles'
        for j1 in range(count):
            t=.11+.83*(j1+g(.12,.68))/count
            p=bough(t); sign=(-1)**j1
            length=min(.74,reach*.39)*(1-.59*t)*g(.7,1.41)
            direction=(axis*(.44+t*.43)+side*sign*g(.55,1.02)+Z*g(-.78,.29))
            end=p+direction*length
            normal=V((-direction.y,direction.x,0)).normalized()
            m.frond(p,end,normal,length*.095,color,length*.041)
            for k in range(16 if trunk else 8):
                frac=g(.11,.93); side_sign=(-1)**k
                twig=mix(p,end,frac)
                tip=twig+(direction*g(.16,.46)+normal*(side_sign*g(.15,.5))+Z*g(-.52,.38))*length*(1-frac*.47)
                m.blade(twig,tip,(normal+Z*g(-.87,.68))*length*g(.032,.082),color,.18)
            if j1%3==1:
                m.blade(p,bough(min(1.,t+.29))+Z*g(-.26,.26)*length,side*.18*length,color)
        m.frond(bough(.77),bough(1.10),side,.036*reach,color,.033*reach)
        if trunk and f<.34 and r.random()<.46:
            # Delicate webs of hanging lichen on the lowest weighted sprays.
            place=g(.43,.88)
            for l in range(r.randint(4,13)):
                a=bough(place+g(-.074,.074))
                b=a+side*g(-.043,.043)-Z*g(.12,.86)
                if b.z<6.22: continue
                m.blade(a,b,unit(g(0,tau))*g(.006,.016),'lichen',.08)
    if trunk and not draft:
        for j in range(r.randint(7,16)):
            f=g(.104,crown*.95)
            p=core(f); side=unit(g(0,tau))
            end=p+side*(radius(f)+g(.064,.315))+Z*g(-.31,.36)
            m.prism(p,end,g(.034,.077),g(.012,.031),'bark',5)
    return m.mesh(pal,kind+' %02d'%id,True)


def stone(r,pal,id,draft):
    m=Model(True);g=r.uniform
    n=6 if draft else 11; k=5 if draft else 8
    offset=g(0,tau)
    for j in range(k):
        v=j/(k-1)
        p=-1.47+2.94*v
        for i in range(n):
            a=tau*i/n
            d=g(.88,1.11)*(1.+.12*cos(3.*a+v+offset))
            shape=lambda s:abs(s)**.77*(1. if s>0 else -1)
            x,y=d*shape(cos(a)*cos(p)),d*shape(sin(a)*cos(p))
            z=d*shape(sin(p))+.16*x+.06*y
            m.vertex((x+.084*sin(2*y+offset),y+.08*x*x,z))
        if j:
            for i in range(n):
                u=i/n; dv=1/(k-1);du=1/n
                a=j*n+i;b=j*n+(i+1)%n
                m.face('rock',(a-n,b-n,b,a),(u,v-dv,u+du,v-dv,u+du,v,u,v))
    for j in (0,k-1):
        idx=list(range(j*n,j*n+n))
        if not j: idx.reverse()
        m.face('rock',tuple(idx),tuple(a for z in idx for a in m.v[z][:2]))
    return m.mesh(pal,'Skerry %02d'%id,True)


def plants(r,pal,id,draft,kind):
    m=Model()
    g=r.uniform
    if kind=='fern':
        for i in range(7 if draft else 12):
            a=i*2.39996+g(-.3,.3)
            axis=unit(a);side=unit(a+pi/2)
            length=g(.41,.95)
            bend=g(.16,.48)
            if i<3:
                length*=.34; bend*=.33
            lift=g(.27,.5)
            col='pinna' if r.random()<.7 else 'veil'
            def rib(t):
                return axis*(length*t**1.46)+Z*(t*(lift+bend*(2.7-3.1*t)))
            if draft:
                m.frond(rib(0),rib(.94),side,.083,col,.19)
                continue
            for j in range(5):
                m.blade(rib(j/5),rib((j+1)/5),side*(.007-.0009*j),'veil',.85)
            for j in range(21):
                t=.14+.84*j/21
                p=rib(t)
                span=(sin(pi*(t-.11))**.51)*(.135-.04*t)*(.8+.2*length)
                for sign in (-1.,1.):
                    d=(side*span*sign+axis*(.023+.062*t)+Z*g(-.06,.04))
                    q=p+d
                    m.blade(p,q,(axis*.018+Z*(.014-.027*t))*(1-.43*t),col,.32)
    elif kind=='alder':
        for i in range(6):
            a=2.4*i+g(-.4,.4)
            axis=unit(a)
            h=g(.6,1.64); w=g(.22,.91)
            def shoot(t):
                return axis*w*t**1.65+Z*h*t
            for j in range(3):m.prism(shoot(j/3),shoot((j+1)/3),.013-.003*j,.009-.003*j,'bark')
            for j in range(3 if draft else 11):
                t=.21+j*(.21 if draft else .072)
                p=shoot(t)
                direction=unit(a+g(-.22,.22)+(1 if j%2 else -1)*1.19)
                q=p+direction*g(.15,.39)+Z*g(.045,.24)
                m.blade(p,q,axis*.009,'bark',.1)
                for k in range(2 if draft else 5):
                    start=mix(p,q,.37+k*.15)
                    az=a+g(-1.2,1.2)
                    length=g(.075,.19)*(1.5 if draft else 1.)
                    m.frond(start,start+(unit(az)+Z*g(-.52,.53))*length,unit(az+pi/2),length*.34,'alder' if k<4 else 'pinna',length*.086)
    else:
        for i in range(15 if draft else 71):
            a=g(0,tau)
            p=unit(a)*g(0,.18)
            q=p+unit(a)*g(.023,.35)+Z*g(.11,.49)
            m.blade(p,q,unit(a+pi/2)*g(.003,.016),'sedge' if i%6 else 'veil')
    return m.mesh(pal,kind+' %02d'%id)


def wind(o,r,scale):
    """One deformation per linked mesh. The surface stays rooted at its base."""
    o.shape_key_add(name='Rest',from_mix=False)
    k=o.shape_key_add(name='Gale',from_mix=False)
    k.slider_min=-1.; k.slider_max=1.
    phase=r.uniform(0,tau)
    for vert in k.data:
        x,y,z=vert.co
        swing=min(max(z,0.)**1.39,2.8)*scale
        vert.co.x+=swing*(.79+.32*cos(phase+5*y-1.8*z))
        vert.co.z+=swing*.31*sin(phase+7*x)
    rate=r.uniform(.072,.165)
    for f in range(1,731,7):
        k.value=.58*sin(rate*f+phase)+.32*sin(.71*rate*f+phase*2)+.09*sin(2.*rate*f)
        k.keyframe_insert(data_path='value',frame=f)


def build(quality='final'):
    """Build an isolated diorama in the active scene without changing its settings."""
    draft=quality=='draft'
    r=Random(233915)
    g=r.uniform
    pal=make_materials(draft)
    col=bpy.data.collections.new('Rainforest')
    bpy.context.scene.collection.children.link(col)
    def place(mesh,x=0.,y=0.,z=0.,size=1.,angle=0.,rx=0.,ry=0.):
        o=bpy.data.objects.new(mesh.name,mesh)
        col.objects.link(o)
        o.location=(x,y,z)
        o.scale=(size,size,size) if isinstance(size,(int,float)) else size
        o.rotation_euler=(rx,ry,angle)
        return o
    for mesh in terrain(pal,draft):place(mesh)
    def bank():
        y=g(-65.9,-1.06)
        return r.choice([-1,1]),y
    def prototypes(count,fn,*args):
        return [fn(Random(9917+i*6+(len(args[0])*23 if args else 0)),pal,i,draft,*args) for i in range(count)]
    # Linked data keeps the scene lightweight while each silhouette has its own scale and angle.
    elders=prototypes(5,fir,'giant'); spectators=prototypes(4,fir,'edge')
    saplings=prototypes(4,fir,'junior'); damaged=prototypes(3,fir,'snag')
    stone_bank=prototypes(5,stone)
    fern=prototypes(4,plants,'fern'); grass=prototypes(4,plants,'sedge'); alder=prototypes(3,plants,'alder')
    wind_phase=Random(54721)
    def vegetation(mesh,x,y,z,s,a,amplitude):
        o=place(mesh,x,y,z,s,a)
        if not draft and mesh.shape_keys is None:wind(o,wind_phase,amplitude)
        return o
    occupied=[]
    def has_neighbour(x,y,limit):
        return any((a-x)**2+(b-y)**2<limit**2 for a,b in occupied)
    def tree(x,y,meshes,s=1.):
        z=height(x,y)
        occupied.append((x,y))
        return place(r.choice(meshes),x,y,z-.128,(s,s,g(.955,1.125)),g(0,tau))
    # Alternate towering trunks and windows for shafts of light.
    for sign in (-1,1):
        y=-64.+g(-.1,1.5)
        while y < -3.86:
            x=sign*min(half(y)-1.1,g(3.94,5.85))
            tree(x,y,elders,g(.81,1.17))
            y+=g(2.3,5.5)
    big_trees=occupied[:]
    draping=canopy(Random(91705),pal,big_trees,draft)
    place(draping)
    portal(col,pal,elders,draft)
    for i in range(1480):
        sign,y=bank();y=min(y,-2.81)
        if half(y)<7.74:continue
        x=sign*g(6.05,half(y)-1.11)
        if has_neighbour(x,y,2.03):continue
        tree(x,y,damaged if r.random()<.09 else spectators,g(.64,1.09))
    # Young trees, locally dense enough to break the regular spacing of trunks.
    for i in range(228):
        sign,y=bank()
        x=sign*g(4.54,half(y)-.85)
        if has_neighbour(x,y,1.13):continue
        occupied.append((x,y))
        s=g(.43,1.) if abs(x)<6.2 else g(.51,1.29)
        vegetation(r.choice(saplings),x,y,height(x,y)-.08,s,g(0,tau),.025)
    # Lichen-cloaked boulders form a low cascade at the bank.
    for i in range(446 if not draft else 190):
        sign,y=bank()
        if i<102:
            x=g(-1.59,1.59)+meander(y);s=g(.11,.57)
        else:
            x=sign*g(1.28,min(8.14,half(y)-1.28));s=g(.09,.77)
        if abs(x)<3.72:s=min(s,.66)
        size=(s,g(.57,1.42)*s,g(.46,1.03)*s)
        place(r.choice(stone_bank),x,y,height(x,y)-s*.17,size,g(0,tau),g(-.2,.2),g(-.35,.35))
    for i in range(325 if not draft else 107):
        sign,y=bank()
        x=sign*g(3.6,min(11.,half(y)-.84))
        s=g(.56,1.36) if abs(x)>4.65 else g(.39,.78)
        vegetation(r.choice(alder),x,y,height(x,y)-.078,s,g(0,tau),.075)
    for i in range(1030 if not draft else 261):
        sign,y=bank()
        x=meander(y)+sign*g(1.46,min(6.2,half(y)-1.2))
        if height(x,y)<.131: continue
        s=g(.41,1.19)
        if abs(x)<3.66:s=min(.87,s)
        vegetation(r.choice(fern),x,y,height(x,y)-.069,s,g(0,tau),.119)
    for i in range(1684 if not draft else 258):
        sign,y=bank();y=min(y+.5,-.46)
        x=meander(y)+sign*g(1.34,4.8)
        if height(x,y)<.12:continue
        vegetation(r.choice(grass),x,y,height(x,y)-.038,g(.31,1.46),g(0,tau),.23)
    if not draft:
        for i,(y,skew) in enumerate([(-46.,-1.35),(-28.4,1.92),(-11.3,1.12)]):
            place(driftwood(pal,326+i,y,skew))
        # A series of tiny rapids create a cool catch light along the narrow stream.
        for j in range(26):
            y=g(-56,-.75)
            slope=g(-.6,.6)
            for i in range(r.randint(3,11)):
                x=meander(y)+g(-1.46,1.46)
                s=g(.08,.42)
                place(r.choice(stone_bank),x,min(-.53,y+x*slope+g(-.23,.23)),.12-s*g(.37,.61),
                      (s,s*g(.55,.93),s*g(.4,.83)),g(0,tau),g(-.22,.22),g(-.25,.25))
        # Sword ferns rooted in the cracks of the large bank boulders.
        for i in range(490):
            sign,y=bank()
            x=meander(y)+sign*g(1.44,3.7)
            z=height(x,y)
            if z<.086: continue
            scale=max(.16,min(g(.47,1.1),(1.77-z)*1.24))
            vegetation(r.choice(fern),x,y,z,scale,g(0,tau),.119)
    # Sparse tree roots exposed by the planar cut. Keep all their tips in the slab.
    roots=Model()
    for k in range(204):
        x=g(-23.8,23.8)
        if abs(x)<1.95: continue
        p=V((x,-.019,height(x,0)-.04))
        xdelta=g(-.12,.12)
        a=g(.014,.053);length=g(.28,1.33)
        for j in range(6):
            q=p+V((xdelta+g(-.13,.13),g(-.006,.006),-length/6))
            roots.prism(p,q,a*(6-j)/6,a*(5.2-j)/6,'root')
            if j in (2,4):
                roots.prism(q,q+V((g(-.21,.21),0.,-.21)),a*.38,.001,'root')
            p=q
    place(roots.mesh(pal,'Exposed roots'))
    # Keep leaf tips below the protected camera envelope.
    for o in col.objects:
        if abs(o.location.x)>4.1 or not o.name.startswith((F+'Skerry',F+'fern',F+'sedge',F+'alder')):continue
        if o.location.z<.81:continue
        mat=o.matrix_basis
        max_z=max(((mat@v.co).z for v in o.data.vertices if abs((mat@v.co).x)<2.71),default=0.)
        if max_z>1.81:o.location.z-=max_z-1.81
    return col


def canopy(r,pal,trees,draft=False,edge=False):
    """Enclose the chase camera in organic suspended sprays. Sagged leaflets carry lichen."""
    g=r.uniform
    m=Model()
    def axis(a):
        return V((-a.y,a.x,0)).normalized()
    def bladelets(start,delta,scale,mat):
        n=6 if not draft else 3
        tang=axis(delta)
        for k in range(n):
            t=(k+.07)/n
            base=start+t*delta
            width=g(.3,.47)*(1.-.64*t)*scale
            for sign in (-1,1):
                e=base+delta*(.25+.14*t)+tang*sign*width+Z*g(-.11,.3)*scale
                m.blade(base,e,(tang*.074+Z*g(-.073,.17))*scale,mat,.23)
        m.blade(start,start+delta*1.22,tang*scale*.127,mat)
    def gather(p,d,span):
        # Shoots spiral down from above the branch; bud lengths get shorter near the tip.
        q=p+d; n=7 if not draft else 4; t=axis(d)
        m.prism(p,q,.011,.001,'bark')
        for k in range(n):
            w=(k+g(.17,.82))/n
            start=mix(p,q,w)
            l=span*(1.-w*.47)*g(.63,1.23)
            delta=(d.normalized()*g(.28,.81)+t*((-1)**k)*g(.2,.79)+Z*g(-1.15,.23))*l
            col='tips' if k%5==0 or r.random()<.16 else 'needles'
            bladelets(start,delta,l,col)
    def lichen(start,side,length):
        for n in range(11):
            a=start+side*g(-.18,.18)
            bend=unit(g(0,tau))
            h=length*g(.36,1.14)
            for j in range(4):
                b=a-Z*h*.25+bend*g(-.05,.05)
                m.blade(a,b,unit(g(0,tau))*(.014-.0021*j),'lichen',.8)
                m.blade((a+b)*.5,b+side*g(-.09,.1)-Z*g(.034,.096),bend*.011,'lichen')
                a=b
    for i,(x,y) in enumerate(trees):
        if not edge and y>-4.61:continue
        sign=1 if x<0 else -1
        for layer in range((3 if edge else 2) if not draft else 1):
            a=g(-.62,.62)
            span=g(.69,1.39)*abs(x)
            direction=V((sign*cos(a),sin(a),0)); side=axis(direction)
            if layer:span*=.75
            z=(g(6.37,7.) if edge else g(6.67,8.31))+layer*1.15
            top=V((x,y,z))
            rise=g(.26,1.17)
            bow=g(.58,1.08)
            def pos(t):
                return top+direction*span*t+Z*(rise*t-bow*sin(pi*t))+side*.108*sin(11.*t+3.)
            thickness=g(.087,.157)
            for j in range(10):
                p=pos(j/10);q=pos((j+1)/10);th=thickness*(1.-j*.086)
                m.prism(p,q,th,th-thickness*.059,'bark',6)
            for j in range(16 if not draft else 7):
                t=g(.10,.986)
                p=pos(t)
                d=direction*g(.19,.51)+side*((-1)**j)*g(.42,1.31)+Z*g(-.29,.56)
                gather(p,d*(1.-.48*t),g(.2,.43))
                if j%4==0:lichen(p,side,min(g(.45,1.65),max(.3,p.z-5.84)))
        # Large lower sidelight boughs face the stream, draped cadences of new growth.
        if edge or abs(x)>4.16:
            for branch in range(r.randint(2,5)):
                p=V((x,y,g(2.51,5.84)))
                axisym=V((sign*g(.55,1.),g(-.8,.8),g(-.4,.5))).normalized()
                q=p+axisym*g(.68,abs(x)-2.85)
                m.prism(p,q,.086,.029,'bark',5)
                for j in range(6):
                    parent=mix(p,q,.32+j*.12)
                    gather(parent,axisym*.35+axis(axisym)*g(-.55,.57)-Z*g(.02,.54),g(.13,.24))
                if r.random()<.69:lichen(q,axis(axisym),g(.4,1.28))
    # Weighted leaf tips flatten at the invisible flight envelope, not bough centres.
    for k,(x,y,z) in enumerate(m.v):
        if abs(x)<2.92 and z<5.88:
            if z<5.45 and abs(x)>1.65:
                x=(1 if x>0 else -1)*(2.76+.12*tanh((abs(x)-2.6)*4.))
            else:
                z=5.86+.1*tanh((z-5.82)*3)
        m.v[k]=(x,y if edge else min(-.03,y),z)
    return m.mesh(pal,'Hanging gardens',True)


def driftwood(pal,seed,y,tilt):
    """A fallen, cracked log bridges the wet rocks below camera height."""
    r=Random(seed);g=r.uniform
    m=Model(True)
    n=13; seg=19
    a=V((-3.91,y-tilt,1.25));b=V((3.88,y+tilt,1.45))
    if seed==326:a.z=.66
    if seed==327:a=V((-.85,y-tilt,-.21));b=V((3.87,y+tilt,1.28))
    if seed==328:a=V((-3.9,y-tilt,1.21));b=V((.26,y+tilt,-.21))
    tang=(b-a).normalized();side=V((tang.y,-tang.x,0))
    def path(t):
        return mix(a,b,t)+Z*(.055*cos(t*4.)+.03*sin(8.*t))+side*.064*sin(6*t)
    for j in range(seg+1):
        t=j/seg
        for k in range(n):
            angle=tau*k/n
            offset=side*cos(angle)+Z*sin(angle)
            m.vertex(path(t)+offset*g(.17,.22)*(1-t*.38))
        if j:
            for k in range(n):
                u=(j-1)/seg;v=k/n
                p=j*n+k;q=j*n+(k+1)%n
                m.face('trunk',(p-n,p,q,q-n),(v,u*4,v,t*4,v+1/n,t*4,v+1/n,u*4))
    for j in range(11):
        t=g(.11,.88);p=path(t);q=p+side*g(-.69,.69)+Z*g(-.31,.28)
        m.prism(p,q,.047,.015,'bark',4)
    for j in range(1031):
        t=g(.09,.88);angle=g(.44,2.52)
        p=path(t)+(side*cos(angle)+Z*sin(angle))*(1.-t*.38)*.194
        for k in range(3):
            m.blade(p,p+unit(g(0,tau))*g(.025,.086)+Z*g(.02,.115),side*.018,'sedge' if j%3 else 'lichen')
    return m.mesh(pal,'Spruce windfall %d'%seed,True)


def portal(col,pal,elders,draft):
    """Slice weighted boughs directly at the final image plane. No intersecting live wing tips."""
    import bmesh
    def cut(o):
        mesh=o.data
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=.00001,
                               plane_co=(0,-o.location.y,0),plane_no=(0,1,0),clear_outer=True)
        bm.to_mesh(mesh);bm.free()
        mesh.update()
    def tree_at(sign):
        x=sign*(3.46 if sign<0 else 3.49)
        y=-.82 if sign<0 else -1.106
        m=elders[1 if sign<0 else 3].copy()
        m.name=F+('West pillar' if sign<0 else 'East pillar')
        o=bpy.data.objects.new(m.name,m);col.objects.link(o)
        o.location=(x,y,height(x,y)-.19)
        cut(o)
        return (x,y)
    end=[tree_at(-1),tree_at(1)]
    top=canopy(Random(54818),pal,end,draft,edge=True)
    o=bpy.data.objects.new(F+'Cut bow',top);col.objects.link(o);cut(o)
