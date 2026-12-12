"""Rebuild the editable scenes from scripts, separately from the supplied .blend files."""
from pathlib import Path
import subprocess,sys,os,argparse
from dispatch import D,render
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('reels',nargs='?',default='ABCD',help='A, B, C, D or a combination')
ap.add_argument('--target',default='rebuilt')
args=ap.parse_args()
assert args.reels and all(t in render for t in args.reels)
target=D/args.target
if target.resolve()==(D/'projects').resolve():raise SystemExit('Use a new output directory.')
target.mkdir(parents=True,exist_ok=True)
for t in dict.fromkeys(args.reels):
 name,first,last,engine,n=render[t];dest=target/(name+'.blend')
 if dest.exists():raise FileExistsError(dest)
 subprocess.run(['blender','-b','--factory-startup','--python-exit-code','1','-P','src/director.py','--',t,'--engine',engine,'--size','3840','--samples',str(n),'--compress','--out',str(target/'test'),'--save',str(dest)],cwd=D,check=True)
 subprocess.run(['blender','-b',dest,'--python-exit-code','1','-P','src/inspect_reel.py'],cwd=D,check=True,env={**os.environ,'BTR_REPORT_DIR':str(target/'reports')})
