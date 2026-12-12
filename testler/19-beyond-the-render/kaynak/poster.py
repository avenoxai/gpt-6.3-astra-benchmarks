"""Print edition. Dedicated 2:3 camera, model, lights, eclipse and typeset geometry."""
import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from stage import *
import optics,raven
from weather import dust,stars
from tether import diamond
args=sys.argv[sys.argv.index('--')+1:]
size=int(args[0]);shot=int(args[1]);version=args[2];artonly='noletters' in args
final=size>1800
b.ops.wm.read_factory_settings(use_empty=True)
sc=optics.setup(size,'CYCLES' if final else 'BLENDER_EEVEE',96 if final else 44,'C')
sc.render.resolution_x=size;sc.render.resolution_y=size*3//2
sc.render.use_motion_blur=False
sc.name='Beyond the Render • plate '+version
sc.frame_end=1440;sc.frame_set(shot);sc.view_settings.exposure=.13
optics.space('C')
root=raven.build()
import feather_detail
feather_detail.build();sc.frame_set(shot)
rig=optics.stage_lights(root,'C')
for o in list(rig.children):
 if o.type=='LIGHT' and 'Chrysos' in o.name:o.hide_render=True
light('Auric rim','AREA',(-.36,.27,.42),(0,.23,.03),(1,.46,.128),22,.26)
light('Crown | moon','AREA',(.32,.39,.77),(0,.18,.08),(.73,.85,1),23,.38)
m=landmarks(tm(shot));head=V(m['head']);bite=V(m['beak']);eye=V(m['eye.R'])
gold=matte('Foil',(1,.495,.104),3.21,.86,.19)
ivory=matte('Vellum',(.94,.902,.79),1.72,.0,.92)
silver=matte('Moonstone',(.38,.62,.75),1.27,.3,.38)
cam=sc.camera=obj('Print plate',b.data.cameras.new('Print • 85mm'))
cam.data.lens=86;cam.data.sensor_fit='HORIZONTAL';cam.data.sensor_width=36;cam.data.clip_start=.001
target=V((0,.182,.036));cam.location=target+V((1.126,.027,.133))
if version in ('B','D'):
 target=V((0,.184,.021));cam.location=target+V((1.25,.34,.165))
cam.rotation_mode='QUATERNION';cam.rotation_quaternion=(target-cam.location).to_track_quat('-Z','Y')
cam.data.dof.use_dof=False
Wt=cam.data.sensor_width/cam.data.lens
def pl(x,y,z):
 return cam.location+cam.rotation_quaternion@V((x*Wt*z,y*Wt*z,-z))
# A circle of polished wire caught in the sky. Fine timescale around the limb.
def limb(r,a,z=1.76):return pl(.032+r*cos(a),.161+r*sin(a),z)
rng=random.Random(179);g=rng.uniform
for rr,thickness in [(.354,.0008),(.369,.00027),(.395,.00013)]:
 paths=[]
 for i in range(4):paths.append([limb(rr,(i+.008+.986*j/105)*pi*.5) for j in range(106)])
 lines('Ephemeris',paths,thickness,gold)
lines('Engraving',[[limb(.371,j*pi/120),limb(.371+(.020 if j%15==0 else .010 if j%3==0 else .004),j*pi/120)] for j in range(240)],.00019,silver,res=0)
stars((0,0,.08),3,19055)
dust('Eclipse dust',[(limb(g(.31,.59),g(0,tau),g(1.65,2.47)),g(.000037,.00073)) for j in range(2810)],gold)
# The pivot of the complete illustration is the tip where the real jaws meet.
def cubic(a,b,c,d,t):
 q=1-t;return a*q**3+3*q*q*t*b+3*q*t*t*c+t**3*d
path=[]
for a,c,d,e in [(pl(-.76,-.48,1.02),pl(-.33,-.017,.91),pl(.21,-.36,.93),bite),
                 (bite,pl(.465,.42,1.25),pl(.17,.6,1.39),pl(.535,.824,1.42))]:
 path.extend([cubic(a,c,d,e,i/100) for i in range(100)])
lines('Golden thread',[path],.00072,gold,res=3)
for i in [18,43,78,132,160,182]:
 o=diamond('Handle',gold,.0029);o.location=path[i];o.rotation_euler.y=.5
light('Bite | catchlight','POINT',bite+V((.035,.02,.013)),(0,0,0),(1,.52,.155),.48,.028)
def label(body,h,w,mat,spacing,z=.565,fine=True):
 d=b.data.curves.new(body,'FONT');d.body=body;d.align_x='CENTER';d.align_y='CENTER';d.space_character=spacing;d.size=1;d.resolution_u=32;d.fill_mode='BOTH'
 if fine:d.font=font
 d.materials.append(mat);o=obj(body,d);o.location=pl(0,h,z);o.rotation_mode='QUATERNION';o.rotation_quaternion=cam.rotation_quaternion
 b.context.view_layer.update()
 bb=[V(p) for p in o.bound_box];scale=Wt*z*w/(max(p.x for p in bb)-min(p.x for p in bb))
 o.scale=(scale,)*3
 return o
if not artonly:
 font=b.data.fonts.load(str(D/'assets/type/CormorantGaramond.ttf'));font.pack()
 label('BEYOND',-.371,.693,ivory,1.22)
 label('THE RENDER',-.511,.885,ivory,1.115)
 label('A N   A V E N O X   S H O R T   F I L M',-.647,.369,gold,1.06,fine=False)
 for sg in (-1,1):lines('Colophon',[[pl(sg*.221,-.649,.57),pl(sg*.325,-.649,.57)]],.000065,gold)
base=D/'tests'/'portrait' if 'proof' in args else D
path=base/('final' if final else 'tests/poster');path.mkdir(exist_ok=True,parents=True)
sc.render.filepath=str(path/(('Poster' if not artonly else 'Eclipse')+('_'+version+'_'+str(shot) if not final else '')+'.png'))
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA';area.spaces.active.overlay.show_overlays=False
if final:
 (base/'projects').mkdir(exist_ok=True,parents=True)
 b.ops.file.pack_all();b.ops.wm.save_as_mainfile(filepath=str(base/'projects'/('05_Poster.blend' if not artonly else '06_Eclipse.blend')))
b.ops.render.render(write_still=True)
