"""Headless build or resume a reel. Flags documented by --help after Blender's --."""
import sys,os,time,json,argparse
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from stage import *
import optics, raven
P=argparse.ArgumentParser()
P.add_argument('reel',choices=list('ABCD'));P.add_argument('--size',type=int,default=960)
P.add_argument('--engine',choices=['CYCLES','EEVEE'],default='CYCLES')
P.add_argument('--samples',type=int,default=12);P.add_argument('--draft',action='store_true')
P.add_argument('--frames',type=str,default='');P.add_argument('--out',default='tests/look')
P.add_argument('--save',default='');P.add_argument('--open',default='');P.add_argument('--no-fx',action='store_true')
P.add_argument('--exposure',type=float,default=0);P.add_argument('--overwrite',action='store_true')
P.add_argument('--compress',action='store_true');P.add_argument('--view',default='')
a=P.parse_args(sys.argv[sys.argv.index('--')+1:])
sec=a.reel;lo,hi=dict(A=(0,20),B=(20,30),C=(30,50),D=(50,60))[sec]
start=time.monotonic()
engine='BLENDER_EEVEE' if a.engine=='EEVEE' else a.engine
out=D/a.out;out.mkdir(exist_ok=True,parents=True)
if a.open:
 b.ops.wm.open_mainfile(filepath=str(D/a.open))
 sc=b.context.scene
 sc.render.engine=engine;sc.render.resolution_x=a.size;sc.render.resolution_y=a.size*9//16;sc.render.resolution_percentage=100
 sc.eevee.taa_render_samples=a.samples;sc.cycles.samples=a.samples
 if engine=='CYCLES':
  prefs=b.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
  for d in prefs.devices:d.use=d.type=='METAL'
  sc.cycles.device='GPU'
else:
 b.ops.wm.read_factory_settings(use_empty=True)
 sc=optics.setup(a.size,engine,a.samples,sec)
 sc.name={'A':'01 | Canopy','B':'02 | Substrate','C':'03 | Ligature','D':'04 | Murmuration'}[sec]
 optics.space(sec)
 root=raven.build();camrig(lo,hi,root)
 import shutter
 shutter.apply(sc)
 if sec in "AC" and not a.draft:
  import portrait
  portrait.apply(sec)
 optics.stage_lights(root,sec);optics.fog(sec)
 if sec in 'AB':
  import forest,weather
  wood=forest.build(quality='draft' if a.draft else 'final');weather.rain(sec)
  import shafttest
  shafttest.beams()
  if sec=="A":
   weather.threshold()
   if not a.draft:
    import wingmist
    wingmist.build()
  if sec=='B' and not a.no_fx:
   import substrate
   substrate.build(wood,a.draft)
 if sec=='C' and not a.no_fx:
  import tether
  tether.build(root,a.draft)
  if not a.draft:
   import selene
   selene.build()
 if sec=='D' and not a.no_fx:
  import murmuration
  murmuration.build(root,a.draft)
# Keep independent Cycles shots isolated when jumping between macro and wide shots.
if engine=='CYCLES':sc.render.use_persistent_data=False
sc.view_settings.exposure+=a.exposure
sc.render.image_settings.color_depth='16' if a.size>=1920 else '8'
sc.render.filepath='//../frames/'+sec+'/BTR_'
sc.frame_set(fr(lo))
if a.view:
 exec((D/'src'/a.view).read_text(),globals())
if a.save:
 if (not sc.sequence_editor or not len(sc.sequence_editor.strips)) and (D/'score/mix.wav').exists():
  ed=sc.sequence_editor_create()
  ed.strips.new_sound('Score | Beyond the Render',str(D/'score/mix.wav'),1,1)
  sc.render.use_sequencer=False
 sc['Camera markers']='One camera per shot. Press Numpad 0 to see active lens.'
 sc['Time base']='24p, 60s | all reels use full-film frame numbers'
 for area in b.context.screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.region_3d.view_perspective='CAMERA'
   area.spaces.active.overlay.show_overlays=False
 b.ops.file.pack_all()
 b.ops.wm.save_as_mainfile(filepath=str(D/a.save),compress=a.compress)
print('READY',sec,round(time.monotonic()-start,3),len(sc.objects),'objects',flush=True)
def sequence(v):
 for r in v.split(','):
  if not r:continue
  if ':' not in r:yield int(r)
  else:
   q=list(map(int,r.split(':')))
   yield from range(q[0],q[1]+1,q[2] if len(q)>2 else 1)
for k in sequence(a.frames):
 path=out/('BTR_%04d.png'%k)
 if not a.overwrite and path.exists() and path.stat().st_size>4096:continue
 if not sc.frame_start<=k<=sc.frame_end:raise ValueError(k)
 now=time.monotonic();sc.frame_set(k);sc.render.filepath=str(path.with_suffix('.work.png'))
 print('BEGIN',k,sc.camera.name,flush=True)
 b.ops.render.render(write_still=True)
 os.replace(sc.render.filepath,path)
 rec=dict(frame=k,cam=sc.camera.name,engine=engine,samples=sc.cycles.samples if engine=="CYCLES" else sc.eevee.taa_render_samples,px=a.size,seconds=round(time.monotonic()-now,3),bytes=path.stat().st_size)
 with (out/'times.jsonl').open('a') as f:print(json.dumps(rec),file=f)
 print('SHOT',rec,flush=True)
