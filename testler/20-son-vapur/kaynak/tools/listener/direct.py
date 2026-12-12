"""Read-only direct/ambient ratio estimate for the R6 A/B title pair.
Construct an analytical matched reference for the 'end' sound in each channel.
The residual also contains other voices and any interpolation error.
No edited audio is output.
"""
from pathlib import Path
import numpy as np, subprocess,json
from scipy.signal import lfilter
rate=48000
length=round(1.87*rate)
t=np.arange(length)/rate
u=t/1.87
sin=lambda c:np.sin(c*(2*np.pi))
state=24681357
def n():
 global state
 state=(1664525*state+1013904223)&0xffffffff
 return (state-(1<<32) if state>=(1<<31) else state)/(1<<31)
noise=np.array([n() for k in range(length)])
phase=np.cumsum(146.83/rate*(1+.0058*sin(5.06*t+.7*u*u)+.036*sin(.89*u+.077)+.008*sin(3.13*u+.09)-.09*np.exp(-5.1*t)-.33*np.clip((u-.314)/.686,0,1)**2))
p=phase+.024*sin(phase*.476)
opening=np.clip(t/.18,0,1)
tone=np.clip(opening*.74+.31*sin(.64*u),0,1)
throat=.39*sin(p)+.118*sin(2.001*p)+.061*sin(.499*p)
lips=tone*.41*(.134*sin(p*3.006+.013*sin(4.7*t))+.049*sin(p*4.008)+.015*sin(6.03*p))
x=(throat+lips+.23*lfilter([.024],[1,-.976],noise)+.06*lfilter([.146],[1,-.854],noise))*opening*np.clip((.975-u)/.79,0,1)**2
start=2764*800
width=round(1.45*rate)
s=np.arange(width)
def reference(offset,pan,amp,step):
 pos=step*(s-round(offset*rate))
 angle=(pan+1)*np.pi/4
 return np.interp(pos,np.arange(len(x)),x,left=0,right=0)[:,None]*amp*np.array([np.cos(angle),np.sin(angle)])
z=reference(0,.09,.221,1)+reference(.71,-.09,.202,1.5)
def db(x): return float(10*np.log10(np.mean(x*x)))
for v in 'AB':
 f=Path('qa/r6')/v/'mix.wav'
 y=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(f),'-f','f32le','-']),'<f4').reshape(-1,2)[start:start+width]
 info={}
 for a,b in [(0,.032),(.08,.68),(.76,1.31),(1.31,1.45)]:
  seg=slice(round(rate*a),round(rate*b))
  dry,obs=z[seg],y[seg]
  residual=obs-dry
  info[f'{a}s-{b}s']=dict(mix=round(db(obs),3),ref=round(db(dry),3),residual=round(db(residual),3),directMinusResidual=round(db(dry)-db(residual),3),corr=round(float(np.corrcoef(dry.ravel(),obs.ravel())[0,1]),6))
 print(v,info)
 Path(f'qa/listener/{v}-direct.json').write_text(json.dumps(info,indent=2))
