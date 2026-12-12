"""Promote measured camera-boundary retakes and retain originals under tests for comparison."""
from pathlib import Path
import sys,os,shutil,json,subprocess as sp,csv
from dispatch import D,render,good
os.chdir(D)
def keep(old,new,tag):
 safe=D/'tests'/'long-exposure'/tag/old.name
 safe.parent.mkdir(parents=True,exist_ok=True)
 if not safe.exists():os.link(old,safe)
 if old.samefile(new):return
 tmp=old.with_name(old.name+'.retake')
 if not tmp.exists():os.link(new,tmp)
 os.replace(tmp,old)
def projects():
 for ch,(name,a,z,engine,samples) in render.items():
  fresh=D/'projects/retime'/(name+'.blend')
  assert fresh.exists()
  sp.run(['blender','-b',str(fresh),'--python-exit-code','1','-P','src/inspect_reel.py'],check=True)
 for ch,(name,*_) in render.items():
  keep(D/'projects'/(name+'.blend'),D/'projects/retime'/(name+'.blend'),'projects')
def reshoot(ch,allframes=False):
 name,a,z,engine,samples=render[ch]
 boundary=[int(row[k]) for row in csv.DictReader(open('qa/camera.csv')) for k in ('first','last') if a<=int(row[k])<=z]
 if not allframes and ch in 'CD':boundary={'C':[1200],'D':[1405,1440]}[ch]
 base=D/'tests/retime'/ch
 missing=[k for k in boundary if not good(base/f'BTR_{k:04}.png')]
 if missing:
  sp.run(['src/reel',ch,'--open','projects/retime/'+name+'.blend','--size','3840','--samples',str(samples),'--engine',engine,'--out','tests/retime/'+ch,'--frames',','.join(map(str,missing))],check=True)
 assert all(good(base/f'BTR_{k:04}.png') for k in boundary)
 for k in boundary:
  path=D/'frames'/ch/f'BTR_{k:04}.png'
  assert good(path), path
  keep(path,base/path.name,ch)
 print('Accepted retakes',ch,boundary)
if __name__=='__main__':
 if sys.argv[1]=='scenes':projects()
 else:
  for ch in sys.argv[1]:reshoot(ch)
