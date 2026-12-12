import bpy as b,json
from pathlib import Path
D=Path(__file__).resolve().parents[1]
ss=sorted(b.data.scenes,key=lambda s:s.name)
assert len(ss)==5
master=ss[0];ed=master.sequence_editor
q=[(o.name,o.frame_final_start,o.frame_final_end) for o in ed.strips if o.type=='SCENE']
assert sorted((a,z) for n,a,z in q)==[(1,481),(481,721),(721,1201),(1201,1441)]
sounds=[o for o in ed.strips if o.type=='SOUND']
assert len(sounds)==1 and sounds[0].sound.packed_file and sounds[0].frame_final_start==1 and sounds[0].frame_final_end==1441
assert not len(b.data.libraries)
assert all(i.packed_file for i in b.data.images if i.source=='FILE' and i.filepath)
for media in [*b.data.images,*b.data.sounds]:
 if not media.packed_file:continue
 assert media.filepath.startswith('//packed/'),media.filepath
 assert all(f.filepath==media.filepath for f in getattr(media,'packed_files',())),media.name
 name=Path(media.filepath).name
 source=D/'score'/name if name.endswith('.wav') else next((D/'assets').glob('*/'+name))
 assert media.packed_file.data==source.read_bytes(),source
result=dict(strips=q,packed_audio=sounds[0].sound.name,render_size=[master.render.resolution_x,master.render.resolution_y],shots=[],source_scene_count=len(ss)-1)
assert master.view_settings.view_transform=='AgX' and master.view_settings.look=='AgX - Medium High Contrast'
assert master.sequencer_colorspace_settings.name=='Linear Rec.709' and not master.view_settings.exposure
reel_exposures={}
for strip in ed.strips:
 if strip.type=='SCENE':
  assert abs(strip.color_multiply-2.0**strip.scene.view_settings.exposure)<1.e-6
  reel_exposures[strip.name]=strip.color_multiply
result['linear_exposure_multipliers']=reel_exposures
for s in ss[1:]:
 if s.render.engine=='CYCLES':assert not s.render.use_persistent_data
 b.context.window.scene=s
 assert s.render.resolution_x==3840 and s.render.resolution_y==2160 and s.render.fps==24
 for m in sorted(s.timeline_markers,key=lambda m:m.frame):
  s.frame_set(m.frame)
  assert s.camera==m.camera
  result['shots'].append((s.name,m.frame,m.name))
assert len(result['shots'])==19
for sc in ss:
 assert sc.render.filepath.startswith('//renders/')
 if sc==master:continue
 b.context.window.scene=sc
 ks=sorted(m.frame for m in sc.timeline_markers if m.camera)
 for f in ks:
  sc.frame_set(f)
  assert abs(sc.render.motion_blur_shutter-.009)<1e-5,(sc.name,f)
  sc.frame_set(f+1)
  if f==1315:
   for i,value in enumerate([.065,.142,.211,.274,.31],1):
    sc.frame_set(f+i)
    assert abs(sc.render.motion_blur_shutter-value)<1e-5,(sc.name,f+i)
  else:assert abs(sc.render.motion_blur_shutter-.31)<1e-5,(sc.name,f+1)
  if f>sc.frame_start:
   sc.frame_set(f-1)
   assert abs(sc.render.motion_blur_shutter-.009)<1e-5
 sc.frame_set(sc.frame_end)
 assert abs(sc.render.motion_blur_shutter-.009)<1e-5
result['exposure_at_38_shot_boundaries_verified']=True
result['output_paths']=[sc.render.filepath for sc in ss]
print('VERIFIED',result)
(D/'qa'/'edit.json').write_text(json.dumps(result,indent=2,ensure_ascii=False))
