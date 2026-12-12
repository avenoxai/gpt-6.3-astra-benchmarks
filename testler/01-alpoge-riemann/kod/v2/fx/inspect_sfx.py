from pathlib import Path
from scipy.io.wavfile import read,write
from scipy.signal import resample_poly
import json,numpy as np
root=Path.home()/'Projects/avenox-motion'
catalog=json.loads((root/'sfx/catalog.json').read_text())
keys='hit-dark-low impact-sub-thump riser-rumble-soft swell-low-air monitor-wake-1 switch-flick-1 lock-bolt-1 swish-low-2 swish-airy-1 page-turn-soft-2 page-turn-soft-1 tock-deep-knock pencil-soft-2 crayon-line-1 glitch-osc-1 glitch-radio-1 glitch-low-1 data-process-1 texture-granular-deep'.split()
prev=[]
for k in keys:
 c=catalog[k]
 r,x=read(root/c['file']); x=x.astype(float).mean(1); x/=np.max(np.abs(x))
 p=int(c['peak_s']*r);start=max(0,p-int(r*.35));end=min(len(x),p+int(r*.65))
 print(k,round(sum(map(len,prev))/24000,2),np.round(np.max(abs(x)),2),round(np.argmax(np.abs(x))/r,3),np.round(np.max(np.mean((x[:len(x)//480*480]**2).reshape(-1,480),axis=1))**0.5,3))
 prev.extend([resample_poly(x[start:end],24000,r),np.zeros(4700)])
write('audition.wav',24000,(np.hstack(prev)*24000).astype(np.int16))
