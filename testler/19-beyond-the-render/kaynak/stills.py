"""Curated 4K frames and an independent 8K Blender print pass. Source rasters are never rescaled."""
from pathlib import Path
import hashlib,sys,struct,shutil,json,subprocess as sp,os
from dispatch import D,render,good
os.chdir(D)
frames={1:'Orman',478:'Kadraj',660:'Tel kafes',707:'Dağılma',771:'İskelet',1009:'Kavrayış',1076:'Sessizlik',1298:'İlk kafes',1403:'Dalga',1434:'Uçuş'}
home=D/'final'/'Kareler'
def plate8(path):
 if not path.is_file():return False
 with path.open('rb') as f:
  h=f.read(29);f.seek(-12,2);tail=f.read()
 return h[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>IIBB',h[16:26])==(7680,4320,16,2) and tail[4:8]==b'IEND'
def draw(tag):
 name,a,z,eng,n=render[tag]
 need=[k for k in frames if a<=k<=z and not plate8(D/'frames/press'/f'BTR_{k:04}.png')]
 if not need:return
 args=['src/reel',tag,'--engine',eng,'--size','7680','--samples',str(max(n,96)),'--open','projects/'+name+'.blend','--out','frames/press','--frames',','.join(map(str,need))]
 if tag=="C":args+=["--view","print_optics.py"]
 sp.run(args,check=True)
 assert all(plate8(D/'frames/press'/f'BTR_{k:04}.png') for k in need)
def digest(path):
 with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def collect(printing):
 images=[]
 target=home/('8K' if printing else '4K');target.mkdir(exist_ok=True,parents=True)
 for i,(k,tag) in enumerate(frames.items(),1):
  src=D/'frames'/('press' if printing else 'edit')/f'BTR_{k:04}.png'
  assert (plate8(src) if printing else good(src)),src
  out=target/f'{i:02} {tag} {k:04}.png'
  if not out.exists():shutil.copy2(src,out)
  check=digest(src);assert digest(out)==check
  sp.run(['ffmpeg','-v','error','-nostdin','-xerror','-i',out,'-f','null','-'],check=True)
  images.append(dict(frame=k,file=out.name,sha256=check))
 assert len(list(target.glob('*.png')))==10
 (D/'qa'/('press.json' if printing else 'stills.json')).write_text(json.dumps(images,ensure_ascii=False,indent=2))
 print('VERIFIED',target,len(images),flush=True)
if __name__=='__main__':
 for job in sys.argv[1:]:
  if job=='4k':collect(False)
  elif job=='8k':collect(True)
  else:
   for tag in job:draw(tag)
