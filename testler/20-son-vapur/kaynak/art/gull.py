"""Build the yellow-legged gull in a fresh Blender process.
Metres. Forward is Blender +Y, Z up. Three conversion is (x,z,-y).
The game bends the shoulder, wrist and tips at separate phases.
"""
from pathlib import Path
from math import sin, cos, pi
import bpy, json
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, rgb):
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple((v/255.)**2.2 for v in bytes.fromhex(rgb))+(1.,)
    return m
white=mat('Kar','fcfaf1')
slate=mat('Sırt','a6b8c7')
ink=mat('Uç','1e2230')
gold=mat('Gaga','f4a342')
red=mat('Kırmızı leke','bf3d26')

def geometry(name,verts,faces,material):
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    me.materials.append(material)
    me.update()
    ob=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(ob)
    for face in me.polygons: face.use_smooth=True
    return ob

def spindle(name,profile,material,segments=12):
    vs=[];fs=[]
    for j,(y,z,rx,rz) in enumerate(profile):
        for i in range(segments):
            angle=2*pi*i/segments
            vs.append((rx*cos(angle),y,z+rz*sin(angle)))
            if j:
                a=(j-1)*segments+i
                b=(j-1)*segments+(i+1)%segments
                fs.append((a,a+segments,b+segments,b))
    return geometry(name,vs,fs,material)

spindle('Gövde',[(-.302,.015,.001,.001),(-.22,.012,.045,.035),(-.12,0,.073,.068),(-.02,0,.099,.084),(.062,.006,.091,.083),(.124,.021,.063,.062),(.198,.049,.04,.035),(.222,.05,.001,.001)],white,16)
spindle('Baş',[(.094,.035,.004,.004),(.138,.062,.044,.046),(.18,.065,.059,.058),(.212,.066,.049,.05),(.239,.06,.024,.025),(.245,.06,.001,.001)],white)
spindle('Gaga',[(.212,.061,.021,.014),(.249,.061,.019,.012),(.31,.05,.012,.012),(.324,.04,.006,.009),(.326,.032,.001,.001)],gold,9)
spindle('Gaganın ucu',[(.287,.042,.009,.006),(.307,.041,.013,.006),(.314,.04,.007,.002)],red,8)
spindle('Sırt',[(-.235,.041,.012,.002),(-.13,.051,.059,.014),(-.036,.06,.085,.026),(.049,.068,.068,.017),(.106,.085,.003,.001)],slate)
for side in [-1,1]:
    b=spindle('Göz',[(.193,.078,.001,.001),(.201,.078,.006,.007),(.209,.078,.001,.001)],ink,8)
    b.location.x=.0515*side

def foil(name,rings,side,material):
    vs=[];fs=[];n=8
    for j,(span,y,z,chord,h) in enumerate(rings):
        for i in range(n):
            a=2*pi*i/n
            vs.append((side*span,y+cos(a)*chord,z+sin(a)*h+.008*(1-abs(cos(a)))))
            if j:
                p=(j-1)*n+i;q=(j-1)*n+(i+1)%n
                ids=[p,q,q+n,p+n]
                fs.append(ids if side==1 else list(reversed(ids)))
    geometry(name,vs,fs,material)

for side in [-1,1]:
    foil('Omuz',[(.034,.002,.04,.114,.024),(.132,-.006,.068,.128,.025),(.301,.035,.122,.118,.02),(.408,.045,.132,.085,.014),(.519,-.011,.117,.047,.009),(.583,-.078,.101,.009,.002)],side,slate)
    foil('Kanat altı',[(.033,0,.034,.105,.023),(.138,.001,.055,.125,.024),(.295,.04,.108,.111,.02),(.408,.045,.123,.083,.012),(.52,-.008,.11,.044,.006)],side,white)
    for k in range(7):
        y=.025-k*.022
        s=.395-k*.013
        tip=.762-k*.035
        z=.131-.004*k
        foil('Telek',[(s,y,z,.029,.006),(.491-k*.015,y-.018,z-.019,.041,.007),(tip-.075,y-.101,z-.072,.019,.005),(tip,y-.16,z-.107,.002,.001)],side,ink if k<4 else slate)
        if k<3: foil('Telek akı',[(tip-.043,y-.12,z-.077,.013,.006),(tip-.018,y-.147,z-.095,.009,.005),(tip,y-.16,z-.107,.001,.001)],side,white)
    foil('Kuyruk',[(0.,-.239,.017,.12,.014),(.059,-.253,.021,.111,.012),(.121,-.269,.029,.046,.003),(.129,-.279,.028,.002,.001)],side,white)

bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/models/Marti.blend'),compress=True)
xyz=[];rgb=[];norm=[];idx=[]
for ob in bpy.context.scene.objects:
    me=ob.data
    me.calc_loop_triangles()
    n=len(xyz)//3
    for v in me.vertices:
        for a,ar in [(ob.matrix_world@v.co,xyz),(v.normal,norm)]:
            ar.extend([round(a.x,5),round(a.z,5),round(-a.y,5)])
        rgb.extend([round(c,5) for c in me.materials[0].diffuse_color[:3]])
    for f in me.loop_triangles:idx.extend([i+n for i in f.vertices])
(ROOT/'src/air/gull.json').write_text(json.dumps(dict(xyz=xyz,rgb=rgb,norm=norm,idx=idx),separators=(',',':')))
print('Martı',len(xyz)//3,'vertex',len(idx)//3,'triangles')
