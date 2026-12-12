# Tidal score. All oscillators, noise, impulse responses & control curves
# are generated here, in stereo at the master sample rate.
import numpy as np
from scipy.signal import butter,sosfilt,oaconvolve
from scipy.io.wavfile import write
rng=np.random.default_rng(532)
SR=48000
n=SR*40
t=np.arange(n)/SR
tau=np.pi*2
mix=np.zeros((n,2),np.float64)
wet=np.zeros_like(mix)
def s(a,b):
 x=np.clip((t-a)/(b-a),0,1);return x*x*(3-2*x)
def ga(c,w):
 return np.exp(-.5*((t-c)/w)**2)
def bp(x,a,b,order=3):
 return sosfilt(butter(order,[a,b],fs=SR,btype='band',output='sos'),x)
def noise(a,b):
 x=bp(rng.standard_normal(n),a,b)
 return x/x.std()
def slow(rate):
 x=np.arange(0,40+1/rate,1/rate)
 return np.interp(t,x,rng.normal(0,1,len(x)))
def osc(f,phase=0):
 if np.ndim(f)==0:return np.sin(tau*f*t+phase)
 return np.sin((tau/SR)*np.cumsum(f)+phase)
def add(src,pan=0,room=.2):
 for c,sign in enumerate([-1,1]):
  x=src*np.sqrt((1+sign*pan)*.5)
  mix[:,c]+=x;wet[:,c]+=x*room
def ramp(a,b):
 u=np.clip((t-a)/(b-a),0,1)
 return (b-a)*u**3*(1-.5*u)+np.maximum(0,t-b)
q=t-.819*(ramp(19.5,23.4)-ramp(23.4,27.3))-.934*ramp(36.32,39.04)
az=-1.25+.57*s(-4,22)+.64*s(12,39)+.04*s(19,42)
knot=-2.415+.524*q-az
pan=.81*np.sin(knot)
arc=ga(8.74,1.45)*.38+ga(23.4,1.77)+ga(39.21,1.5)
near=ga(2.37,1.68)+ga(15.17,1.36)*.71+ga(31.28,1.33)*.49
# Pressure and a low bowed D, alternating growl and long resonances.
bed=.41+.45*near+.39*ga(9.3,2.2)+.63*ga(18.85,2.5)+.82*ga(28.8,2.42)+.71*ga(37.6,1.85)
fund=36.708*(1+.005*np.sin(t*.81)+.002*slow(1.4)-.036*ga(6.4,2.1)-.048*ga(19.1,1.29)-.014*ga(31.4,1.8))
root=osc(fund)
add((.32*root+.16*osc(fund*2+.06,1.4)+.055*osc(fund*3,2.4))*bed,0,.1)
add(.11*noise(28,67)*(.5*bed+near*.32),0,.15)
for i in [-1,1]:
 add(noise(66,175)*(.031*bed+.012*near)*(1+.17*slow(3)),i*.82,.32)
 add(noise(265,1860)*.006*(near+.28*bed+.23*arc)*(1+.21*slow(5)),i*.94,.48)
 add(noise(1630,6900)*.0021*(near+.18*bed+.24*arc)*(1+.18*slow(12)),i*.92,.69)
 # Strings made from a cluster of nearly-coincident resonances.
 for f,amp,env in [(73.416,.046,.34+ga(7.7,3)+ga(28.9,3.2)),(110,.044,.24+ga(10.2,3.1)+ga(22.7,1.8)+ga(35,3.1)),(146.83,.032,.34+ga(5,2.1)+ga(22.7,2.8)+ga(32,3.7)),(155.56,.023,ga(4.3,2.7)+ga(18.6,1.9)+ga(28.1,1.8)),(220,.021,arc+.65*ga(14.65,2.6)),(261.63,.016,ga(12.8,2.1)+ga(29.8,2.6)),(293.66,.017,.4*near+arc+.53*ga(34.1,2.5)),(329.63,.012,.53*ga(10.3,1.95)+ga(23,2.6)+ga(38.5,1.76)),(440,.009,ga(9,1.9)+ga(25,2.3)+ga(37.5,1.82))]:
  v=slow(1.65)
  part=f*(1+i*.0018+.0013*v+.00086*np.sin(t*28+f))+.022
  bow=osc(part,rng.random()*tau)+.18*osc(2.003*part)+.09*osc(3.01*part)+.085*noise(f*.98,f*1.021)
  add(bow*amp*env*(1+.14*slow(2)),i*.63,.69)
# A resonating, wind-like pass locked to the blue knot's physical azimuth.
doppler=(1-.165*np.sin(knot))
for f,a in [(97.99,.069),(195.98,.043),(392.1,.018),(586.9,.014),(784.8,.008),(1262,.0035)]:
 fr=f*doppler*(1+.003*slow(2.3))
 add((osc(fr)+.31*osc(fr*1.007,1.3))*(1+.16*slow(7.4))*near*a,pan,.5)
add(noise(124,914)*near*.026*(1+.15*slow(8)),pan,.33)
# One bowed glass object splitting into contrary-motion images between the
# high harmonics. Left and right converge on each far-side crossing.
for i in [-1,1]:
 delta=np.sin(knot)*.17*i
 for f,a in [(219.98,.037),(439.96,.023),(659.4,.014),(883.2,.011),(1361,.0047),(1743,.0027)]:
  add(osc(f*(1+delta)+.27*i+.31*slow(1.3),rng.random()*tau)*a*arc*(.84+.16*osc(.18,f)),i*.69,.82)
# Two soft low events announce the near edge and then the double galaxy.
for beat,amp in [(8.72,.18),(17.65,.35),(27.86,.46),(36.93,.3)]:
 x=np.maximum(0,t-beat)
 env=(1-np.exp(-x*8.6))*np.exp(-x*.91)*amp
 add((osc(33.4+38*np.exp(-x*3.3))+.41*osc(66.8+76*np.exp(-x*3.3))+.24*noise(44,205))*env,0,.28)
 add(noise(152,966)*ga(beat-.18,.63)*.03*amp,np.sin(beat)*.73,.77)
# Reflected high partials and a fine coronal spray, entering with the galaxy.
for c,hz,amp,dur,side in [(6.96,587.33,.024,3.7,.4),(8.76,880,.014,2.8,-.5),(14.95,440,.019,2.5,.14),(20.88,587.33,.024,4,.45),(23.51,880,.027,3.1,-.3),(27.9,293.66,.039,4.7,-.65),(29.14,440,.028,4,.61),(31.74,587.33,.026,3.8,-.45),(34.12,659.25,.02,3.9,.64),(36.82,880,.021,3,-.53),(38.53,1174.66,.018,2.1,.26)]:
 u=np.maximum(0,t-c)
 env=(1-np.exp(-u*9))*np.exp(-u/dur*2.75)*amp
 add((osc(hz+.29*np.sin(t*3.1))+.34*osc(hz*2.011)+.19*osc(hz*3.137)+.08*osc(hz*5.18))*env,side,1.18)
for j in range(142):
 center=rng.uniform(26,39.85) if j>49 else rng.uniform(0,26)
 dur=rng.uniform(.21,1.8); num=min(n-int(SR*center),int(SR*dur))
 f=rng.choice([440,587,659,880,1174,1760,2349])*rng.uniform(.98,1.02)
 x=np.arange(num)/SR
 g=np.sin(tau*(f*x+.5*x*x*rng.uniform(-14,14)))*np.sin(np.pi*x/dur)**3*rng.uniform(.0007,.0032)
 k=int(SR*center);side=rng.random()
 mix[k:k+num]+=g[:,None]*[side,1-side]
 wet[k:k+num]+=g[:,None]*[side,1-side]
for ch in range(2):
 z=t[:4*SR]
 impulse=rng.normal(size=len(z))*(1-np.exp(-z*8))*np.exp(-z*1.72)
 impulse[:2300]=0
 impulse=bp(impulse,110,5650,1)/np.linalg.norm(impulse)
 mix[:,ch]+=oaconvolve(.29*wet[:,1-ch]+wet[:,ch],impulse)[:n]*.64
 mix[:,ch]=bp(mix[:,ch],24,14500,2)
mix*=((.95-.19*ga(23.55,1.55)-.2*ga(26.32,.81))*s(0,.61)*(1-s(38.46,40)))[:,None]
# Keep pressure on small speakers through the harmonic series. Ease the
# lowest octave back when the two arcs become almost stationary.
from scipy.signal import sosfiltfilt
def lowpass(freq):return sosfiltfilt(butter(2,freq,fs=SR,output='sos'),mix,axis=0)
mix=mix-lowpass(61)*(.43+.2*ga(23.3,1.45)+.16*ga(8.75,1.1)+.18*ga(38.9,.89))[:,None]+.34*(mix-lowpass(480))
mix+=.19*(mix-mix.mean(axis=1,keepdims=True))
mix=np.tanh(mix*1.19)
mix*=.587/np.max(np.abs(mix))
print(np.sqrt(np.mean(mix**2)),np.max(abs(mix)),np.corrcoef(mix.T))
write('tide.wav',SR,mix.astype('float32'))
