import os
os.environ["OPENBLAS_NUM_THREADS"]="1"
os.environ["VECLIB_MAXIMUM_THREADS"]="1"
import numpy as np
from scipy.signal import butter,sosfilt,iirpeak,lfilter
from scipy.io import wavfile
rng=np.random.default_rng(326)
sr=48000
out=np.zeros((40*sr,2))
pi=np.pi
def tt(d):return np.arange(int(d*sr))/sr
def smooth(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)
def win(t,a=.07,b=.5):return smooth(t/a)*smooth((t[-1]-t)/b)
def filter_audio(x,l,h,o=3):return sosfilt(butter(o,[l,h],fs=sr,btype='band',output='sos'),x)
def unit(x):return x/max(1e-8,np.mean(x**2)**.5)
def air(t,l,h):return unit(filter_audio(rng.normal(size=len(t)),l,h))
def cyc(f):return np.cumsum(f)*2*pi/sr
def add(start,x,amp=1,pan=0):
    idx=round(start*sr)
    if idx>=len(out):return
    n=min(len(x),len(out)-idx)
    for i,s in enumerate([-1,1]):
        sig=x*amp*np.sqrt(.5+s*.48*pan)
        out[idx:idx+n,i]+=sig[:n]
def canyon(start,x,amp,pan):
    add(start,x,amp,pan)
    for offset,level,side in [(.245,.24,-.83),(.47,.208,.91),(.839,.142,-.54),(1.193,.12,.84),(1.49,.085,-.94),(1.88,.049,.25),(2.32,.036,.75),(2.78,.023,-.31),(3.45,.018,.11)]:
        add(start+offset,filter_audio(x,48,3120/(1+offset)),amp*level,side)
t=tt(40)
for i in [-1,1]:
    level=.76+.11*np.cos(.68*t-i)+.18*np.sin(.32*t+.44*i)+.4*smooth((t-24)/3)
    surf=.025*air(t,63,425)+.006*air(t,460,3200)+.021*air(t,32,122)
    add(0,surf*level*win(t,.55,3.7),1,.84*i)
    for a in np.arange(.1,39,3.39):
        d=rng.uniform(2.8,5)
        u=tt(d)
        w=win(u,.28*d,.7*d)**1.61
        add(a+rng.uniform(0,1.65),(.019*air(u,61,382)+.012*air(u,355,1700)+.003*air(u,1400,8100))*w,.86 if a<12 else .5,.9*i)
# Cold beating resonances suspended over the coast
for j,(a,d,f,v) in enumerate([(0,13,46.25,.034),(1.43,10,69.23,.018),(4.23,11,92.61,.012),(12.13,12,32.68,.034),(18,12,49,.028),(22,18,36.709,.052),(26,14,55.12,.034),(29,11,73.46,.021),(32,8,110,.017),(34,6,146.8,.012)]):
    u=tt(d)
    p=cyc(f+.11*np.sin(1.2*u)+.13*air(u,.7,2.17))
    ch=np.sin(p)+.31*np.sin(2*p+.25)+.138*np.sin(3*p+.43)+.087*np.sin(4.003*p+1.)
    add(a,ch*win(u,d*.49,min(5,d*.43))*(.85+.15*np.sin(1.48*u)),v,(-1)**j*.43)
for a in [.86,3.86,7.5,25.77,27.15]:
    u=tt(3.3)
    bell=sum(np.sin(2*pi*u*f)*np.exp(-(2+i*.87)*u)/(i+1) for i,f in enumerate([369.13,741,895,1211,1708,2731]))
    canyon(a,bell*win(u,.005,.5),.049 if a<2 else .022,-.67)
for a in [1.49,2.36,4.78,8.04,13.07,13.43,26.6]:
    u=tt(.82)
    p=cyc(rng.uniform(920,1350)*(1+.24*np.sin(u*4.97)-.26*u+.018*np.sin(66*u)))
    sig=(np.sin(p)+.43*np.sin(p*2)+.23*np.sin(p*3)+air(u,1270,3600)*.21)*win(u,.13,.6)
    canyon(a,sig,.032 if a==13.07 else .014,.47 if a<12 else -.51)
# Chest and windpipe
for a,d,v in [(1.24,3.88,.11),(5.31,2.63,.071),(11.2,2.34,.046),(14.07,2.67,.106),(19.23,2.71,.082),(22.33,1.87,.11)]:
    u=tt(d)
    p=cyc(23+6*np.sin(u*2.05)+2*air(u,.62,4))
    sig=(.39*air(u,37,120)+.59*air(u,141,350)+.34*air(u,464,910)+.066*air(u,1100,4820))*(1+.3*np.sin(p)+.14*np.sin(2*p))+.23*np.sin(p*2)
    canyon(a,sig*win(u,d*.48,d*.48),v,.23)
def cry(a,d,level,base):
    u=tt(d);v=u/d
    f=base*np.interp(v,[0,.09,.24,.48,.81,1],[.81,1.03,1.46,1.21,.82,.59])
    f+=2.56*np.sin(u*8.23)+air(u,1,4)*1.73+air(u,8,21)*1.46
    p=cyc(f);p+=.26*np.sin(p*.43)+.31*np.sin(p*.217)+.09*air(u,28,80)
    pulse=(.5+.5*np.cos(p))**19
    exc=np.tanh((pulse-.215+.063*air(u,220,2590))*6)
    sig=.57*np.sin(p)+.43*np.sin(2*p)+.38*np.sin(p*.507)+.23*air(u,49,180)
    for freq,q,vv in [(112,3,.47),(289,4,.47),(464,6,.39),(721,3,.31),(1106,3,.19),(1895,4,.098),(3101,3,.044)]:
        b,c=iirpeak(freq,q,fs=sr)
        sig+=vv*unit(lfilter(b,c,exc))*(.71+.18*np.cos((freq%11)*u)+.11*np.sin(43*u))
    sig=np.tanh(sig*.78)*(1+.18*air(u,3,15))
    canyon(a,sig*win(u,d*.27,d*.5),level,-.089)
cry(3.13,2.38,.096,27)
cry(15.93,4.77,.364,36.3)
cry(17.03,3.92,.127,58)
cry(23.34,2.97,.139,32)
cry(33.33,4.29,.073,29)
def impact(a,d,v,pan):
    u=tt(d);p=cyc(33+63*np.exp(-u*7))
    sig=.68*np.sin(p)+.76*air(u,36,130)+.51*air(u,140,434)*np.exp(-u*7)+.143*air(u,551,4207)*np.exp(-u*14)
    canyon(a,sig*np.exp(-u*3.44/d)*win(u,.018,.4*d),v,pan)
for a in [5.39,6.89,8.03,9.45,10.48,20.63,21.58,22.22,23.42,24.06,24.69,25.68]:
    impact(a,1.56,.091 if a<23 else .179,rng.uniform(-.69,.69))
for a,d,v in [(5.79,5.63,.092),(13.09,.72,.043),(21.46,2.46,.082),(24.16,3,.223),(28.09,2.71,.164),(32.47,2.98,.13),(37.25,2.65,.069)]:
    u=tt(d)
    for s in [-1,1]:
        sig=.52*air(u,23,91)+.38*air(u,91,260)+.26*air(u,237,648)+.082*air(u,625,2968)
        canyon(a+.12*s,sig*win(u,d*.55,.45*d)**2,v,.74*s)
for j in range(205):
    a=rng.uniform(21.61,26.98) if j<154 else rng.uniform(6,10.7)
    d=rng.uniform(.067,.4)
    u=tt(d)
    sig=air(u,711,4328)+air(u,204,716)
    add(a,sig*np.exp(-u*7/d)*win(u,.004,.02),rng.uniform(.004,.041),rng.uniform(-1,1))
for s in [-1,1]:
    u=tt(4.27)
    add(25+s*.19,(.058*air(u,125,571)+.045*air(u,341,2387)+.023*air(u,1547,5503))*win(u,.93,3.1),1,.86*s)
for i in range(2):out[:,i]=filter_audio(out[:,i],22,18200)
out=np.tanh(out*1.57)
out*=win(t,.44,1.92)[:,None]*.903/np.max(abs(out))
print('peak',np.max(abs(out)),'rms',np.mean(out**2,axis=0)**.5)
wavfile.write('sound.wav',sr,(out*32767).astype(np.int16))

