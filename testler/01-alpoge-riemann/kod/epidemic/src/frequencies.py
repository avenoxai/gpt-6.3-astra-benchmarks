import subprocess,numpy as np
from scipy.ndimage import gaussian_filter1d
def read(s):
 q=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',s,'-ac','1','-ar','48000','-f','f32le','pipe:1'])
 return np.pad(np.frombuffer(q,dtype='<f4'),4096)
d=read('v4/voice/dialogue.wav')
m=read('epidemic/ses/film.wav')
B=np.geomspace(42,12400,129)
result=[]
for i in range(1200):
 n=4096+i*800
 window=m[n-2048:n+2048]*np.hanning(4096)
 sp=(abs(np.fft.rfft(window))/1024)**2
 f=np.interp(np.geomspace(42,12400,128),np.arange(2049)*48000/4096,sp)
 values=np.clip((10*np.log10(f+1e-10)+56)/45,0,1)**1.42
 voice=d[n-3072:n+3072].reshape(128,48)
 v=np.sqrt((voice**2).mean(axis=1))
 freq=np.sqrt([sp[3:13].sum(), sp[13:51].sum(), sp[51:248].sum(), sp[248:1024].sum()])
 result.append(np.r_[values,np.clip(v*2.58,0,1),freq])
z=np.stack(result)
z[:,0:128]=gaussian_filter1d(z[:,0:128],.94,axis=1)
z[:,0:128]=gaussian_filter1d(z[:,0:128],.78,axis=0)
z[:,128:256]=gaussian_filter1d(z[:,128:256],.85,axis=1)
z[:,256:260]=np.clip(z[:,256:260]/np.percentile(z[:,256:260],98,axis=0),0,1.2)
z.astype('<f4').tofile('epidemic/ses/pulse.bin')
