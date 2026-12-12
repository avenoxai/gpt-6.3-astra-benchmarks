"""Copy editable extras with relative media paths. Never write to the working .blends."""
from pathlib import Path
import bpy as b, json
D=Path(__file__).resolve().parents[1]
library=D/'tests'/'portable'/'projects'
library.mkdir(parents=True,exist_ok=True)
names=['00_Animatic','01_Canopy','02_Substrate','03_Ligature','04_Murmuration','05_Poster','06_Eclipse','07_Corvus','Raven']
report=[]
def media():
 assets={}
 for a in [*b.data.images,*b.data.sounds,*b.data.fonts]:
  if not a.filepath or a.filepath=='<builtin>':continue
  if not a.packed_file and getattr(a,'source','FILE')!='FILE':continue
  pa=Path(a.filepath)
  assert a.packed_file,pa
  if pa.suffix.lower()=='.wav':rel='score/mix.wav'
  else:
   matches=list((D/'assets').glob('*/'+pa.name))
   assert len(matches)==1,pa
   rel=matches[0].relative_to(D).as_posix()
  assert (D/rel).is_file()
  assets[a]='//../'+rel
 return assets
for name in names:
 source=D/'projects'/(name+'.blend')
 dest=library/source.name
 if not dest.exists():
  b.ops.wm.open_mainfile(filepath=str(source))
  for a,rel in media().items():
   if hasattr(a,'filepath_raw'):a.filepath_raw=rel
   else:a.filepath=rel
   for pf in getattr(a,'packed_files',()):pf.filepath=rel
   assert a.packed_file,a
  for sc in b.data.scenes:sc.render.filepath='//renders/'+name+'/BTR_'
  b.ops.wm.save_as_mainfile(filepath=str(dest),compress=True,relative_remap=False)
 b.ops.wm.open_mainfile(filepath=str(dest))
 paths=media()
 assert not b.data.libraries
 for a,rel in paths.items():assert a.filepath==rel and a.packed_file,(a.name,a.filepath,rel)
 for a,rel in paths.items():
  assert all(pf.filepath==rel for pf in getattr(a,"packed_files",())),a
  assert a.packed_file.data==(D/rel[5:]).read_bytes()
 sc=b.context.scene
 assert sc.render.filepath.startswith('//renders/')
 item=dict(project=name,objects=len(sc.objects),packed=list(paths.values()),output=sc.render.filepath)
 print('PORTABLE',item,flush=True)
 report.append(item)
(D/'qa'/'library.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
