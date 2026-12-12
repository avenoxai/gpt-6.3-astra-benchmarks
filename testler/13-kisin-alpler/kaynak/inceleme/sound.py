import subprocess as sp, numpy as np, os, wave, sys
a=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-threads','1','-i',os.environ['REF'],'-vn','-t','60','-ar','16000','-ac','1','-f','f32le','-']),dtype='f').reshape(-1)
if len(sys.argv)>1:
    seg=np.concatenate([a[round(float(t)*16000):round((float(t)+2.6)*16000)] for t in sys.argv[1:]])
    f=wave.open(sys.stdout.buffer,'wb'); f.setparams((1,2,16000,0,'NONE','NONE')); f.writeframes((seg*31500).clip(-32767,32767).astype('<i2').tobytes()); f.close(); quit()
for t in range(60):
    b=a[t*16000:(t+1)*16000]
    spec=abs(np.fft.rfft(b*np.hanning(len(b))))**2
    pk=np.where((spec[1:-1]>spec[2:])&(spec[1:-1]>spec[:-2]))[0]+1
    q=pk[np.argsort(spec[pk])[::-1][:7]]
    db=lambda n: round(10*np.log10(n+1e-12))
    print(t, [db(np.mean(x*x)) for x in np.split(b,4)],q.tolist(),[db(sum(spec[j:k])/1e8) for j,k in [(10,90),(90,300),(300,1000),(1000,4000),(4000,7900)]])
