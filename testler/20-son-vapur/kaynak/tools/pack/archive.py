"""Build the portable source zip and make the quality journal browsable offline."""
from pathlib import Path
from urllib.parse import unquote
import hashlib, json, os, re, shutil, subprocess, sys, zipfile
src=Path.cwd().resolve()
out=Path(sys.argv[1]).expanduser().resolve()
assert (src/'qa'/'clock.jsonl').is_file() and out != src
def path(local):
    f=local.resolve()
    rel=f.relative_to(src)
    assert not local.is_symlink() and 'cache' not in rel.parts and 'node_modules' not in rel.parts
    assert f.is_file() and f.stat().st_size, rel
    return rel
roots=[Path(x) for x in ('QUALITY.md','qa/inner.json','qa/clock.jsonl','qa/r7/results.md','qa/r7/live-inner/trace.json','qa/r7/live-outer/trace.json','qa/v0/data.json')]
roots.extend(Path('qa/v0').glob('*.png'))
files=set()
while roots:
    f=roots.pop()
    name=path(f)
    if name in files: continue
    files.add(name)
    if f.suffix.lower()!='.md':continue
    for target in re.findall(r'\]\(([^)]+)\)',f.read_text()):
        ref=unquote(target.split('#')[0])
        if not ref or '://' in ref:continue
        p=(f.parent/ref)
        if p.is_dir():continue
        roots.append(p)
def sha(f):
    with f.open('rb') as h:return hashlib.file_digest(h,'sha256').hexdigest()
for name in sorted(files):
    f=out/'01-kurgu'/name
    f.parent.mkdir(parents=True,exist_ok=True)
    if not f.exists() or sha(f)!=sha(name):shutil.copy2(name,f)
    assert sha(f)==sha(name)
print(len(files),'quality sources checked',round(sum(f.stat().st_size for f in files)/1e6,1),'MB')
def tracked():
    return [Path(os.fsdecode(p)) for p in subprocess.check_output(['git','ls-files','-z']).split(b'\0') if p]
release=set()
for f in tracked():
    if len(f.parts)==1 or f.parts[0] in ('src','tools','public') or f.suffix in ('.ts','.py','.js','.mjs','.mts','.html','.sh','.blend','.glsl'):
        release.add(path(f))
for k in ('qa/inner.json','qa/clock.jsonl','qa/credits/THIRD-PARTY.txt','qa/r4/lab-g/tide-inner-8.json','qa/r4/rough/keys.json','qa/r6/actual/keys.json',
          'qa/r7/live-inner/keys.json','qa/r7/live-inner/reconstruction.json','qa/r7/live-outer/keys.json','qa/r7/live-outer/reconstruction.json','qa/perde/b/perde-handle.wav','qa/r5/pair-b/score.wav','qa/duman/lock.json','qa/halat/lock.json','qa/optic/ibre.json','qa/optic/balik.json','qa/kavsak/lock.json','tools/pack/archive.py'):
    release.add(path(Path(k)))
for k in ('qa/r1/lock/*.json','qa/r2/lock/*.json','qa/caption/balik/*.png','qa/v0/*'):
    release.update(path(f) for f in Path().glob(k) if f.is_file())
archive=out/'KAYNAK.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
    for f in sorted(release):z.write(f,'son-vapur/'+str(f))
    z.write('dist/THIRD-PARTY.txt','son-vapur/THIRD-PARTY.txt')
with zipfile.ZipFile(archive) as z:assert not z.testzip()
print(len(release)+1,'source files checked',round(archive.stat().st_size/1e6,1),'MB')
