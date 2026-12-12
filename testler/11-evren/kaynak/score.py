import numpy as np, math,wave
from scipy.signal import butter,sosfilt,fftconvolve
sr=48000
N=sr*40
mix=np.zeros((N,2));send=np.zeros_like(mix)
rng=np.random.default_rng(2601)
tau=2*np.pi
def arr(d):return np.arange(round(d*sr))/sr
def add(st,x,vol,pan=0,wet=.32):
 a=round(st*sr);x=x[:max(0,N-a)]*vol;idx=slice(a,a+len(x));p=(pan+1)*np.pi/4
 for i,g in enumerate([np.cos(p),np.sin(p)]):
  mix[idx,i]+=g*x;send[idx,i]+=g*wet*x
def fade(x):return .5-.5*np.cos(np.pi*np.clip(x,0,1))
def osc(f):return np.sin(tau/sr*np.cumsum(f))
def mist(t,lo,hi):
 x=sosfilt(butter(3,[lo,hi],fs=sr,output='sos',btype='bandpass'),rng.normal(size=len(t)));return x/(np.std(x)+1e-12)
def bell(st,f,v,p=0,length=3.2):
 t=arr(length)
 x=np.zeros_like(t)
 for k,a in [(1,.82),(2.01,.18),(3.012,.096),(4.2,.053),(5.82,.034),(7.98,.022)]:
  x+=a*np.sin(tau*f*k*t+.45*np.exp(-27*t))*np.exp(-(2.7+k)*t/length)
 add(st,x*fade(t/.012)*fade((length-t)/.3),v,p,.89)
def pad(st,d,notes,v,attack=1.1,rel=1.7):
 t=arr(d);env=fade(t/attack)*fade((d-t)/rel)
 for j,f in enumerate(notes):
  amp=v*(.92 if f<=120 else .62 if f<300 else .39)
  for b in [-1,1]:
   rate=rng.uniform(.07,.27);phase=rng.random()*tau
   sig=sinus=tau*f*(1+b*.0015)*t+.46*np.sin(tau*rate*t+phase)
   air=.76+.24*np.sin(t*1.69+phase)
   wave1=np.sin(sinus)+.19*np.sin(2*sinus+phase)+.087*np.sin(3*sinus+phase)+.028*np.sin(5*sinus)
   add(st,wave1*air*env,.53*amp,b*(.18 if f<90 else .58+.25*rng.random()),.64)
def boom(st,f,g,decay=1.78):
 t=arr(3*decay);env=fade(t/.015)*np.exp(-3*t/decay)*fade((3*decay-t)/.2)
 x=osc(f+68*np.exp(-t*24)+12*np.exp(-t*4))
 add(st,(x+.32*np.sin(2*np.pi*f*2*t))*env,g,0,.18)
 add(st,mist(t,52,117)*env,g*.134,0,.33)
def sweep(st,d,g,fr=135,pan=1):
 t=arr(d);u=t/d;env=fade(u/.67)*fade((1-u)/.33)
 for side in [-1,1]:
  air=.53*mist(t,64,224)+.26*mist(t,270,800)+.11*mist(t,1180,3900)+.026*mist(t,4500,11000)
  pitch=fr*np.exp(-.85*np.tanh((u-.63)*4))*(1+.004*side)
  add(st,env*(air+.48*osc(pitch)+.16*osc(pitch*2.001)),g*(.55+.42*(1+pan*side*(u-.5)*2)),.82*side,.49)
def breath(st,d,g):
 t=arr(d);x=mist(t,200,750)+.31*mist(t,890,1600)+.16*mist(t,1880,3400)
 add(st,x*fade(t/.25)*fade((d-t)/.54)*(.74+.26*np.sin(t*5)),g,-.14,.21)
for st in [.12,1.18,2.27,3.35]:
 boom(st,49,.34*(1-st*.15),.45);boom(st+.193,57,.23*(1-st*.15),.28)
breath(.02,1.3,.036);breath(1.57,1.83,.027);breath(3.64,1.61,.014)
bell(.08,880,.065,-.27,2);bell(.338,1318.51,.033,.23,1.7)
pad(0,7.62,[55,110,164.81,220,329.63],.106,2.2,2.7)
sweep(2.4,3.6,.045,116,-1);sweep(4.55,4.32,.089,68)
pad(4.96,6.76,[36.71,73.42,110,146.83,220,277.18,440],.16,2.56,2.3)
boom(7.59,36.71,.36,2.4)
for t,f,p in [(7.82,440,-.31),(8.48,659.26,.22),(9.35,554.37,.4),(10.09,329.63,-.4)]:bell(t,f,.076,p,3.6)
sweep(10.95,2.23,.107,156,-1)
boom(12.16,46.25,.30);pad(11.38,5.56,[46.25,92.5,138.59,220,277.18],.112)
sweep(13.64,4.24,.126,71);sweep(15.65,1.5,.107,246)
boom(16.245,41.20,.54,3);pad(15.04,6.86,[41.2,82.41,123.47,164.81,246.94,369.99],.166,1.3,2.63)
for a in range(5):bell(17.42+a*.54,[493.88,554.37,659.26,830.61,987.76][a],.071-a*.008,math.sin(a*3.7)*.6,3.6)
pad(19.73,5.64,[55,110,164.81,220],.059,1.35,1.68)
bell(21.43,880,.052,-.5,3.89);bell(21.86,1318.51,.037,.54,3.1)
sweep(22.49,5.72,.063,147)
pad(22.7,6.64,[36.71,73.42,110,146.83,220,277.18,329.63],.136,3.41,1.7)
for a in range(35):
 f=rng.choice([293.66,440,554.37,659.26,880,1108.73,1318.51,1760]);bell(23.2+4.78*rng.random(),f,rng.uniform(.009,.033),rng.uniform(-.93,.93),rng.uniform(1.1,2.9))
boom(27.59,36.71,.29,2.75)
pad(26.65,5.82,[49,98,146.83,220,293.66,369.99,493.88],.14,1.68,2.34)
sweep(28.77,3.18,.052,83,-1)
pad(30.15,6.37,[41.2,82.41,123.47,164.81,220,329.63,493.88],.121,1.87,1.67)
for a in range(9):
 beat=31.27+.51*a;boom(beat,41.2,.098+.017*a,.75);bell(beat,[329.63,493.88,554.37,659.26,739.99,880,987.76,1108.73,1318.51][a],.041,math.cos(a*2)*.64,3.3)
sweep(33.14,5.19,.081,74)
pad(34.28,5.72,[55,110,164.81,220,277.18,329.63,440,659.26],.157,2.87,1.95)
boom(37.34,55,.36,2.5);bell(37.46,880,.104,-.27,2.54);bell(37.718,1318.51,.061,.23,2.28);bell(38.09,220,.102,.04,1.91)
for i in [0,1]:
 t=arr(3.7);ir=mist(t,127,4750)*np.exp(-t*1.78)*fade(t/.042)
 ir*=.69/np.linalg.norm(ir)
 mix[:,i]+=fftconvolve(send[:,i]*.73+send[:,1-i]*.32,ir,mode='full')[:N]
mix=sosfilt(butter(2,25,fs=sr,output='sos',btype='highpass'),mix,axis=0)
mix=np.tanh(mix*1.53);mix*=.859/np.max(abs(mix));mix[:2400]*=fade(arr(.05)/.05)[:,None];mix[-43200:]*=fade(arr(.9)[::-1]/.9)[:,None]
print('RMS/peak',20*np.log10(np.sqrt(np.mean(mix**2))),np.max(abs(mix)),flush=True)
with wave.open('iz.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((mix*32767).astype('<i2').tobytes())
