from pathlib import Path
from scipy.io.wavfile import read,write
from scipy.signal import resample_poly
import json,numpy as np
root=Path.home()/'Projects/avenox-motion'
catalog=json.loads((root/'sfx/catalog.json').read_text())
keys='shutter-1 dial-click-1 lens-zoom-1 counter-gear-1 key-unlock-1 watch switch-flick-1 latch-snap-1 paper-tap-1 pen-check-soft-1 pencil-soft-1 marker-line-1 card-place-1 card-place-2 cardboard-slide-1 safe-set-1 lock-unlock-1'.replace('watch ','').split()
prev=[]
for k in keys:
 c=catalog[k]
 r,x=read(root/c['file']); x=x.astype(float).mean(1); x/=np.max(np.abs(x))
 p=int(c['peak_s']*r);start=max(0,p-int(r*.35));end=min(len(x),p+int(r*.65))
 print(k,round(sum(map(len,prev))/24000,2),np.round(np.max(abs(x)),2),round(np.argmax(np.abs(x))/r,3),np.round(np.max(np.mean((x[:len(x)//480*480]**2).reshape(-1,480),axis=1))**0.5,3))
 prev.extend([resample_poly(x[start:end],24000,r),np.zeros(4700)])
write('audition.wav',24000,(np.hstack(prev)*24000).astype(np.int16))
