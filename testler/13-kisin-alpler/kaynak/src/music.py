"""Three independent stereo buses. stdout = interleaved float32 x 6, 48 kHz."""
import os,sys
for name in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','VECLIB_MAXIMUM_THREADS','MKL_NUM_THREADS'):
    os.environ[name]='1'
import numpy as np
from scipy.signal import butter, sosfilt, oaconvolve
F=48000
L=60*F
R=np.random.default_rng(910240)
pi=np.pi
beat=60/97
bar=4*beat
def freq(m):return 440*2**((m-69)/12)
def tm(seconds):return np.arange(round(seconds*F),dtype='f')/F
def env(t,x,y):return np.interp(t,x,y).astype('f')
def knee(t,rt=.02):return 1-np.exp(-t/rt)
def filt(x,fr,mode='lowpass'):
    return sosfilt(butter(3,fr,fs=F,btype=mode,output='sos').astype('f'),x,axis=0)
def noise(t,lo,hi):
    x=R.standard_normal(len(t),dtype='f')
    x=filt(x,[lo,hi],'bandpass')
    return x/(x.std()+.00001)
def add(bus,sec,x,g=1,pan=0):
    a=round(sec*F); b=min(a+len(x),L); beg=max(a,0)
    if b<=beg:return
    u=x[beg-a:b-a]*g
    bus[beg:b,0]+=u*np.sqrt(.5-.46*pan)
    bus[beg:b,1]+=u*np.sqrt(.5+.46*pan)
def piano(m,vel):
    t=tm(4.7); f=freq(m)
    y=t*0
    for i in range(1,15):
        stiff=.000045+.00000020*(m-57)**2
        hz=f*i*np.sqrt(1+stiff*(i*i-1))
        phase=2*pi*hz*t
        damp=(1.18+.37*(i-1)+.007*(m-59))
        ring=.62*np.exp(-damp*t)+.38*np.exp(-.58*damp*t)
        g=(1 if i==1 else (.54*vel**.6)*np.exp(-.38*(i-2))*(.55+.52*abs(np.sin(i*2.31))))
        a=R.uniform(-.35,.35)
        y+=g*ring*(.52*np.sin(phase+a)+.28*np.sin(phase*1.00087+a)+.20*np.sin(phase*.99881-a))
    y+=.06*noise(t,500,4100)*np.exp(-76*t)+.09*noise(t,80,460)*np.exp(-27*t)
    return vel*y*knee(t,.003)*env(t,[0,1.7,3.5,4.66],[1,1,.35,0])
def section(m,d,art=False,horn=False):
    t=tm(d); f=freq(m)
    y=t*0
    count=3 if art else 6
    for i in range(count):
        vibr=R.uniform(4.2,5.8)
        phase=t*(f*(1+R.uniform(-.0045,.0045)))+(.00011*f)*np.sin(2*pi*vibr*t+R.uniform(0,6))+R.uniform(0,1)+.05*np.sin(2*pi*t*R.uniform(.36,.72))
        wave=2*pi*phase
        y+=np.sin(wave)+.47*np.sin(2*wave)+.32*np.sin(3*wave)+.18*np.sin(4*wave)+.145*np.sin(5*wave)+.10*np.sin(6*wave)+.066*np.sin(7*wave)+.047*np.sin(8*wave)
    y=y/np.sqrt(count)
    y+=noise(t,880,5800)*(.06 if art else .015)
    if art:return knee(t,.013)*y*env(t,[0,.04,d*.51,d],[.48,1,.52,0])
    if horn:y=np.tanh(y*1.48)*1.6
    return y*knee(t,.14 if horn else .36)*env(t,[0,d*.41,d*.8,d],[.47,1,.88,0])
def drum(low=True,timbre=1.):
    t=tm(2.48 if low else 1.45); base=(47 if low else 81)*timbre
    p=2*pi*(base*t+(2.3 if low else 1.7)*knee(t,.044)+.44*knee(t,.005))
    v=(np.sin(p)*1.23+.56*np.sin(1.49*p)*np.exp(-3*t)+.43*np.sin(2.31*p)*np.exp(-9*t))*np.exp(-(4.9 if low else 8)*t)
    v+=noise(t,35,154)*.39*np.exp(-2.95*t)
    v+=noise(t,138,810)*.31*np.exp(-9*t)
    v+=noise(t,780,5150)*.34*np.exp(-40*t)
    return np.tanh(v*1.23)*knee(t,.001)
def swish(end,d,a):
    t=tm(d+2.1)
    e=np.exp(np.minimum((t-d)*4.55/d,-(t-d)*2.1))
    for j in [-1,1]:
        z=.25*noise(t,95,450)+.56*noise(t,980,3000)+.31*noise(t,4300,11100)
        z+=.22*np.sin(2*pi*(180*t+124*t*t/d))+.12*np.sin(2*pi*(460*t+340*t*t/d))
        add(fx,end-d,z*e*knee(t),a,j*.66)
def hall(x,t60,wet):
    a=tm(t60)
    for i in range(2):
        v=noise(a,98,5500)*np.exp(-a*6.91/t60)*knee(a,.06)
        v[:1450]=0
        v/=np.linalg.norm(v)
        for j in (1791,2424,3281,4167):v[j+i*149]+=R.uniform(.09,.23)
        x[:,i]+=oaconvolve(x[:,i],v)[:len(x)]*wet
keys,band,fx=[np.zeros((L,2),dtype='f') for i in range(3)]
# D, A, B minor, G. Each voicing can ring across the bar line.
chords=[(38,50,57,62,66,69),(33,45,52,57,61,64),(35,47,54,59,62,66),(31,43,50,55,59,62)]
for m in [50,57,62,66]:
    add(band,-.42,section(m,3.65),.068,R.uniform(-.74,.74))
for n in range(24):
    tick=2.47+n*bar
    if n==16 or tick>=60:continue
    q=chords[(n-(n>16))%4]; late=n>=17
    phrase=(4,2,3,1,4,2,3,2) if n%2==0 else (5,3,2,4,5,3,2,3)
    for j,idx in enumerate(phrase):
        v=[.97,.53,.6,.48,.70,.56,.67,.45][j]
        add(keys,tick+beat*j/2+R.uniform(-.005,.005),piano(q[idx],v),.18 if not late else .085,.017*(q[idx]-54))
    for i in (1,2,3):
        add(keys,tick+R.uniform(0,.017),piano(q[i],.77),.119,(-.2+i*.078))
    if n>=8:
        t=tm(bar+.55)
        m=q[0] if n%4!=0 else 26
        low=(np.sin(2*pi*freq(m)*t)+.36*np.sin(4*pi*freq(m)*t))*knee(t,.019)*env(t,[0,.27,bar-.04,bar+.51],[1.16,1,.74,0])
        add(band,tick,low,.126 if not late else .186)
        for j,m in enumerate(q[1:]):
            add(band,tick-.15,section(m,bar+.64,horn=late and j<2),(.047 if not late else .104)*(.78 if j>=3 else 1),(-1)**j*.61)
        add(band,tick+.34,section(q[-2]+12,bar+.28),.018 if not late else .058,.29)
    if n in (8,17,21):
        t=tm(3.9)
        for i in (-1,1):
            z=(noise(t,22,124)*.84+noise(t,175,1200)*.44+noise(t,1400,10000)*.21)
            add(fx,tick,z*knee(t,.003)*np.exp(-1.48*t),.126 if n==8 else .27,.7*i)
        add(fx,tick,drum(),.195 if n==8 else .415)
    if late:
        for j in range(8):
            m=q[[1,2,3,2,1,3,4,3][j]]
            add(band,tick+j*.5*beat,section(m,.41,True),[.18,.11,.174,.092][j%4],.46*(-1)**j)
            if j%2==0:add(band,tick+j*.5*beat+.013,section(m+12,.44,True),.085,.61)
        for j,a in [(0,.435),(1.5,.206),(2,.372),(3.5,.154)]:
            add(fx,tick+j*beat,drum(j%2==0,R.uniform(.92,1.15)),a,R.uniform(-.3,.3))
        for j in [1,3]:
            t=tm(.92); z=noise(t,224,4600)*np.exp(-11*t)+.21*noise(t,3400,9900)*np.exp(-6*t)
            add(fx,tick+j*beat,z*knee(t,.002),.128,R.uniform(-.2,.2))
            add(fx,tick+j*beat+.01,drum(False,1.36),.224,.1)
for n,d,a in [(0,1.52,.041),(8,2.97,.093),(17,2.17,.217),(21,1.48,.079)]:
    swish(2.47+n*bar,d,a)
for side in [-1,1]:
    t=tm(60)
    flow=noise(t,68,470)*.62+noise(t,640,3900)*.24
    flow*=.78+.2*np.sin(t*3.7+side)+.14*np.sin(t*1.6-side)
    add(fx,0,flow*env(t,[0,2,12,18,34,42,43,44.5,46,52,56,58,60],[0,.008,.005,.012,.009,.004,.006,.071,.014,.028,.017,.078,.043]),1,side*.82)
keys=filt(keys,5300);band=filt(band,5750)
hall(keys,3.7,.36);hall(band,4.9,.41);hall(fx,3.22,.54)
t=tm(60)
fx*=env(t,[0,1.1,2.37,42.0,43.18,44.25,44.54,60],[0,.063,1,1,.56,.885,1.12,1.12])[:,None]
dip=env(t,[0,.78,1.44,2.32,2.47,22.17,41.91,42.18,43.32,44.37,44.53,59.98,60],[0,.012,.142,.573,.884,.91,.954,.54,.086,.195,1,1,.6])
band*=dip[:,None];keys*=dip[:,None]
mix=np.concatenate([keys,band,fx],axis=1)
sys.stdout.buffer.write(mix.astype('<f4',copy=False).tobytes())
