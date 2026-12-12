import os,fcntl,subprocess as sp,sys,pathlib,time,shutil,ctypes,re,json
os.nice(15)
parent=pathlib.Path('~/Documents/Codex/2026-12-11/se/work')
def check():
 while 'QUEUE END' not in (parent/'queue.log').read_text() or shutil.disk_usage('.').free<5*2**30:
  print('waiting on queue or disk',flush=True);time.sleep(30)
check()
lib=ctypes.CDLL('/usr/lib/libSystem.B.dylib')
lib.mach_host_self.restype=ctypes.c_uint
def cpu():
 v=(ctypes.c_uint*4)();n=ctypes.c_uint(4)
 lib.host_statistics(lib.mach_host_self(),3,ctypes.byref(v),ctypes.byref(n))
 return list(v)
prev=cpu()
def sample():
 global prev
 cur=cpu();t=[(a-b)%2**32 for a,b in zip(cur,prev)];prev=cur
 busy=round(100*(1-t[2]/max(1,sum(t))))
 press=int(sp.check_output(['sysctl','-n','kern.memorystatus_vm_pressure_level']))
 gpus=re.findall(rb'"Device Utilization %"=(\d+)',sp.check_output(['ioreg','-r','-d','1','-c','IOAccelerator']))
 gpu=max([int(a) for a in gpus]+[0])
 disk=round(shutil.disk_usage('.').free/2**30,3)
 delay=500 if busy>87 or press>=2 or gpu>=97 else 130 if busy>72 or gpu>=85 else 35 if busy>59 or gpu>=70 else 5
 info=dict(cpu=busy,gpu=gpu,pressure=press,disk=disk,delay=delay)
 pathlib.Path('health.tmp').write_text(json.dumps(info));os.replace('health.tmp','health.json')
 return info
with (parent/'threejs-batch.lock').open('a+') as fd:
 print('awaiting exclusive lock',time.ctime(),flush=True)
 fcntl.flock(fd,fcntl.LOCK_EX)
 check()
 print('exclusive',time.ctime(),flush=True)
 time.sleep(.27);print(sample(),flush=True)
 child=sp.Popen(sys.argv[1:])
 i=0
 try:
  while child.poll()==None:
   try:child.wait(timeout=3)
   except sp.TimeoutExpired:
    info=sample()
    if i%5==0:print(time.strftime('%T'),info,flush=True)
    i+=1
 finally:child.wait()
 print('released',time.ctime(),flush=True);sys.exit(child.returncode)
