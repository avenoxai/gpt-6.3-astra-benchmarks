"""Low-resolution editorial spot checks in the standalone edit, no changes to the file."""
from pathlib import Path
import bpy as b,sys
D=Path(__file__).resolve().parents[1]
s=b.context.scene
assert s.name.startswith('00 |')
s.render.resolution_percentage=15;s.render.image_settings.color_depth='8'
for sub in b.data.scenes:
 sub.render.resolution_percentage=15;sub.eevee.taa_render_samples=8;sub.cycles.samples=4;sub.render.use_motion_blur=False
 if sub.render.engine=='CYCLES':
  p=b.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.get_devices()
  for d in p.devices:d.use=d.type=='METAL'
for k in [97,542,1009,1294]:
 s.frame_set(k)
 s.render.filepath=str(D/f'qa/edit_{k:04d}.png')
 b.ops.render.render(write_still=True,scene=s.name)
 print('CHECKEDIT',k,flush=True)
