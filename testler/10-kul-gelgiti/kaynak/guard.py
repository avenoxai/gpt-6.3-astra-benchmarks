import os, time, fcntl, sys, subprocess, pathlib
root=pathlib.Path('~/Documents/Codex/2026-12-11/se/work')
os.nice(17)
while 'QUEUE END' not in (root/'queue.log').read_text():
    time.sleep(30)
print('Queue closed, waiting for lock',flush=True)
with open(root/'threejs-batch.lock','a+') as fd:
    fcntl.flock(fd,fcntl.LOCK_EX)
    print('Exclusive lock',time.ctime(),flush=True)
    try:
        code=subprocess.call(sys.argv[1:],pass_fds=(fd.fileno(),))
    finally:
        fcntl.flock(fd,fcntl.LOCK_UN)
    sys.exit(code)
