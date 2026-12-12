"""Resumable queue. No project or image is overwritten, incomplete work is kept for inspection."""
import subprocess as sp,time,os,sys,struct,json,datetime,shutil,statistics
from pathlib import Path
D=Path(__file__).resolve().parents[1]
os.chdir(D)
render={
'A':('01_Canopy',1,480,'EEVEE',80),
'B':('02_Substrate',481,720,'EEVEE',48),
'C':('03_Ligature',721,1200,'CYCLES',20),
'D':('04_Murmuration',1201,1440,'EEVEE',96)}
def good(path):
 try:
  with path.open('rb') as f:
   head=f.read(29);f.seek(-12,2);end=f.read()
  return head[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>IIB',head[16:25])==(3840,2160,16) and end[4:8]==b'IEND'
 except (FileNotFoundError,OSError):return False
def stamp(*msg):print(datetime.datetime.now().isoformat(timespec='seconds'),*msg,flush=True)
def check(reel):
 n,a,b,e,q=render[reel];p=D/'frames'/reel
 return [k for k in range(a,b+1) if not good(p/f'BTR_{k:04d}.png')]
def run(reel,chosen=None):
 n,a,b,e,q=render[reel]
 missing=check(reel)
 if chosen:missing=[k for k in chosen if k in missing]
 if not missing:return
 # A 3840 x 2160 RGB16 frame is 47.46 MiB before PNG compression.
 # Allow 50 MiB per pending image and room for the final video encodes.
 needed=len(missing)*(50<<20)+(8<<30)
 free=shutil.disk_usage(D).free
 if free<needed:
  raise SystemExit(f'{reel}: {len(missing)} pending frames require {needed/2**30:.2f} GiB, {free/2**30:.2f} GiB free. Resume after making space.')
 path=D/'frames'/reel
 for k in missing:
  fn=path/f'BTR_{k:04d}.png'
  if fn.exists():raise RuntimeError(f'Damaged file {fn}. Review before re-render')
 args=['src/reel',reel,'--engine',e,'--size','3840','--samples',str(q),'--open','projects/'+n+'.blend','--out','frames/'+reel,'--frames',','.join(map(str,missing))]
 log=D/'logs'/(n+'-'+datetime.datetime.now().strftime('%H%M%S')+'.log')
 stamp('Launch',reel,len(missing),log)
 with log.open('w') as f:
  proc=sp.Popen(args,stdout=f,stderr=sp.STDOUT)
  stamp('Blender pid',proc.pid)
  result=proc.wait()
 remainder=set(check(reel))&set(missing)
 if result or remainder:
  stamp('INCOMPLETE',result,len(remainder));return False
 warnings=[x for x in log.read_text(errors='replace').splitlines() if 'Error:' in x or 'Traceback' in x]
 stamp('Finished',reel,len(missing),'warnings',len(warnings))
 return True
def progress():
 for tag,(n,a,b,e,q) in render.items():
  p=D/'frames'/tag;log=p/'times.jsonl'
  data=[json.loads(l) for l in log.read_text().splitlines() if l.endswith('}')] if log.exists() else []
  samples=[v['seconds'] for v in data[-24:]]
  rows=[v for v in data if v.get('px')==3840]
  stamp(tag,len(list(p.glob('BTR_????.png'))),b-a+1,'last',rows[-1]['frame'] if rows else '-', 'recent median',round(statistics.median(samples),2) if samples else '-')
if __name__=='__main__':
 mode=sys.argv[1]
 if mode=='status':progress()
 elif mode=='after':
  pid=int(sys.argv[2])
  def live():
   p=sp.run(['ps','-p',str(pid),'-o','stat=,command='],capture_output=True,text=True)
   return p.returncode==0 and 'Blender' in p.stdout and 'src/director.py -- A' in p.stdout and 'frames/A' in p.stdout and not p.stdout.lstrip().startswith('Z')
  if live():
   stamp('Awaiting active Canopy PID',pid)
   while live():time.sleep(15)
  stamp('Canopy process ended, checking all frames')
  if check('A'):run('A')
  if check('A'):raise SystemExit('Canopy gap')
  # Check key shots in the hardest lighting and motion conditions before rendering through.
  run('C',[741,842,981,1009,1067,1076,1133,1144,1168,1200])
  run('D',[1212,1258,1276,1298,1313,1329,1355,1376,1403,1405,1424,1440])
  for reel in 'BCD':
   if run(reel) is False:stamp('Inspect reel',reel)
   progress()
  residual={r:check(r) for r in 'ABCD'}
  if any(residual.values()):raise SystemExit(str(residual))
  stamp('1440 complete PNGs. Full decode is separate.')
 else:
  for tag in mode:
   if run(tag) is False:raise SystemExit(f'Reel {tag} failed. Check logs before resuming.')
