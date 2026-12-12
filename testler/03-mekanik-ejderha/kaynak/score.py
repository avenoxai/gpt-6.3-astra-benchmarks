"""Daybreak. A 20 s mechanical soundscape synthesized from resonators and noise."""
import numpy as np
from scipy import signal
from scipy.io.wavfile import write
import math
from pathlib import Path
R=48000
L=R*20
mix=np.zeros((L,2))
rng=np.random.default_rng(9729)
sine=np.sin
tau=math.tau
def grid(n): return np.arange(round(R*n))/R
def noise(n,lo,hi):
    b=signal.sosfilt(signal.butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(size=n))
    return b/(np.std(b)+1e-7)
def send(t,x,pan=0):
    i=int(round(R*t)); n=min(L-i,len(x))
    if n<1:return
    theta=(pan+1)*np.pi/4
    mix[i:i+n]+=x[:n,None]*np.array([math.cos(theta),math.sin(theta)])
def pluck(t,f,gain,decay,pan=0,partials=(1,2.013,3.017,5.74),attack=.002):
    a=grid(min(20-t,decay*7))
    if len(a)==0:return
    waves=sum(sine(tau*f*ratio*a)*np.exp(-a*(1+i*.73)/decay)/(1+i**1.3) for i,ratio in enumerate(partials))
    send(t,waves*gain*(1-np.exp(-a/attack)),pan)
def fall(t,f0,f1,length,level,pan=0):
    a=grid(length)
    inst=f1+(f0-f1)*np.exp(-a*8/length)
    y=np.tanh(1.3*sine(tau*np.cumsum(inst)/R))*np.exp(-5*a/length)*(1-np.exp(-a/.004))
    send(t,y*level,pan)
def gust(t,length,lo,hi,gain,pan=0,ab=(1,1.7)):
    a=grid(length);u=a/length;env=u**ab[0]*(1-u)**ab[1]
    send(t,gain*noise(len(a),lo,hi)*env/env.max(),pan)
def tick(t,pitch,gain,pan):
    pluck(t,924*pitch,gain*.64,.043,pan,(1,1.717,2.917,4.38),.0004)
    pluck(t+.019,623*pitch,gain*.3,.055,pan,(1,1.33,2.58),.0007)
    gust(t,.061,2290*pitch,7660*pitch,.31*gain,pan,(.14,5))
def swell(t,duration,fq,level):
    x=grid(duration);env=sine(np.pi*x/duration)**1.58
    for j,f in enumerate(fq):
        for det in [-1,1]:
            phase=tau*f*x+.19*sine(tau*.24*x)*det+.77*x*det
            y=sine(phase)+.267*sine(2*phase+.24)+.082*sine(4*phase+1.4)
            send(t,y*env*level/(1+.33*j),det*.41)
# Upper air and two slowly beating chambers.
for side in [-1,1]:
    gust(0,20,95,1350,.009,side,(.21,.25))
    gust(.04,19.94,36,174,.013,side*.75,(.37,.36))
swell(0,7.95,[73.416,110,146.83,220.17,329.63],.034)
swell(3.85,7.54,[49,73.416,146.83,196,293.66],.039)
swell(7.92,5.09,[55,82.4,164.81,220,293.66,329.63],.05)
swell(11.93,7.94,[73.416,110,146.83,185,220,329.63],.045)
swell(14.7,5.3,[146.83,220,369.99,440],.016)
# Ratchet and iris.
for j in range(9): tick(.455+.5*j,1 if j%2 else .708,.084-.0049*j,.23*(-1)**j)
for t in [1.019,4.579,8.36,15.394,19.132]:
    gust(t-.086,.202,743,4831,.024,.04)
    for j in range(4):tick(t+.02*j,.68+j*.21,.041,.22)
    fall(t+.065,341,118,.217,.069)
for t,f,l in [(.147,587.33,.047),(1.24,880,.027),(2.57,493.88,.025),(4.525,440,.047),(5.497,659.255,.027),(6.06,587.33,.018)]:
    pluck(t,f,l,.81,-.24)
# The tap sends an impulse down the spine from right to left.
for j in range(23):
    tick(5.545+.113*j,1.294-.036*j,.035+.017*math.sin(j/3),.56-j*.045)
gust(4.63,2.33,267,1142,.016,-.13)
gust(6.25,2.67,47,367,.039,.12,(1.8,.98))
for t in [6.814,7.415,8.37,8.66,9.02,9.441,10.258,12.518,13.018,14.311,15.378,15.669]:
    g=1.3 if t in [12.518,9.441,15.669] else .73
    fall(t,166,42,1.172,.19*g)
    gust(t,.486,61,755,.048*g,0,(.083,3))
    tick(t,.35,.081*g,.18)
    pluck(t+.009,138.59,.051*g,.302,.21,(1,1.46,3.54,5.97))
# Wing fabric, throat resonances and a rising harmonic vortex.
for side in [-.82,.82]:
    gust(7.571+side*.079,2.65,90,625,.036,side,(2.22,1.43))
    gust(8.619-side*.092,1.866,566,4517,.017,side,(1.28,1.69))
    gust(9.656,1.56,65,392,.045,side)
    gust(13.16,2.67,157,2150,.022,side)
for j in [1,2,3,5,6]:
    a=grid(2.76)
    y=sine(j*tau*(73.416*a+11.34*a*a)+.315*sine(tau*4.1*a))*sine(np.pi*a/2.76)**2
    send(9.785,y*.069/j,.11)
gust(10.082,2.493,450,5786,.031,0,(3.6,.59))
for i,f in enumerate([293.66,440,587.33,880,1174.66]):
    pluck(10.369+i*.392,f,.028,.75,.48*(-1)**i)
# Break into a pentatonic cloud followed by a single pair of wings.
fall(12.554,129,32,2.33,.357)
gust(12.531,2.192,48,1520,.087,0,(.16,3.51))
for j,f in enumerate([146.83,220,293.66,440,587.33,739.99,880,1174.66]):
    pluck(12.56+j*.047,f,.085/(1+.31*j),1.62-j*.092,.63*(-1)**j,(1,2.001,3.015,4.021),.006)
for j in range(61):
    u=rng.uniform();t=12.702+4.52*u;pan=rng.uniform(-.94,.94)
    f=rng.choice([739.99,880,1174.66,1318.51,1760,1975.53,2349.32])
    pluck(t,f,.011*(1-.72*u),rng.uniform(.074,.327),pan,(1,2.001,3.18))
    gust(t,.131,1682,5972,.0046,pan)
for j in range(11):
    gust(16.088+.232*j,.144,926,4824,.0043+.00072*j,.61-.031*j)
pluck(17.238,440,.029,.758,.38)
pluck(18.483,587.33,.047,.741,.268,(1,2.001,3.18,4.02))
pluck(18.489,293.66,.032,.807,.18)
tick(18.524,1.172,.041,.28)
# Diffuse stone chamber, independent left and right responses, smooth tails.
b=mix.copy()
for channel in range(2):
    a=grid(2.76)
    ir=noise(len(a),140,7400)*np.exp(-3.25*a)*np.minimum(1,a/.028)
    ir=ir/np.sqrt(np.sum(ir*ir))
    mix[:,channel]+=.093*signal.fftconvolve(b.mean(1),ir)[:L]
    for ms,g in [(67,.099),(137,.083),(219,.059),(358,.031)]:
        off=int((ms+channel*17)*.001*R)
        mix[off:,channel]+=b[:-off,1-channel]*g
mix=signal.sosfilt(signal.butter(2,29,fs=R,btype='highpass',output='sos'),mix,axis=0)
x=grid(20)
mix*=np.minimum(1,x[:,None]/.13)*np.minimum(1,(20-x[:,None])/.582)**1.42
mix=np.tanh(1.673*mix)
mix*=.805/np.max(abs(mix))
print('Stereo 48k, peak/RMS dB',20*np.log10(np.max(abs(mix))),20*np.log10(np.std(mix)))
write(Path(__file__).parent/'foley.wav',R,np.int16(mix*32767))
