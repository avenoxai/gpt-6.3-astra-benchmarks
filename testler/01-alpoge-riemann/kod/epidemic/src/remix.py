import subprocess
import numpy as np
from scipy.io import wavfile
from pathlib import Path
from scipy import signal
S=48000
N=S*20
t=np.arange(N)/S
def read(path):
 data=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(path),'-vn','-ar',str(S),'-ac','2','-f','f32le','pipe:1'])
 return np.frombuffer(data,dtype='<f4').reshape(-1,2)
def save(name,source):
 wavfile.write('epidemic/ses/'+name+'.wav',S,source.astype('float32'))
def env(*xy):return np.interp(t,xy[::2],xy[1::2])[:,None]
source=Path('../2026-12-10-claude-threejs/01-kurgu/ses/muzik/01-white-rooftops.wav')
song=read(source)
dialogue=read('v4/voice/dialogue.wav')
effects=read('epidemic/fx/only-es.wav')
original=np.loadtxt('v3/docs/tempo.tsv')
v,r=original.T
hit=4.727272727
back=17.818181818
times=r.copy()
for k,p in enumerate(r):
 if p<hit-.00001 or p>16.72728:continue
 beats=round((p-hit)*1.5*4)/4
 beats={8.:5.,9.6:7.5,11.2:10.,12.8:12.,13.60:13.,14.4:14.75,15.2:16.,16.44:18.}.get(v[k],beats)
 times[k]=hit+beats/1.5
 if k and times[k]<=times[k-1]+.066: times[k]=p
assert np.diff(times).min()>.025
np.savetxt('epidemic/docs/tempo.tsv',np.stack([v,times],axis=1),fmt='%.9f',delimiter='\t')
clock=np.interp(t,times,r)*S
fx=np.stack([np.interp(clock,np.arange(N),x) for x in effects.T],axis=1)
def line(z):
 a=round(z*S)
 return song[a:a+N]
main=line(86.-hit)
end=line(127+1/3-back)
score=main*env(0,.015,.2,.205,.82,.18,1.05,.27,1.82,.24,2.41,.21,2.65,.42,2.97,.33,3.23,.19,4.23,.20,4.51,.36,4.566,0,hit-.018,0,hit,.77,5.12,.79,13.39,.823,16.50,.82,16.695,.46,16.724,0)
score+=end*env(0,0,back-.019,0,back,.87,19.56,.84,19.72,.51,19.829,.0)
save('score',score)
save('fx',fx)
save('raw',score+dialogue*.957+fx*.92)
