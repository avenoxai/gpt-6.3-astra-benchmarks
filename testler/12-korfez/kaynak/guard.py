import fcntl,subprocess,sys,os
with open('~/Documents/Codex/2026-12-11/se/work/threejs-batch.lock','r+') as lk:
 print("Waiting...",flush=True)
 fcntl.flock(lk,fcntl.LOCK_EX)
 print('Locked',flush=True)
 os.nice(15)
 try:
  r=subprocess.run(sys.argv[1:])
 finally:
  fcntl.flock(lk,fcntl.LOCK_UN)
  print('Released',flush=True)
 sys.exit(r.returncode)
