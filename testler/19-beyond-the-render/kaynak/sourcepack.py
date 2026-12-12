"""Create and verify the offline creative-source archive with clean, portable shot files."""
import zipfile,sys,os,json,hashlib
from pathlib import Path
D=Path(__file__).resolve().parents[1];os.chdir(D)
root='Beyond/'
pick={}
def add(path,arc=None):
 p=Path(path)
 if not p.is_file() or p.is_symlink():raise ValueError(p)
 name=arc or str(p)
 assert name not in pick
 pick[name]=p
def tree(path):
 for p in sorted(Path(path).rglob('*')):
  if not p.is_file() or any(x.startswith('.') or x=='__pycache__' for x in p.parts):continue
  if p.parts[:2]==('score','tests') and p.suffix not in ('.csv','.json'):continue
  if p.parts[:2]==('score','tests') and (p.name in ['broken.json','negative.json','control.json'] or len(p.parts)>3):continue
  add(p)
for folder in ('assets','score'):tree(folder)
for p in Path('src').glob('*.py'):
 if p.stem not in {'retakes','guard_reel','sourcepack','package_scenes','audio_reel'}:add(p)
for path in ['src/reel','src/print.zsh','breakdown/canopy.py','breakdown/character/turn.py','breakdown/character/verify.py','breakdown/character/verified.json','tests/raven/verify.py','tests/raven/verification.json','tests/raven/look.py','qa/check_master.py','qa/review.py','qa/proof.py','qa/camera.csv','qa/edit.json','qa/library.json','qa/grade.json','qa/portrait-A.json','qa/portrait-C.json','qa/portrait-change.json','logs/bench.jsonl']:add(path)
for path in ['qa/checkpoints.py','qa/compare_plates.py','qa/compare_edit.py','qa/suite/verified.json','qa/suite/suite.json','qa/focus.json','qa/actias.json','tests/actias/verify.py']:add(path)
for path in sorted(Path('qa').glob('0*.blend.json')):add(path)
for path in sorted(Path('tests/portable/projects').glob('*.blend')):add(path,'projects/'+path.name)
assert sum(k.startswith('projects/') for k in pick)==9
add('tests/finery/proof.json','qa/swallow-motion.json')
add('tests/coverts/checked.json','qa/feathers.json')
add('breakdown/character/atelier.py')
add('breakdown/character/studio_verify.py')
add('breakdown/character/studio.json')
add('breakdown/character/insert_verify.py')
add('breakdown/character/insert.json')
add('previews/Corvus.mp4')
add('previews/Animatic.mp4','previews/Animatic.mp4')
add('final/Goal.txt','Goal.txt')
add('KAYNAKLAR.md','BASLA.md')
out=Path(os.getenv('BTR_ARCHIVE',D/'final/Kaynaklar.zip'))
tmp=out.with_suffix('.work.zip')
if out.exists():raise FileExistsError(out)
print('Packing',len(pick),flush=True)
hashes=[]
with zipfile.ZipFile(tmp,'w',allowZip64=True) as z:
 for name,path in sorted(pick.items()):
  if name.startswith('/') or '..' in name.split('/'):raise ValueError(name)
  with path.open('rb') as f:hashes.append(hashlib.file_digest(f,'sha256').hexdigest()+'  '+name)
  comp=zipfile.ZIP_STORED if path.suffix.lower() in {'.blend','.zip','.mp4','.jpg','.png','.ogg'} else zipfile.ZIP_DEFLATED
  z.write(path,root+name,compress_type=comp,compresslevel=4 if comp==zipfile.ZIP_DEFLATED else None)
 z.writestr(root+'SHA256SUMS','\n'.join(hashes)+'\n')
with zipfile.ZipFile(tmp,'r') as z:
 assert not z.testzip()
 for row in hashes:
  key,n=row.split('  ',1)
  with z.open(root+n) as data:assert hashlib.file_digest(data,'sha256').hexdigest()==key,n
 assert z.getinfo(root+'src/reel').external_attr>>16 & 0o111
 assert len(z.namelist())==len(set(z.namelist()))==len(hashes)+1
print('Verified',len(hashes),'source files',tmp.stat().st_size,flush=True)
tmp.rename(out)
