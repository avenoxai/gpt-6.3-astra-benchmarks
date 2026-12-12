# Open an authored file in a clean Blender process and check everything needed to render it.
from pathlib import Path
import bpy as b, sys, json, os
D=Path(__file__).resolve().parents[1]
sc=b.context.scene
reel=Path(b.data.filepath).name
out=dict(source=reel,scene=sc.name,native_objects=len(sc.objects),engine=sc.render.engine,frame_start=sc.frame_start,frame_end=sc.frame_end,fps=sc.render.fps/sc.render.fps_base,
 size=[sc.render.resolution_x,sc.render.resolution_y,sc.render.resolution_percentage],markers=[(m.frame,m.camera.name) for m in sc.timeline_markers if m.camera],lights=len(b.data.lights),
 armatures={r.name:len(r.bones) for r in b.data.armatures},material_count=len(b.data.materials),
 packed_images=[i.name for i in b.data.images if i.packed_file],packed_sounds=[i.name for i in b.data.sounds if i.packed_file],
 missing=[i.name for i in list(b.data.images)+list(b.data.sounds)+list(b.data.fonts) if not i.packed_file and i.filepath and i.filepath!='<builtin>' and not Path(b.path.abspath(i.filepath)).exists()],
 nodegroups=[q.name for q in b.data.node_groups], keydata=len(b.data.actions))
out['cameras']=[]
for f,c in sorted(out['markers']):
 sc.frame_set(f);out['cameras'].append((f,sc.camera.name,round(sc.camera.data.lens,3),sc.camera.data.dof.use_dof))
 assert c==sc.camera.name,(c,f,sc.camera.name)
out['ok']=out['fps']==24 and out['size']==[3840,2160,100] and bool(out['packed_sounds']) and bool(out['armatures']) and not out['missing'] and len(out['markers'])>0
report_folder=Path(os.getenv('BTR_REPORT_DIR',D/'qa'));report_folder.mkdir(exist_ok=True,parents=True)
(report_folder/(reel+'.json')).write_text(json.dumps(out,ensure_ascii=False,indent=2))
print(json.dumps(out,ensure_ascii=False))
assert out['ok'], out
