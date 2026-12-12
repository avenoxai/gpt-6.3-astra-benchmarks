"""Görürüz · actual interview isolated by HTDemucs. 48 kHz dry anchor with stereo reflections."""
import numpy as np, sys
from pathlib import Path
from scipy import signal as sig
from scipy.io import wavfile
from scipy.ndimage import uniform_filter1d, maximum_filter1d, gaussian_filter1d
S=48000
N=20*S
T=np.arange(N)/S
R=np.random.default_rng(1859)
def samples(t):return round(t*S)
def span(a,b):return slice(samples(a),samples(b))
def vec(d):return np.arange(samples(d))/S
def db(n):return 10**(n/20)
def todb(x):return 20*np.log10(np.maximum(x,1e-9))
def lvl(x):return todb(np.mean(np.square(x))**.5)
def curve(t,*xy):return np.interp(t,xy[::2],xy[1::2])
def filt(x,f,b='band',order=2):return sig.sosfiltfilt(sig.butter(order,f,b,fs=S,output='sos'),x,axis=0)
def eq(x,f,g,q):
    A=10**(g/40);w=2*np.pi*f/S;a=np.sin(w)/(2*q);C=-2*np.cos(w)
    return sig.filtfilt([1+a*A,C,1-a*A],[1+a/A,C,1-a/A],x)
def read(path,mono=True):
    sr,x=wavfile.read(path)
    x=x.astype(float)
    if mono:x=x.mean(1)
    if sr!=S:x=sig.resample_poly(x,160,147)
    return x
def write(path,x):wavfile.write(path,S,np.asarray(x,'<f4'))
def window(x,a,d):
    t=np.arange(len(x))/S
    return np.minimum(1,t/a)**.87*np.minimum(1,(t[-1]-t)/d)**.87
def rms(x,d):return np.sqrt(np.maximum(1e-15,uniform_filter1d(x*x,samples(d))))
def smooth(x,d):return uniform_filter1d(uniform_filter1d(x,samples(d)),samples(d))
def offset(x,t):
    y=np.zeros_like(x);n=samples(t)
    if n>0:y[n:]=x[:-n]
    elif n<0:y[:n]=x[-n:]
    else:y=x
    return y
def room(x,tail,wait,lo,hi,flutter=.0):
    t=vec(tail)
    y=np.zeros((len(x),2))
    for ch in (0,1):
        h=R.normal(size=len(t))
        h*=np.exp(-t/(tail*.191))*curve(t,0,0,wait,0,wait+.016,1,t[-1],1)
        h=filt(h,[lo,hi]);h/=np.linalg.norm(h)
        v=sig.fftconvolve(x,h)[:len(x)]
        if flutter:
            it=np.arange(len(x))
            v=np.interp(it+flutter*S*np.sin(2*np.pi*it*(.61+.51*ch)/S),it,v)
        y[:,ch]=v
    return y
v=read('isolated/htdemucs/cnn/vocals.wav')
fine=Path('isolated/htdemucs_ft/cnn/vocals.wav')
if fine.exists() and 'basic' not in sys.argv:
    ft=read(fine)
    print('Correl',np.corrcoef(ft,v)[1,0])
    v=.31*v+.69*ft
v=filt(v,82,'high',3)
v=filt(v,11600,'low',3)
# Bring the centre of the voice forward while easing the old recording's box tone.
for f,g,q in [(168,2.7,1.1),(387,-2.85,1.18),(645,-1.15,1.45),(1200,.87,.9),(2450,2.4,1.05),(3850,1.25,1.22),(6670,2.67,1.16)]:
    v=eq(v,f,g,q)
# Speech range levelling and gentle breath-preserving expansion.
meter=todb(rms(v,.055))
gain=np.clip((-24.4-meter)*.46,-4.7,3.4)
gate=curve(meter,-69,-26,-54,-12,-44,-3.6,-38,0)
v*=db(smooth(gain+gate,.034))
s=filt(v,[4820,9950])
v-=s*smooth(np.clip((todb(rms(s,.019))+36)*.045,0,.46),.012)
# Small parallel soft-knee drive. No replacement words or generated speech.
v=.74*v+.26*np.tanh(8.6*v)/8.6
x=np.zeros(N)
parts=[(7.08,9.77,0,.079,.21,-14.42),(15.10,16.588,3.03,.17,.109,-14.63),(15.285,16.189,16.727,.098,.028,-14.15)]
for a,b,start,attack,release,goal in parts:
    y=v[span(a,b)].copy()
    y*=window(y,attack,release)
    if start==0:
        # Retain original small edit gap, taper only the damaged boundary.
        k=np.arange(len(y))/S
        y*=curve(k,0,1,.72,1,.812,.97,.834,.26,.850,1,1,1)
    if start>15:
        y*=db(curve(np.arange(len(y))/S,0,.4,.36,.73,.51,-.27,.79,.74,.89,1.74))
    x[span(start,start+b-a)]=y*db(goal-lvl(y))
# The archive opens from narrow AM tonality to full presence on ‘Riemann’.
radio=filt(x,[270,3750])
radio=.81*radio+.19*np.tanh(3.4*radio)/2.8
ratio=curve(T,0,.87,.14,.81,.38,.46,.69,.22,.825,.08,.919,0,2.7,0,3.27,.16,3.83,0,4.15,.06,4.55,.4,4.6,0)
dry=x*(1-ratio)+radio*ratio*1.15
# Short hall and stereo double, restricted to early reflections.
st=np.repeat(dry[:,None],2,axis=1)
st+=room(dry,.495,.011,310,6400,.00062)*.105
for i,(dly,g) in enumerate([(.0156,.058),(.0224,.071),(.0375,.046),(.0314,.054)]):
    st[:,i%2]+=g*offset(filt(dry,[285,4900]),dly)
def crop(a,b,r=.02):return curve(T,0,0,a,0,a+r,1,b-r,1,b,0,20,0)
def throw(a,b,taps,verb):
    raw=filt(x*crop(a,b),[394,4650])
    for q,level,pan in taps:
        echo=offset(raw,q)
        st[:,:]+=echo[:,None]*db(level)*np.sqrt([1-pan,1+pan])
    st[:,:]+=room(raw,verb,.063,395,5220,.0023)*.164
# Connect the audible source splice by carrying his real final vowel across it.
throw(.42,.82,[(.114,-24,-.69),(.175,-28,.64)],.42)
throw(1.888,2.547,[(.204545,-18.3,-.79),(.34091,-21.6,.77),(.54545,-27.2,-.22)],.92)
throw(3.61,4.061,[(.13636,-22.1,-.77),(.204545,-23.7,.67)],.56)
throw(17.038,17.613,[(.06818,-18.7,-.65),(.13636,-20.7,.71)],.48)
def preverb(a,b,d,where,stop,amp):
    z=filt(x*crop(a,b),[515,4600])
    y=room(z[::-1],d,.013,465,4280,.0017)[::-1]
    y*=curve(T,0,0,where,0,a,.71,a+.038,1,stop,0)[:,None]
    st[:,:]+=amp*y
preverb(.119,.471,.48,.001,.279,.29)
preverb(.864,1.128,.31,.689,.96,.126)
preverb(3.389,3.667,.83,2.888,3.493,.235)
preverb(16.889,17.166,.73,16.727,16.989,.347)
st*=curve(T,0,0,.014,1,2.43,1,2.68,1.22,3.125,.88,3.3,1,4.348,1,4.491,.51,4.553,0,16.727,0,16.768,1,17.58,1,17.618,.89,17.647,0)[:,None]
# Linked true stereo gain, 4 ms pre-roll, short release.
ex=np.max(np.abs(st),axis=1)
gr=np.minimum(1,.82/np.maximum(1e-9,maximum_filter1d(ex,samples(.021))))
st*=smooth(gr,.004)[:,None]
assert np.max(abs(st))<.95
write('dialogue.wav',st)
write('clean.wav',np.repeat(x[:,None],2,axis=1))
ref=read('../../v3/ses/voice.wav',False)
ref=np.pad(ref,((0,N-len(ref)),(0,0)))
mix=read('../../v3/ses/matushka.wav',False)+read('../../v3/ses/effects.wav',False)+st*.967
write('audition.wav',mix)
for a,b in [(0,2.69),(3.03,4.518),(16.727,17.647)]:
    print(a,b,'dBFS [original, new, preview]',*[round(lvl(u[span(a,b)]),2) for u in (ref,st,mix)])
print('peak',np.max(abs(st)),'correlation',np.corrcoef(st.T)[0,1])
