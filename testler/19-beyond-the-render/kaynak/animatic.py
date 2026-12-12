"""Blender blocking pass, proxy geometry, original lens plot at 6 fps."""
import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from stage import *
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene;sc.render.engine='BLENDER_WORKBENCH'
sc.world=b.data.worlds.new("Slate");sc.world.color=(.032,.057,.09)
sh=sc.display.shading;sh.light='STUDIO';sh.color_type='MATERIAL';sh.show_cavity=True;sh.background_type='WORLD';sc.display.render_aa='FXAA'
sc.render.resolution_x=640;sc.render.resolution_y=360;sc.render.resolution_percentage=100
ink=matte('Ink',(.012,.02,.043));gris=matte('Glaze',(.055,.09,.145));lichen=matte('Lichen',(.06,.158,.118));gift=matte('Freedom',(1,.48,.045));ice=matte('Ash',(.52,.7,.82))
root=obj('Corvus')
ball('Body',(0,-.015,.012),(.093,.217,.096),ink,root);ball('Crown',(0,.225,.085),(.07,.078,.073),gris,root)
ball('Bill',(0,.305,.069),(.03,.065,.023),ink,root)
for sg in (-1,1):
 ball('Eye',(sg*.055,.248,.097),(.009,)*3,ice,root)
 wing=[(.05,.06,0),(.38,.113,.025),(.78,.025,.035),(.7,-.11,0),(.36,-.17,0),(.05,-.12,0)]
 w=mesh('Wing',[(x*sg,y,z) for x,y,z in wing],[(0,1,2,3,4,5)],gris,root)
 for k in range(1,1441,2):
  p=landmarks(tm(k))['tip.R'];key(w,'rotation_euler',k,(0,-sg*atan2(p[2],p[0]),0))
mesh('Fan',[(-.085,-.34,0),(0,-.41,0),(.085,-.34,0),(0,.04,0)],[(0,1,2,3)],ink,root)
camrig(0,60,root,False)
rng=random.Random(68)
trunks=[];limbs=[]
for i in range(315):
 y=-rng.uniform(.3,66);x=rng.choice([-1,1])*rng.uniform(2.7,24+.267*y);z=rng.uniform(9,22)
 trunks.append([(x,y,.1),(x,y,z)])
 for h in range(10):limbs.append([(x,y,3+h*(z-3)/10),(x+rng.uniform(-1.7,1.7),y-rng.random(),3.45+h*(z-3)/10)])
for o in [mesh('Earth',[(-24,0,0),(24,0,0),(6,-67,0),(-6,-67,0)],[(0,1,2,3)],lichen),lines('Forest',trunks,.24,lichen),lines('Branch',limbs,.027,lichen)]:
 hide_outside(o,0,27.5)
 for t,c in [(20,lichen),(23.2,ice),(25,gris)]:key(lichen,'diffuse_color',fr(t),c.diffuse_color[:])
wire=lines('Studios',[[(x,y,h) for x,y in [(-24,0),(24,0),(6,-67),(-6,-67)]] for h in range(9)]+trunks+limbs,.014,ice,closed=False)
hide_outside(wire,23.75,30)
path=lines('Path',[[route(28+.025*i) for i in range(720)]],.015,gift);hide_outside(path,30,44.5)
chain=lines('Bones',[[(-.68,0,.09),(0,.05,.12),(.68,0,.09)],[(0,-.2,.12),(0,.36,.065)]],.009,gift,root);hide_outside(chain,30,44.5)
worlds=[]
for j in range(400):
 a=rng.random()*tau;r=4+48*rng.random();p=(r*cos(a),rng.uniform(-10,100),r*sin(a))
 worlds.append(circle(p,rng.uniform(.4,2.5),28))
for o in [lines('Cages',worlds,.038,ice,closed=True),lines('Wake',[[(0,y,.8+sin(y)) for y in range(70)]],.07,gift)]:hide_outside(o,50,60)
sc.render.filepath=str(D/'previews'/'board'/'p_');sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=92
sc.frame_step=4;sc.frame_set(1)
b.ops.wm.save_as_mainfile(filepath=str(D/'projects'/'00_Animatic.blend'))
b.ops.render.render(animation=True)
