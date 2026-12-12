"""Render one native UHD checkpoint from each shot of the combined, editable 3D timeline.
Keep the same lighting, sampling, time base and post-production settings as the loaded project.
"""
from pathlib import Path
import bpy as b,sys,csv,os
D=Path(__file__).resolve().parents[1]
folder=Path(os.getenv('CHECKPOINTS',D/'qa/live'))
folder.mkdir(parents=True,exist_ok=True)
s=b.context.scene
assert s.name.startswith('00 | ') and s.view_settings.view_transform=='AgX'
representative=[1,97,177,296,478,542,660,707,771,828,904,1009,1040,1076,1153,1225,1298,1403,1434]
shots=list(csv.DictReader((D/'qa/camera.csv').open()))
assert len(shots)==len(representative)==19
for x,shot in zip(representative,shots):assert int(shot['first'])<=x<=int(shot['last'])
for sc in b.data.scenes:
 assert sc.render.resolution_percentage==100 and sc.render.resolution_x==3840 and sc.render.resolution_y==2160
 sc.render.use_persistent_data=False
 if sc.render.engine=='CYCLES':
  prefs=b.context.preferences.addons['cycles'].preferences
  try:prefs.compute_device_type='METAL'
  except TypeError:pass
  prefs.get_devices()
  for d in prefs.devices:d.use=d.type!='CPU'
  sc.cycles.device='GPU' if any(x.use for x in prefs.devices) else 'CPU'
s.render.image_settings.color_depth='16';s.render.image_settings.file_format='PNG'
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def selected():
 if not args:
  yield from representative
 for item in args:
  if ':' in item:
   begin,end=map(int,item.split(':'));yield from range(begin,end+1)
  else:yield int(item)
for k in selected():
 if not 1<=k<=1440:raise ValueError(k)
 file=folder/f'BTR_{k:04d}.png'
 if file.exists() and file.stat().st_size>50000:continue
 # Blender reads some nested render settings before advancing the scene strip.
 # Evaluate the active reel at the requested time before starting the master.
 active=next(strip for strip in s.sequence_editor.strips if strip.type=='SCENE' and strip.frame_final_start<=k<strip.frame_final_end)
 b.context.window.scene=active.scene
 active.scene.frame_set(k)
 b.context.view_layer.update()
 b.context.window.scene=s
 s.frame_set(k)
 s.render.filepath=str(file.with_suffix('.work.png'))
 print('CHECKPOINT',k,flush=True)
 b.ops.render.render(write_still=True,scene=s.name)
 os.replace(s.render.filepath,file)
print('CHECKPOINTS COMPLETE',flush=True)
