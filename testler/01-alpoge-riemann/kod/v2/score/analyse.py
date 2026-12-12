from pathlib import Path
import numpy as np
import subprocess
from scipy.signal import find_peaks
for name in ('Toms','Snare','Kick','Crash','HiHat'):
 path=Path('/Library/Application Support/Logic/EXS Factory Samples/Drum Kit Designer Consolidated/Drum Kit Designer/Stereo')/('SoCal Kit '+name+'_consolidated.caf')
 raw=subprocess.run(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar','12000','-f','f32le','-'],capture_output=True,check=True).stdout
 x=np.frombuffer(raw,dtype='<f4')
 v=np.abs(x[:len(x)//60*60].reshape(-1,60)).max(1)
 pp=find_peaks(v,height=v.max()*.41,distance=130)[0]
 print(name,[(round(float(p)/200,3),round(float(v[p]),2)) for p in sorted(sorted(pp,key=lambda q:-v[q])[:22])])
for path in Path.home().glob("Projects/avenox-motion/music/*.wav"):
 if path.name.split(' ')[0] not in ('DOX','Tracker','Fallout'):continue
 raw=subprocess.run(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar','12000','-f','f32le','-'],capture_output=True,check=True).stdout
 x=np.frombuffer(raw,dtype='<f4')
 e=np.mean(x[:len(x)//12000*12000].reshape(-1,12000)**2,1)
 power=np.convolve(e,np.ones(20),'valid')
 ix=int(np.argmax(power))
 y=x[ix*12000:(ix+20)*12000]
 s=np.abs(np.fft.rfft(y)); f=np.fft.rfftfreq(len(y),1/12000)
 print(path.name,len(e),ix,f[np.argsort(s)[-8:]])
