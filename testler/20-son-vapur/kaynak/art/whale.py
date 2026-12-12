"""Two Lights. An original rorqual for Son Vapur.
Metres. The drawing table is in game coordinates: X starboard, Y up, forward -Z.
In the Blender source the nose points to +Y. Only the mesh is exported, sinews
are driven from the same deterministic time and heading history as the vessel.
"""
from math import cos,sin,pi,sqrt,exp,atan2
from pathlib import Path
import bpy,bmesh,json
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system='METRIC'
bpy.context.preferences.filepaths.save_version=0

def smooth(a,b,x):
    k=max(0,min(1,(x-a)/(b-a)))
    return k*k*(3-2*k)
def bell(d,width=1):
    return exp(-(d/width)**2)
def point(p):
    x,y,z=p
    return Vector((x,-z,y))
def spline(row,t):
    # Shape-preserving interpolation in actual station coordinates, not by index.
    n=len(row)
    if t<=row[0][0]:return row[0][1:]
    for j in range(1,n):
        if row[j][0]>=t:break
    else:return row[-1][1:]
    a,b=row[j-1],row[j];dt=b[0]-a[0];w=(t-a[0])/dt
    def slope(m,k):
        p=row[m]
        if m==n-1 or not m:return (b[k]-a[k])/dt
        l,r=row[m-1],row[m+1]
        s=(p[k]-l[k])/(p[0]-l[0]);q=(r[k]-p[k])/(r[0]-p[0])
        return 0 if s*q<=0 else 2*s*q/(s+q)
    return tuple(a[k]+(b[k]-a[k])*w*w*(3-2*w)+dt*w*(1-w)*((1-w)*slope(j-1,k)-w*slope(j,k)) for k in range(1,len(a)))
def material(name,rgb,rough=.45,metal=0):
    m=bpy.data.materials.new(name)
    color=tuple((k/255.)**2.2 for k in bytes.fromhex(rgb))+(1.,)
    m.diffuse_color=color
    m.roughness=rough;m.metallic=metal;m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=color
    node.inputs['Roughness'].default_value=rough
    return m
inks={name:material(name,rgb) for name,rgb in [
 ('Body','154764'),('Lip','0f2334'),('Pectoral','206483'),('Fluke','173e5f'),
 ('Dorsal','114165'),('Knuckle','396482'),('Orb','154156'),
 ('Groove','446c81'),('Blowhole','082032')]}
total=0
def mesh(name,vertices,faces,uv,role):
    global total
    geometry=bpy.data.meshes.new(name)
    geometry.from_pydata([point(p) for p in vertices],[],faces)
    geometry.update()
    bm=bmesh.new();bm.from_mesh(geometry)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(geometry);bm.free()
    geometry.materials.append(inks[role])
    layer=geometry.uv_layers.new(name='Current')
    for poly in geometry.polygons:
        poly.use_smooth=True
        for i in poly.loop_indices:
            u,v=uv[geometry.loops[i].vertex_index]
            layer.data[i].uv=(u,1-v)
    ob=bpy.data.objects.new(name,geometry)
    bpy.context.collection.objects.link(ob)
    geometry.calc_loop_triangles()
    total+=len(geometry.loop_triangles)
    return ob

def loft(name,role,sections,n,shape,ends=True):
    vs=[];faces=[];uv=[]
    for j,t in enumerate(sections):
        for i in range(n):
            a=2*pi*i/n
            p,b,c=shape(t,a)
            vs.append(p);uv.append((b,c))
            if not j:continue
            k=(j-1)*n+i;r=(j-1)*n+(i+1)%n
            faces.append([k,k+n,r+n,r])
    if ends:
        last=len(vs)-n
        faces.extend([list(reversed(range(n))),list(range(last,last+n))])
    return mesh(name,vs,faces,uv,role)

def blob(name,role,at,size,rotation=0,tilt=0,n=14):
    def cross(v,a):
        x=size[0]*cos(a)*cos(v)
        z=size[2]*sin(a)*cos(v)
        y=size[1]*sin(v)
        x,y=x*cos(tilt)-y*sin(tilt),x*sin(tilt)+y*cos(tilt)
        return ((at[0]+x*cos(rotation)+z*sin(rotation),at[1]+y,at[2]+z*cos(rotation)-x*sin(rotation)),abs(a/pi-1),.5+v/pi)
    return loft(name,role,[-1.558+i*(3.116/8) for i in range(9)],n,cross)
def wire(name,role,points,thickness,n=8):
    p=[Vector(a) for a in points]
    def cross(i,a):
        v=(p[min(len(p)-1,i+1)]-p[max(0,i-1)]).normalized()
        ax=Vector((0,1,0)) if abs(v.y)<.96 else Vector((0,0,1))
        x=v.cross(ax).normalized();y=v.cross(x).normalized()
        r=thickness(i/(len(p)-1))
        return (p[i]+r*(cos(a)*x+sin(a)*y),i/(len(p)-1),abs(a/pi-1))
    return loft(name,role,range(len(p)),n,cross)
def steps(rows,n):
    return [a[0]+(b[0]-a[0])*j/n for a,b in zip(rows,rows[1:]) for j in range(n)]+[rows[-1][0]]

# Cross sections. First the low, broad rostrum, then the crown, the deep expandable
# throat, and finally a laterally narrow and vertically strong caudal peduncle.
body=[
 (-5.46,.012,.037,.018,.029),(-5.45,.192,.066,-.020,.022),(-5.39,.445,.113,-.113,.013),
 (-5.22,.692,.191,-.226,.002),(-4.98,.844,.257,-.365,-.018),(-4.51,1.024,.371,-.553,-.032),
 (-4.07,1.175,.466,-.724,-.012),(-3.65,1.285,.56,-.886,.012),(-3.20,1.374,.715,-1.010,.015),
 (-2.77,1.447,.924,-1.127,.027),(-2.29,1.492,1.08,-1.246,.03),(-1.79,1.496,1.171,-1.299,.036),
 (-1.04,1.449,1.244,-1.313,.041),(-.39,1.353,1.255,-1.264,.065),(.50,1.25,1.195,-1.136,.074),
 (1.21,1.091,1.066,-.966,.104),(1.88,.904,.913,-.783,.130),(2.58,.73,.796,-.63,.154),
 (3.30,.57,.627,-.506,.124),(3.87,.449,.487,-.432,.066),(4.57,.333,.344,-.382,.007),
 (5.21,.231,.248,-.331,-.047),(5.67,.204,.186,-.261,-.042),(5.95,.29,.123,-.187,-.036),
 (6.21,.37,.091,-.136,-.025),(6.56,.256,.047,-.089,-.021),(6.79,.018,-.012,-.033,-.022)
]
def jaw_line(z):
    return .013+.171*bell(z+3.66,.93)-.14*smooth(-3.24,-2.43,z)
def section(z):
    rad,top,belly,mid=spline(body,z)
    early=1-smooth(-3.62,-1.81,z)
    return rad,top,belly,mid,early
def place(z,a,profile=None):
    r,top,low,mid,fore=profile or section(z)
    t=cos(a);q=sin(a)
    y=mid+((top-mid) if t>=0 else (mid-low))*t
    x=r*q
    face=fore*smooth(-5.46,-4.95,z)
    if t>.0:y-=.098*face*q*q*smooth(0,.57,t)
    if t<.0:
        # Lower jaw broader than the skull, with long radial throat flutes.
        x*=1+face*.102*abs(t)**.7
        throat=smooth(-5.46,-4.7,z)*(1-smooth(.22,1.74,z))*smooth(.11,.61,-t)
        angle=atan2(q,-t)
        groove=(.5+.5*cos(angle*39.0))**4
        y+=groove*.019*throat
    if z>1.8:
        x*=1-.18*smooth(1.89,5,z)*abs(t)**2
    return x,y,z
coords=steps(body,5)
sections={z:section(z) for z in coords}
def hull(z,a):
    return place(z,a,sections[z]),1-abs(a/pi-1),(z+5.46)/12.25
loft('Rüzgar omurgası','Body',coords,112,hull)

def cheek(z,y):
    lo=0;hi=pi
    profile=section(z)
    for j in range(14):
        a=.5*(lo+hi)
        if place(z,a,profile)[1]>y:lo=a
        else:hi=a
    return place(z,.5*(lo+hi),profile)[0]

for sign in [-1,1]:
    mouth=[];crease=[];tracery=[]
    for k in range(73):
        u=k/72
        z=-5.459+3.029*u**1.67
        y=jaw_line(z)
        x=cheek(z,y)
        mouth.append((sign*x,y,z))
        crease.append((sign*cheek(z,y-.057),y-.057,z))
        tracery.append((sign*cheek(z,y+.043),y+.043,z))
    wire('Dudak','Lip',mouth,lambda u:.008+.022*sin(u*pi)**.52,10)
    wire('Alt çene','Groove',crease[9:-2],lambda u:.023*sin(u*pi)**.49+.002)
    wire('Üst dudak','Knuckle',tracery[14:-6],lambda u:.017*sin(u*pi)**.49+.002)
    # Nostril folds sit in a shallow saddle behind the comb of rostral tubercles.
    for j in range(10):
        z=-5.21+.208*j
        a=sign*(.83+.061*sin(j*4.1))
        x,y,_=place(z,a)
        r=.042+.021*(j%3)/3+.018*bell(z+4.65,.37)
        blob('Duyu kabarcığı','Knuckle',(x,y-.009,z),(r,r*.63,r*1.15),tilt=-sign*.45,n=9)
    z=-2.41
    a=sign*.116
    x,y,_=place(z,a)
    blob('Soluk kıvrımı','Knuckle',(x,y-.017,z),(.122,.073,.229),sign*.22,n=16)
    blob('Soluk deliği','Blowhole',(x,y+.023,z),(.076,.041,.154),sign*.22,n=14)
    # The eye lies above and just aft of the crease, with a protective dark orbital rim.
    z=-2.39;y=-.074
    dx=cheek(z,y)
    x=sign*dx
    blob('Göz çukuru','Lip',(x-.016*sign,y,z),(.073,.148,.226),n=36)
    # One continuous cornea with an undistorted iris coordinate. The catchlight,
    # contraction and direction of gaze are evaluated on this convex surface.
    def eye(v,a):
        dz=.165*sin(a)*cos(v)
        dy=.128*sin(v)
        p=(x+sign*(.019+.107*cos(a)*cos(v)),y+dy,z+dz-.012)
        return p,.5+.5*dz/.165,.5+.5*dy/.128
    loft('Göz','Orb',[-1.569+i*(3.138/20) for i in range(21)],40,eye)
    for m in [-1,1]:
        lid=[]
        for j in range(47):
            u=j/46
            h=y+m*.116*sin(u*pi)**.7+.014*(u-.5)
            at_z=z-.192+.4*u
            lid.append((sign*(cheek(at_z,h)+.058*sin(u*pi)),h,at_z))
        wire('Göz kapağı','Knuckle',lid,lambda t:.004+(.026 if m==1 else .018)*sin(pi*t),12)
    orbital=[]
    for k in range(43):
        u=k/42;h=y+.05+.171*sin(u*pi);at=z-.314+.85*u
        orbital.append((sign*cheek(at,h),h,at))
    wire('Kaş kıvrımı','Knuckle',orbital,lambda u:.027*sin(pi*u)**.64+.001,9)

for j in range(9):
    z=-5.197+.217*j
    _,y,_=place(z,0)
    blob('Tepe düğmesi','Knuckle',(0,y,z),(.061,.039,.067),n=10)

# Blades are foil sections in their true sweep. A broad root dwindles to the long,
# notched humpback fingers. Tapered flukes have a cleft and a trailing scalloped edge.
flipper=[
 (1.23,-.38,-1.43,.552,.181),(1.51,-.452,-1.312,.615,.163),
 (1.93,-.587,-.995,.614,.136),(2.45,-.633,-.591,.545,.123),
 (3.14,-.615,-.116,.43,.101),(3.65,-.534,.353,.346,.066),
 (4.074,-.414,.794,.222,.043),(4.388,-.303,1.147,.115,.027),(4.53,-.26,1.38,.007,.005)]
tail=[
 (.0,-.033,6.326,.527,.132),(.161,-.026,6.371,.592,.146),
 (.361,-.037,6.459,.674,.154),(.65,-.071,6.521,.672,.149),
 (1.024,-.103,6.608,.612,.111),(1.409,-.07,6.69,.531,.085),
 (1.838,.025,6.837,.438,.067),(2.13,.174,7.049,.316,.047),
 (2.421,.304,7.391,.191,.029),(2.553,.357,7.601,.084,.019),(2.604,.378,7.718,.004,.005)]
for side in [-1,1]:
    for fin,name,material in [(flipper,'Göğüs yüzgeci','Pectoral'),(tail,'Kuyruk kanadı','Fluke')]:
        def cross(x,a):
            y,z,chord,h=spline(fin,x)
            w=(x-fin[0][0])/(fin[-1][0]-fin[0][0])
            q=cos(a)
            if fin is flipper:
                leading=(1-smooth(-.99,-.28,q))*smooth(1.44,1.79,x)*(1-smooth(3.94,4.47,x))
                z-=leading*(.056+.038*sin(x*28.+2*w))
                y+=.079*(1-q*q)*(1-w)+q*.116*(1-w)
            else:
                z+=.029*sin(27*x)*smooth(.79,1,q)*smooth(.12,.41,x)*(1-smooth(1.85,2.5,x))
                y+=.076*(1-q*q)*(1-w)+.044*q
            return (x*side,y+h*sin(a),z+q*chord),w,.5+.5*q
        loft(name,material,steps(fin,9),24,cross)
# Falcate dorsal sail and the little ridges descending along the peduncle.
dorsal=[(.698,2.135,.724,.188),(.807,2.266,.516,.149),(.889,2.348,.312,.077),
 (1.037,2.488,.17,.054),(1.195,2.621,.116,.035),(1.281,2.752,.061,.021),(1.307,2.819,.009,.003)]
def sail(y,a):
    z,half,r=spline(dorsal,y)
    return (r*cos(a),y,z+half*sin(a)),(y-.68)/.627,.5+.5*sin(a)
loft('Sırt yüzgeci','Dorsal',steps(dorsal,4),18,sail)
for j in range(7):
    z=2.82+j*.311
    _,y,_=place(z,0)
    r=.097*(1-.072*j)
    blob('Sırt sırası','Knuckle',(0,y-.019,z),(r*.48,r*.71,r*1.62),n=9)

# Joining per material preserves vertex attributes and orientation. The rig lives at the origin.
for key,mat in inks.items():
    bpy.ops.object.select_all(action='DESELECT')
    parts=[ob for ob in bpy.context.scene.objects if ob.type=='MESH' and ob.data.materials[0]==mat]
    for ob in parts:ob.select_set(True)
    if not parts:continue
    bpy.context.view_layer.objects.active=parts[0]
    if len(parts)>1:bpy.ops.object.join()
    parts[0].name=key
    parts[0].data.name='Yankı '+key
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/models/Yanki.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'public/whale.glb'),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False)
print('Rorqual',total,'triangles',len(bpy.context.scene.objects),'sections')
