"""The parent keeps the original inode locked until the entire process group exits."""
import os,sys,fcntl,subprocess as sp,time,shutil,re,json,signal,contextlib,pathlib
LOCK=pathlib.Path(os.getenv('ALPS_LOCK','~/Documents/Codex/2026-12-11/se/work/threejs-batch.lock'))
def read(*args):
    return sp.check_output(args, text=True,stderr=sp.DEVNULL)
def pressure():
    free=shutil.disk_usage('.').free/2**30
    mem=int(re.findall(r'(\d+)%',read('memory_pressure','-Q'))[-1])
    gpu=re.findall(r'"Device Utilization %"=(\d+)',read('ioreg','-r','-c','AGXAccelerator','-l'))
    return dict(gib=round(free,3),ram_pct=mem,gpu=int(gpu[0]) if gpu else -1,load=round(os.getloadavg()[0],2))
def ok(p):
    return p["gib"]>=5.12 and p["ram_pct"]>=13 and p["load"]<os.cpu_count()*1.05 and p["gpu"]<88
@contextlib.contextmanager
def lease(action):
    print(time.strftime('%H:%M:%S'),action,'waiting',flush=True,file=sys.stderr)
    while True:
        f=LOCK.open('rb')
        fcntl.flock(f,fcntl.LOCK_EX)
        p=pressure()
        print(time.strftime('%H:%M:%S'),action,p,flush=True,file=sys.stderr)
        if ok(p):break
        f.close();time.sleep(14)
    try:
        yield f
    finally:
        f.close()
def job(args,**kw):
    with lease(str(args[0])) as f:
        sp.run(args,check=True,pass_fds=(f.fileno(),),**kw)
if __name__=='__main__':
    os.nice(16)
    job(sys.argv[1:])
