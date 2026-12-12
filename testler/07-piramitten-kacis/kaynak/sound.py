"""Offline stereo score, granular effects and convolution acoustics. No samples."""
import numpy as np,scipy.signal as dsp,json,subprocess
from scipy.io.wavfile import write
from math import pi
rng=np.random.default_rng(7388)
R=48000;N=40*R
def grid(d):return np.arange(round(d*R))/R
def sat(x):return np.clip(x,0,1)
def ramp(x):return sat(x)**2*(3-2*sat(x))
def env(t,a,d):return (1-np.exp(-t/a))*np.exp(-t/d)
def unit(x):return x/(np.mean(x*x)**.5+1e-12)
def noise(t,lo,hi):
 return unit(dsp.sosfilt(dsp.butter(2,[lo,hi],btype='bandpass',fs=R,output='sos'),rng.standard_normal(t.size)))
def lane():return np.zeros((N,2),dtype=np.float64)
bed=lane();feet=lane();fx=lane();outside=lane()
def add(dest,offset,x,pan=0):
 i=round(R*offset);k=max(0,-i);n=min(len(x),len(dest)-i)
 if n>k:
  dest[i+k:i+n,0]+=x[k:n]*np.sqrt(1-pan)
  dest[i+k:i+n,1]+=x[k:n]*np.sqrt(1+pan)
def note(t,f,c=0,dec=4):return np.sin(2*pi*(f*t+c*(1-np.exp(-t*dec))))
def bell(dest,ts,f,amp,pan=0,tail=1.6):
 t=grid(tail*3.5)
 s=0
 for j,(h,g) in enumerate([(1,.92),(2.014,.33),(2.94,.22),(4.173,.165),(6.12,.1),(8.404,.044)]):
  s+=g*note(t,f*h,.057,40)*env(t,.002,tail/(1+j*.5))
 add(dest,ts,amp*s,pan)
def whoosh(dest,ts,span,v,pan=0):
 t=grid(span);a=t/span;e=np.sin(pi*a)**2.4
 for side in [-1,1]:
  s=noise(t,142,623)*.59+noise(t,1688,5140)*.17+noise(t,56,152)*.41
  add(dest,ts,s*e*v*(.2+(.8*a if side==1 else .8*(1-a))),np.clip(side*.61+pan,-.95,.95))
def boom(dest,ts,amp,f=41,pan=0):
 t=grid(2.15)
 add(dest,ts,amp*(env(t,.003,.343)*(note(t,f,1.6,23)+.38*note(t,f*1.84,1.4,24))+.47*noise(t,37,171)*env(t,.01,.316)+.16*noise(t,162,1380)*env(t,.002,.119)),pan)
def knock(dest,ts,v,pan=0,f=151):
 t=grid(.61)
 s=noise(t,740,3800)*env(t,.0006,.024)*.42+noise(t,250,1530)*env(t,.0003,.051)*.41
 s+=note(t,f,.82,55)*env(t,.001,.076)+.38*note(t,f*2.61,.15,55)*env(t,.001,.047)
 add(dest,ts,s*v,pan)
def gravel(dest,ts,span,v,pan=0,density=160):
 t=grid(span)
 e=noise(t,42,116)*.66+noise(t,110,370)*.29+noise(t,370,1810)*.148+noise(t,2700,5100)*.047
 mod=.68+.14*np.sin(t*28+np.sin(t*4))+.14*noise(t,3,13)
 add(dest,ts,v*e*mod*ramp(t/.105)*ramp((span-t)/.22),pan)
 for k in range(int(span*density)):
  a=rng.random();p=np.clip(pan+rng.normal(0,.25),-.92,.92)
  f=rng.uniform(197,2880);length=rng.uniform(.008,.071);t=grid(length)
  s=note(t,f,.34,126)*env(t,.00021,length*.158)
  add(dest,ts+a*span,v*.36*s*rng.random()*(.38+np.sin(pi*a)),p)
def step(dest,ts,amp,pan=0,big=False):
 f=rng.uniform(91,128)*(.84 if big else 1)
 t=grid(.52)
 s=note(t,f,.74,64)*env(t,.0016,.068)+noise(t,68,311)*env(t,.002,.066)*.72
 s+=.33*noise(t,1273,6204)*env(t,.00045,.023)+.25*noise(t,911,1433)*env(t,.001,.019)
 add(dest,ts,s*amp,pan)
 knock(dest,ts+.032,amp*.31,pan,f*1.41)
 add(dest,ts+.045,noise(t,2100,8368)*env(t,.009,.065)*amp*.152,pan)
 add(dest,ts-.082,noise(t,802,3300)*env(t,.039,.068)*amp*.11,-pan)
 if big:boom(dest,ts,.76*amp,58)
def cavern(src,v=.39):
 out=src.copy()
 for ch in [0,1]:
  t=grid(2.4);ir=noise(t,95,4650)*env(t,.073,.397)
  ir*=.49/np.linalg.norm(ir)
  for delay,vol in [(.056,.33),(.092,.29),(.115,-.21),(.19,.15),(.29,-.083),(.348,.074),(.54,.049)]:
   ir[round((delay+rng.uniform(-.006,.006))*R)]+=vol
  out[:,ch]+=v*dsp.oaconvolve(src[:,ch]*.6+src[:,1-ch]*.4,ir)[:len(src)]
 return out
# Hollow monument room tone and air moving over limestone
t=grid(40)
for d in [-1,1]:
 s=.014*noise(t,30,99)+.007*noise(t,155,370)+.002*noise(t,1100,5700)
 add(bed,0,s*(.86+.18*np.sin(t*.9+d))*ramp((30.36-t)/.56),d*.93)
 s=noise(t,439,4261)*.012+noise(t,130,961)*.018+.005*noise(t,5000,13852)
 e=(ramp((t-1.04)/2)*ramp((12-t)/1.18)+ramp((t-15.66)/2.81)*ramp((29.7-t)/4.29))
 add(bed,0,s*e*(.96+.29*np.sin(.81*t+d)+.24*np.sin(t*4.1+d)),d*.91)
# Brass sun disk, echoing seal answering across the hall
bell(fx,.941,587.33,.117,.18,1.29);bell(fx,1.016,879.9,.053,-.32,1.29)
bell(fx,1.15,1176,.023,-.1,1.51);boom(fx,1.17,.166,47)
whoosh(fx,.72,.82,.062)
for i,x in enumerate([2.44,4.28,6.12,7.71,9.48,10.82]):
 pan=.46*(-1)**i
 knock(fx,x-.321,.1,pan,97);gravel(fx,x-.26,1.28,.092,pan,91)
 boom(fx,x+.36,.147,36+i,pan)
 for j in range(15):knock(fx,x+rng.uniform(.07,.98),rng.uniform(.013,.053),rng.uniform(-.8,.8),rng.uniform(186,922))
# Displaced gravity, toothed gear catching in the next socket
boom(fx,11.075,.34,40);bell(fx,11.06,146.83,.127,0,1.8)
for d in [-1,1]:
 gravel(fx,11.14,3.55,.126,.64*d,182)
 gt=grid(3.78)
 ns=noise(gt,34,57)*.054+noise(gt,93,152)*.033+noise(gt,519,592)*.011
 add(fx,11,ns*np.sin(pi*gt/3.78)**1.37,d*.88)
for i in range(16):
 x=11.2+3.29*np.arccos(1-2*i/15)/pi
 knock(fx,x,.099,(-1)**i*.34,91+7*(i%5));knock(fx,x+.029,.047,0,173)
whoosh(fx,12.13,2.6,.08);boom(fx,14.53,.34,36)
bell(fx,14.54,220,.071,.1,.93)
gravel(fx,16.72,1.78,.081,-.53);knock(fx,17.13,.092,.4,115)
gravel(fx,18.22,1.85,.093,.28);boom(fx,19.89,.25)
bell(fx,19.879,293.66,.078,.31,1.32);bell(fx,20.08,440,.049,-.38,1.62)
gravel(fx,19.96,4.95,.095,.2,101)
for x in [20.35,21.32,22.19,23.08,24.37]:
 whoosh(fx,x-.43,1,.044);knock(fx,x,.082,.46*np.sin(x*4),127)
boom(fx,24.67,.19,54)
gravel(fx,25.4,1.48,.078,-.42);gravel(fx,27.3,3.17,.101,.37)
for x in [27.34,28.05,28.68,29.18,29.59,29.89,30.14]:knock(fx,x,.091,-.35,122)
# Slow-bowing fundamentals and a buried pulse which tracks the opening cadence
def chord(ts,d,freqs,v):
 t=grid(d);amp=ramp(t/min(1.8,d*.42))*ramp((d-t)/min(2.1,d*.41))
 for i,f in enumerate(freqs):
  a=note(t,f)+.34*note(t,f*2.001)+.17*note(t,f*3)+.08*note(t,f*5.02)
  a+=.35*np.sin(t*2*pi*(f+.61)+.34*np.sin(t*2.7))
  add(bed,ts,a*amp*v/(1+.36*i),(-1)**i*.37)
chord(0,6,[73.416,110,146.83],.028);chord(4.6,6.69,[65.405,98,155.56],.03)
chord(10.7,4.3,[55,82.41,146.83,220],.031)
chord(13.8,6.65,[73.4,110,155.56,293.66],.029)
chord(19.4,6.6,[58.27,87.31,174.61,261.63],.032)
chord(24.78,5.55,[55,82.41,146.83,220,311.13],.041)
for x in np.r_[np.arange(1.12,10.9,.532),np.arange(14.6,19.6,.529),np.arange(24.55,30,.443)]:
 t=grid(.4);add(bed,x,.063*env(t,.002,.094)*note(t,55,1.32,39))
whoosh(bed,29.31,1.16,.115)
# Pressure drop at breach, granular slide, airy Doppler sweeps and falcons
for d in [-1,1]:
 t=grid(10.2)
 e=ramp(t/.62)*ramp((10.15-t)/1.18)
 air=.023*noise(t,69,208)+.013*noise(t,241,1103)+.007*noise(t,1186,4800)
 add(outside,29.92,air*(1.15+.31*np.sin(3*t+d)+.19*np.sin(1.45*t))*e,d*.86)
 t=grid(6.6)
 hiss=.027*noise(t,929,2400)+.019*noise(t,4201,10489)+.016*noise(t,301,527)
 add(outside,30.58,hiss*ramp(t/.28)*ramp((6.53-t)/2.43)*(.8+.26*np.sin(t*3.9+d)+.23*noise(t,6,19)),d*.68)
for x in np.arange(0,5.52,.015):
 t=grid(.024);add(outside,30.62+x,env(t,.00043,.0042)*note(t,rng.uniform(2300,6500))*.019,rng.uniform(-1,1))
for ts in [31.79,33.45,34.87,35.94]:
 whoosh(outside,ts-.278,.591,.068)
for ts in [31.39,37.06,37.51,38.42]:
 t=grid(.72);f=rng.uniform(1360,1734)
 add(outside,ts,.014*np.sin(2*pi*(f*t+62*np.sin(3.85*t)+.39*np.sin(46*t)))*env(t,.05,.18),rng.uniform(-.79,.79))
chord(30,7.1,[73.416,110,146.83,220,293.66],.039)
chord(34.53,5.47,[73.416,146.83,220,369.99,440.0],.048)
for ts,f in [(30.54,587.33),(30.81,880),(34.97,293.66),(35.55,440),(36.92,587.33),(37.58,880)]:
 bell(outside,ts,f,.043,rng.uniform(-.45,.45),1.85)
boom(outside,30.52,.23,41);boom(outside,36.94,.185,36);whoosh(outside,34.72,2.97,.055)
# Reusable player foley indexed by simulation events
clips={}
for k in ['left','right','jump','land','fail']:
 tr=np.zeros((int(1.5*R),2))
 if k=='jump':step(tr,.09,.111);whoosh(tr,.074,.435,.065,.09)
 elif k=='land':step(tr,.09,.188,0,True);gravel(tr,.083,.317,.046,0,73)
 elif k=='fail':whoosh(tr,.09,.378,.11);knock(tr,.09,.21)
 else:step(tr,.09,.151,-.189 if k=='left' else .189)
 clips[k]=cavern(tr,.67)
last=-1
for ts,k,g in json.load(open('events.json')):
 if k=='step':
  if ts-last<.14:continue
  k='left' if g<.91 else 'right'
 if k=='land':last=ts
 if k not in clips:continue
 i=round((ts-.09)*R);arr=clips[k]
 feet[i:i+len(arr)]+=arr*g
room=cavern(fx,.49)
t=grid(40)
score=(room+bed)*ramp((30.64-t)/.51)[:,None]+bed*ramp((t-30.64)/.32)[:,None]+outside
def master(x):
 x=dsp.sosfilt(dsp.butter(2,27,fs=R,btype='highpass',output='sos'),x,axis=0)
 return .742*np.tanh(1.65*x)
def save(name,x):write(name+'.wav',R,(x*32767).astype(np.int16))
fade=(ramp(t/.016)*ramp((40-t)/.57))[:,None]
mix=master(score+feet)*fade
save('mix',mix);save('bed',master(score)*fade);save('steps',master(np.concatenate(list(clips.values()))))
print('peak / rms dB',20*np.log10(abs(mix).max()),20*np.log10(np.mean(mix**2)**.5))
for a in ['bed','steps']:
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i',a+'.wav','-c:a','aac','-b:a','160k',a+'.m4a'],check=True)
