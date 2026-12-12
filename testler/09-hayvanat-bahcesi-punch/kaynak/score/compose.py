"""A Small Armful of Sun. Original short film cue. Scored with local Logic and GarageBand instruments plus DSP."""
from pathlib import Path
import numpy as np
import scipy.signal as sig
import scipy.ndimage as nd
from scipy.io import wavfile as wav
from functools import lru_cache
import re, warnings
warnings.simplefilter("ignore",wav.WavFileWarning)
R=44100
rng=np.random.default_rng(261225)
sin=np.sin
tau=np.pi*2
N=60*R
M=np.zeros((N,2))
W=M.copy()
def times(n):return np.arange(round(n*R))/R
def amp(x): return np.sqrt(np.mean(x*x)+1e-14)
def unit(x):return x/amp(x)
def bpf(x,lo,hi,n=2):
    return sig.sosfilt(sig.butter(n,[lo,hi],fs=R,btype='bandpass',output='sos'), x, axis=0)
def noise(t,lo,hi,n=2):return unit(bpf(rng.normal(size=len(t)),lo,hi,n))
def freq(m):return 440*2**((m-69)/12)
def clamp(x):return np.clip(x,0,1)
def fade(x):return .5-.5*np.cos(np.pi*clamp(x))
def env(t,a=.01,d=.05):return fade(t/a)*fade((t[-1]-t)/d)
def put(s,x,g=.05,p=0,w=.25):
    i=round(s*R)
    if i<0:x=x[-i:];i=0
    if i>=N:return
    x=x[:N-i]
    if x.ndim==1:x=x[:,None]
    p=np.asarray(p)
    if p.ndim>0:p=p[:len(x)]
    x=x*np.stack([np.sqrt(1-p),np.sqrt(1+p)],axis=-1)*g
    M[i:i+len(x)]+=x
    W[i:i+len(x)]+=x*w
samp=Path('/Library/Application Support/GarageBand/Instrument Library/Sampler/Sampler Files')
piano=Path('/Library/Application Support/Logic/EXS Factory Samples/01 Acoustic Pianos/Steinway Piano_consolidated.caf')
ste=np.memmap(piano,mode='r',offset=4096,dtype='>i2').reshape(-1,2)
pn={36:5128192,39:5952512,42:6885376,46:7634944,48:8565760,51:9375744,54:9987072,57:10770432,60:11357184,63:11707392,66:12300288,69:12679168,72:13153280,75:13572096,78:13813760}
def midi(p):
    a,b,c=re.search(r'([A-G])(#?)([1-7])(?: M)?\.wav$',p.name).groups()
    return 'C D EF G A B'.index(a)+int(bool(b))+12*(int(c)+1)
bank={'pn':pn}
for k,d in dict(st='String Ensemble/??[nm]*',ff='String Ensemble/??f*',fl='Flute Solo/*sus*/*',fs='Flute Solo/*mp1/*',hn='French Horns/*sus_mf/*',hf='French Horns/*sus_f/*',hs='French Horns/*stac_f*/*',tb='Trombones/*sus_ff/*',ts='Trombones/*stac_ff*/*').items():
    bank[k]={midi(p):p for p in sorted(samp.glob(d+'.wav'))}
@lru_cache(None)
def load(k,key):
    f=bank[k][key]
    if k=='pn':
        x=ste[f-200:f+round(R*(2.47 if key>72 else 2.95))].astype(float)
    else:
        sr,x=wav.read(f); x=x.astype(float)
        if x.ndim==1:x=x[:,None]
        assert sr==R
    ref=np.max(np.mean(x[:len(x)//2048*2048].reshape(-1,2048*x.shape[1])**2,axis=1))**.5
    return x/ref
def note(k,s,m,d,g,p=0,w=.35,att=None,rel=None,lp=0):
    key=min(bank[k],key=lambda a:abs(m-a))
    factor=2**((m-key+(.04 if k in ('ff','st') else -.08 if k=='pn' else 0))/12)
    raw=load(k,key)
    at=att or {'st':.16,'ff':.065,'pn':.004,'fl':.035}.get(k,.007)
    rt=rel or {'st':.46,'ff':.22,'pn':.45,'fl':.11,'hn':.18,'hf':.15}.get(k,.09)
    t=times(min((len(raw)-2)/factor/R,d+rt))
    x=np.stack([np.interp(t*R*factor,np.arange(len(a)),a) for a in raw.T],axis=1)
    if lp:x=bpf(x,35,lp)
    put(s,x*env(t,at,rt)[:,None],g,p,w)
def pad(s,c,d,v,br=False,delay=.027):
    for i,m in enumerate(c):
        note('ff' if br else 'st',s+delay*rng.uniform(-1,1),m,d,v*(1 if i==0 else .78),[.14,.48,-.54,-.28,.25,-.32][i],.47,att=min(d*.32,.12 if br else .45),rel=.29 if br else .62,lp=6700 if br else 3800)
def bass(s,m,d,g):
    t=times(d+.18); u=t*freq(m)*tau
    put(s,env(t,.048,.23)*(sin(u)+.28*sin(2*u)+.1*sin(3*u)),g,0,.02)
def bar(s,m,g,p=0):
    t=times(1);u=t*freq(m)*tau
    x=sin(u)*np.exp(-t*6)+.26*sin(3.992*u)*np.exp(-t*18)+.18*sin(9.21*u)*np.exp(-t*35)+.1*noise(t,400,2200)*np.exp(-t*85)
    put(s,x*env(t,.002,.05),g,p,.36)
def drum(s,f,g,p=0,length=.8,ring=1):
    t=times(length);u=t*f*tau
    v=u-((.28 if ring else .45)*f*tau*.06)*np.exp(-t/.06)-.95*np.exp(-t/.003)
    x=(sin(v)+.43*sin(v*1.54+.2)*np.exp(-t*6)+.24*sin(v*2.21)*np.exp(-t*8))*np.exp(-t*4/length)
    x+=noise(t,100,670)*.5*np.exp(-t*15/length)+noise(t,600,4500)*.24*np.exp(-t*47/length)
    put(s,np.tanh(x*1.17)*env(t,.0018,.035),g,p,.25)
def shaker(s,g,p,d=.11):
    t=times(d)
    put(s,noise(t,4400,13100)*env(t,.018,.085), g,p,.15)
def boom(s,g,life=2.2):
    t=times(life);phase=tau*(40*t-1.61*np.exp(-t/.032)-2*np.exp(-t/.4))
    z=np.exp(-t*3.7/life)*(sin(phase)+.29*sin(2*phase)+.18*sin(3*phase)+.36*noise(t,36,190))
    z+=.57*noise(t,150,4500)*np.exp(-t*17/life)
    put(s,np.tanh(z)*env(t,.003,.1),g,0,.38)
    for p in [-.7,.7]:
        put(s+.018,noise(t,1200,6500)*env(t,.006,.2)*np.exp(-t*7/life),g*.12,p,.68)
def sweep(s,d,v,k=1):
    t=times(d);a=t/d
    for f,l,h,b in [(.72,65,290,1),(.67,180,1150,.46),(.6,1300,7800,.17)]:
        put(s,noise(t,l,h)*np.exp(-((a-f)/.18)**2)*env(t,.04,d*.19),v*b,k*.83*np.tanh(6*(a-.6)),.32)
def rain(s,d,v,a=.3,z=.5):
    t=times(d)
    for p in [-.83,.83]:
        x=noise(t,110,650)+.5*noise(t,400,3900)+.33*noise(t,2250,8800)
        put(s,x*env(t,a,z)*(1+.12*sin(4.5*t+p)+.06*sin(8*t-2*p)),v,p,.04)
def bird(s,base,p,v=.012,k=3):
    for j in range(k):
        d=rng.uniform(.115,.21); t=times(d);r=t/d
        f=base*rng.uniform(.84,1.1)*(1+rng.uniform(.135,.26)*sin(r*rng.uniform(4.4,7.3)-1)+.031*sin(t*173)+rng.uniform(-.14,.16)*r)
        u=tau*np.cumsum(f)/R
        put(s,(sin(u)+.22*sin(2*u)+.14*noise(t,2300,5600))*env(t,.055,.069),v,p,.62)
        s+=d*rng.uniform(1.02,1.5)
# Morning, in 12/8. The top line comes back on piano at half speed.
print('Flight',flush=True)
chords=[[38,45,54,57,64],[35,42,50,54,61],[31,43,54,59,62],[33,45,52,57,62],[35,42,50,54,62],[31,43,50,59,66],[38,45,54,57,64],[33,45,52,57,61]]
for i,c in enumerate(chords):
    s=i*2
    pad(s,c,1.86,.032,i in [3,4,6])
    bass(s,c[0],1.89,.053)
    for j,ix in enumerate([1,3,2,4,3,2,1,3,4,2,3,4]):
        bar(s+j/6+rng.uniform(-.008,.008),c[ix]+(12 if ix<3 or j%3==2 else 0),(.073 if j%3==0 else .041)*rng.uniform(.8,1.13),-.44+.29*(j%4))
    if i!=0:
        for j in range(12):
            shaker(s+j/6+rng.uniform(-.01,.01),(.011 if j%3==0 else .006)*rng.uniform(.6,1.3),.43 if j%2 else -.4)
        for j,f,g in [(0,72,.175),(2,151,.063),(3,185,.108),(5,134,.078),(6,88,.112),(8,74,.13),(9,177,.092),(11,112,.06)]:
            drum(s+j/6+rng.uniform(-.008,.008),f*rng.uniform(.97,1.03),g,.27 if j%2 else -.24,.37 if j%3 else .66)
    if i in [0,2,4,6]:
        note('hn',s,c[2],1.27,.043,.24)
        note('hn',s+.03,c[3],1.58,.036,-.29)
for i,(s,m,d) in enumerate([(0.5,69,.27),(.83,74,.6),(1.5,76,.39),(2,78,1),(3,76,.26),(3.33,74,.55),(4,71,.77),(4.83,74,.58),(5.5,78,.41),(6,76,1.23),(7.33,73,.37),(7.67,69,.26),(8,74,.45),(8.5,78,.27),(8.83,81,.97),(10,79,.69),(10.83,78,.44),(11.33,74,.53),(12,76,.34),(12.44,78,.78),(13.33,74,.57),(14,73,.69),(14.83,69,.39),(15.33,64,.37)]):
    note('fl',s-.04,m,d,.067,-.13,.47,lp=5600)
    if d>.47:note('hn',s-.038,m-12,d-.04,.041,.28)
for s in [0,6,11,16]:
    boom(s,.16 if s==0 else .115,1.55)
rain(0,17,.0081,.25,1.7)
rain(9.8,6.5,.0127,1.6,.85)
for k,(s,f) in enumerate([(.17,1950),(1.43,2380),(3.75,2950),(5.5,1660),(7.1,2400),(9.3,2100),(11.1,1600),(12.8,2200),(14.2,1850),(42.6,2100),(46.35,2860),(53,2080)]):
    bird(s,f,.65*(-1)**k,.0137 if s<16 else .0049,3 if k%2==0 else 2)
for s,d,g,k in [(-.26,1.1,.05,1),(3.2,1.2,.04,-1),(5.13,1.27,.075,1),(8.6,.71,.05,1),(10.14,1.27,.071,-1),(15.2,1.25,.076,1),(17.58,2.99,.093,-1),(19.3,1,.095,1)]:
    sweep(s,d,g,k)
for s in [11.15,11.49,11.78,12.42,12.73,13.43,13.71,14.08,14.5]:
    t=times(.4)
    x=noise(t,400,3400)*np.exp(-t*13)+noise(t,2300,8000)*np.exp(-t*10)*.58
    put(s,env(t,.012,.07)*x,.026,(s-13)*.42)
    sweep(s-.07,.35,.014)
# The two giants
print('Duel',flush=True)
def growl(s,d,g,p,lion=True):
    t=times(d); r=t/d
    def jitter(speed):
        u=np.arange(0,d+1/speed,1/speed)
        return np.interp(t,u,rng.normal(size=len(u)))
    f=np.interp(r,[0,.075,.19,.28,.43,.58,.72,.88,1],[48,64,104,131,102,98,70,42,32] if lion else [65,93,147,154,150,124,96,63,51])
    f=f*(1+.083*jitter(46)+.047*jitter(20)+.035*sin(tau*8*t)+.05*jitter(178))
    a=fade((r-.05)/.19)*(1-fade((r-.52)/.42))
    pulse=tau*np.cumsum(f)/R
    sub=tau*np.cumsum(f*(.47+.032*jitter(20)))/R
    throat=sin(pulse+.29*sin(sub)+.51*sin(2*pulse)+.185*jitter(530))
    throat+=.77*sin(sub+.68*sin(2*sub)+.06*jitter(320))
    th=np.tanh(2.45*throat)
    wind=noise(t,80,2800)*(1.3+th)*(.62 if lion else .23)
    source=th+wind
    x=.76*unit(bpf(th,38,200,2))
    x+=unit(bpf(source,170,380))*(1-a*.68)*.82
    x+=unit(bpf(source,420 if lion else 290,770 if lion else 487))*(.17+.71*a)
    x+=unit(bpf(source,850,1340))*(.15+.24*a)
    x+=unit(bpf(source,1700,2600))*(.064+.12*a)
    x+=noise(t,1200,4800)*.15*(.8+th)
    h=env(t,d*.17,d*.37)*(.61+.32*a+.06*jitter(18)+.08*jitter(6))
    put(s,np.tanh(x*.91)*h,g,p,.43)
    return x
def strike(s,g,pan):
    t=times(.41);u=tau*(rng.uniform(106,118)*t-.89*np.exp(-t/.021))
    x=np.exp(-19*t)*(sin(u)+.7*sin(rng.uniform(1.28,1.39)*u)+.21*sin(2.37*u))
    x+=.73*noise(t,210,780)*np.exp(-t*41)+noise(t,720,4100)*np.exp(-t*100)
    put(s,np.tanh(x*1.6)*env(t,.001,.02),g,pan,.29)
def crunch(s,g,p):
    t=times(.54); x=noise(t,210,1450)*np.exp(-t*15)+.65*noise(t,2600,9300)*np.exp(-t*19)
    put(s,np.tanh(x*1.6)*env(t,.0018,.11),g,p,.28)
    for j in range(18):
        t=times(.07); x=noise(t,470,5900)*np.exp(-t*76)
        put(s+rng.uniform(.025,.36),x*env(t,.0008,.012),g*rng.uniform(.059,.16),rng.uniform(-.8,.8),.38)
for s,d,c,g in [
 (16,1.85,[34,41,50,57,62],.035),(18,1.76,[33,40,49,58,64],.039),
 (20,3.77,[38,45,50,53],.025),(24,2.92,[34,41,53,57],.024),
 (27,1.4,[31,38,46,57],.033),(28.5,1.35,[33,40,49,58],.04),
 (30,1.92,[38,45,53,57,62],.034),(32,1.87,[36,43,52,55,60],.034),
 (34,1.43,[34,41,50,57,62],.035),(35.5,1.3,[33,40,49,58,64],.039),
 (37,2.1,[38,45,50,57],.032)]:
    pad(s,c,d,g,s<20 or s>=27)
    bass(s,c[0],d,.078 if d<2 else .056)
    if s<20 or (s>=27 and s!=37):
        for j in range(round(d*4)):
            pulse=[0,2,0,0,2,1,0,2][j%8]
            key=c[pulse] + (12 if pulse==0 else 0)
            note('ff',s+j*.25-.029,key,.105,.057 if j%3==0 else .033,-.26,.3,att=.031,rel=.102)
            if j%3==0 or j==4:
                note('ts',s+j*.25-.038,c[0],.158,.056 if j==0 else .033,.28,.44)
                note('hs',s+j*.25-.042,c[2],.176,.047,-.23,.38)
            if s>=27 and d>1.5: shaker(s+.125+j*.25,.0075,-.63)
    if s in [16,18,20,24,30,32,34,37]:
        note('tb',s-.026,c[0],1.1 if s!=37 else 1.75,.052,.22,.5,lp=3300)
        note('hf',s,c[1],.89 if s!=37 else 1.9,.048,-.22,.49)
        if s in [16,18,30,34,37]:note('hf',s+.011,c[-1],.95,.043,-.1,.43)
for s in [16,18,27,28.5,30,32,34,35.5]:
    for j,f,g in [(0,57,.22),(.38,94,.111),(.5,124,.088),(.76,86,.17),(1,62,.22),(1.27,151,.104),(1.5,109,.14),(1.76,88,.09)]:
        if (s in [27,28.5,34,35.5] and j>=1.45) or (s==28.5 and j>=.8) or (s==35.5 and j>=.9):continue
        drum(s+j+rng.uniform(-.008,.008),f,g,.23*(-1)**int(j*4),.99 if j==0 else .66)
for j in range(12):
    s=18.5+j*.125; drum(s,137-j*5,.058+.007*j,.47*(-1)**j,.34)
boom(20,.24,1.56)
for j in range(6):
    s=21+j*.375
    strike(s,.34 if j%2==0 else .29,-.34 if j%2==0 else -.04)
    drum(s+.01,89 if j%2==0 else 102,.159,-.2,.34)
    sweep(s-.134,.178,.047,(-1)**j)
growl(22.39,1.32,.141,-.16,False)
sweep(23.39,.92,.057,-1)
boom(24,.154,1.57)
growl(24.63,1.92,.18,.17)
for j in range(11):
    s=27+j*.218+rng.uniform(-.019,.019)
    for q in range(2):
        k=(-1)**q;p=k*(1-j/12)*.55
        drum(s+.081*q,72+q*45+rng.uniform(-12,12),(.159 if q==0 else .094)*rng.uniform(.76,1.17),p,.33)
        crunch(s+.084*q,.044*rng.uniform(.64,1.13),p)
for s,d,v,k in [(26.15,1.16,.07,1),(28.99,.77,.092,-1),(29.42,.81,.117,1),(30.58,.4,.067,-1),(31.5,.76,.075,-1),(32.29,.74,.15,1),(33.17,.48,.067,-1),(34.24,.48,.064,1),(35.8,.72,.12,-1),(36.31,.94,.156,1),(37.66,.58,.071,-1)]:
    sweep(s,d,v,k)
for s,g,p in [(29.3,.16,.57),(30,.38,0),(30.87,.22,-.3),(32.85,.24,.2),(34.15,.15,.37),(36.25,.24,-.38),(37,.51,0),(38.12,.26,.29)]:
    strike(s,g*.83,p)
    crunch(s,g*.48,p)
    boom(s,.79*g,3.93 if s==37 else 1.31)
    drum(s+.025,62,g*.68,p,.84)
growl(31.31,.97,.099,.05)
growl(33.48,.88,.088,-.18,False)
growl(35.41,1.19,.121,.2)
# Instead of bringing the percussion back, linger on the open fifth.
print('Sunset',flush=True)
rain(37.12,22.7,.0033,2.25,2.21)
pad(39,[45,50,57,64],3.03,.022)
note('st',39.14,69,3.8,.015,-.26,.74,att=1.64,rel=.86,lp=3300)
t=times(3.96)
put(39.66,noise(t,930,5700)*env(t,3.49,.53),.009,-.04,.71)
for i,m in enumerate([50,57,62,64,69,74,81]):
    t=times(2.89);u=t*freq(m)*tau
    put(40.39+i*.345,(sin(u)+.14*sin(3*u))*env(t,1.12,1.46),.012,-.72+i*.23,.73)
def felt(s,m,v,d=1.81):
    note('pn',s,m,d,v*(.78 if m<48 else 1.07),(m-58)*.013,.55,lp=3190 if m>57 else 1830)
for i,(s,c) in enumerate([
 (44,[38,45,54,57,64]),(47.03,[35,42,50,54,61]),(50.08,[31,43,54,59,62]),(53.11,[33,45,52,57,62]),(56.24,[38,45,54,57,64])]):
    if i>0:pad(s+.02,c[1:],2.77 if i!=4 else 2,.0165 if i in [2,3] else .011)
    for j,key in enumerate([c[0]+(12 if c[0]<35 else 0),c[1],c[2],c[3],c[2],c[4]]):
        if i==4:
            if j>3:break
            offset=[0,.086,.23,.315][j]
        else:offset=[0,.479,.978,1.526,2.018,2.542][j]
        if i==2 and j==1: key=50
        if i==3 and j==1: key=49
        felt(s+offset+rng.uniform(-.015,.015),key,[.063,.041,.049,.04,.032,.029][j],min(2.54,3-offset))
for s,m,v,d in [
 (44.73,69,.099,1.96),(45.217,74,.113,1.71),(46.29,76,.086,1.26),(47.055,78,.102,2.26),
 (48.64,76,.079,1.24),(49.21,74,.069,1.74),(50.06,71,.102,1.64),(51.26,74,.09,1.89),
 (52.33,78,.078,1.3),(53.17,76,.096,2.12),(54.63,73,.08,1.42),(55.41,69,.069,1.36),
 (56.48,62,.048,2.46),(56.64,74,.082,2.38)]:
    felt(s,m,v,d)
for s,m in [(45.26,74),(47.1,78),(51.29,74),(53.19,76),(56.66,74)]:
    t=times(2.9); u=t*freq(m+12)*tau
    put(s,(sin(u)+.16*sin(3*u))*env(t,.014,.7)*np.exp(-1.86*t),.011,-.16,.92)
# Stereo room with independent diffuse tails and cross reflection.
print('Room',flush=True)
for ch in [0,1]:
    t=times(3.45)
    a=noise(t,128,6400)*np.exp(-t*3.17)*fade((t-.021)/.081)
    a+=.59*noise(t,140,2280)*np.exp(-t*2.26)*fade((t-.039)/.104)
    a*=.67/np.linalg.norm(a)
    for i,d in enumerate([.026,.039,.053,.078,.114,.189,.275]):
        a[round(R*(d+rng.uniform(-.005,.005)))]+=.32*(-1)**(ch+i)*(.84**i)
    M[:,ch]+=sig.oaconvolve(.74*W[:,ch]+.26*W[:,1-ch],a)[:N]
M=bpf(M,31,17100)
loud=np.max(np.abs(M),axis=1)
def db(x):return round(20*np.log10(max(x,1e-8)),1)
def stats(x):
    for i in range(0,60,2):
        a=x[i*R:(i+2)*R]
        print(i,db(amp(a)),db(np.max(np.abs(a))),end=' / ' if i%8!=6 else '\n')
    print()
stats(M)
M*=np.interp(times(60),[0,16,19,30,37,39,41.3,43.97,56,59.99],[1.63,1.63,1.42,1.42,1.26,1.48,1.96,1.9,1.88,1.91])[:,None]
M*=env(times(60),.029,1.49)[:,None]
M*=1.025
# Stereo-linked lookahead, then a smooth saturator.
peak=nd.maximum_filter1d(np.max(np.abs(M),axis=1),size=round(.048*R))
gain=np.minimum(1,1.21/(peak+1e-8))
gain=nd.uniform_filter1d(gain,size=round(.039*R))
M*=gain[:,None]
M=.944*np.tanh(M/.967)
stats(M)
from subprocess import run
run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','pipe:0','-ar','48000','-c:a','pcm_s24le','-metadata','title=A Small Armful of Sun','master.wav'],input=M.astype('<f4').tobytes(),check=True)
print('Channel correlation',np.corrcoef(M.T)[0,1])
