import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from shutter import apply
import bpy as b
src=Path(b.data.filepath);sc=b.context.scene
endpoints=apply(sc);assert len(endpoints)>1
for p in endpoints:
 sc.frame_set(p)
 assert abs(sc.render.motion_blur_shutter-.009)<1e-5
 if p+1 not in endpoints and p<sc.frame_end:
  sc.frame_set(p+1);assert abs(sc.render.motion_blur_shutter-(.065 if p==1315 else .31))<1e-5
sc.frame_set(sc.frame_start)
print('Reopen',src,endpoints,flush=True)
b.ops.wm.save_as_mainfile(filepath=str(src.parent/'retime'/src.name))
