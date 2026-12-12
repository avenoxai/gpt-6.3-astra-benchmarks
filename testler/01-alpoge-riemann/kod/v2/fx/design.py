"""Acoustic effects for 167 yil v2. Frame-locked 20 s; no music bed."""
from pathlib import Path
import numpy as np, json, subprocess
from scipy import signal, ndimage
from scipy.io import wavfile
from functools import lru_cache
root=Path.home()/'Projects/avenox-motion'
cat=json.loads((root/'sfx/catalog.json').read_text())
S=48000
rng=np.random.default_rng(171026)
def N(t): return int(round(t*S))
def db(d):return 10**(d/20)
def time(d):return np.arange(N(d))/S
def sine(ph):return np.sin(2*np.pi*ph)
def tone(f):return sine(np.cumsum(f)/S)
def filt(x,h=0,l=0):
 if h:x=signal.sosfilt(signal.butter(3,h,'high',fs=S,output='sos'),x,axis=0)
 if l:x=signal.sosfilt(signal.butter(3,l,'low',fs=S,output='sos'),x,axis=0)
 return x
def norm(x):return x/max(np.abs(x).max(),1e-10)
def noise(t,h=0,l=0):return norm(filt(rng.normal(size=len(t)),h,l))
def speed(x,r):
 if r==1:return x.copy()
 return signal.resample_poly(x,1000,round(r*1000),axis=0)
def stereo(x):return np.repeat(x[:,None],2,axis=1) if x.ndim==1 else x
def env(t,a,p,b,c=None):
 return np.interp(t,[0,a,p,b, t[-1]],[0,1,1, c or 0,0])
def taper(x,a=0.001,b=0.012):
 a,b=min(len(x),N(a)),min(len(x),N(b))
 if a:x[:a]*=np.linspace(0,1,a)[:,None]**1.5
 if b:x[-b:]*=np.linspace(1,0,b)[:,None]**1.5
 return x
bus=np.zeros((N(20),2)); hall=bus.copy(); used={}; cues=[]
def place(start,x,g,pan=0,rv=.1,h=0,l=0,fade=(.001,.012),end=20,width=.78):
 x=stereo(x).copy()
 x=filt(x,h,l)
 p=N(start); stop=min(p+len(x),N(end))
 x=x[max(-p,0):stop-p];p=max(p,0)
 if len(x)==0:return
 x=taper(norm(x),*fade)
 mid=x.mean(1)
 x=mid[:,None]+width*(x-mid[:,None])
 if isinstance(pan,tuple): pan=np.linspace(*pan,len(x))
 pans=np.ones(len(x))*pan
 x=x*np.sqrt(np.column_stack((1-pans,1+pans)))*db(g)
 bus[p:stop]+=x;hall[p:stop]+=x*rv
@lru_cache(None)
def read(k):
 a=cat[k];assert 'Epidemic' in a['license']
 used[k]=a['source_detail']
 sr,x=wavfile.read(root/a['file'])
 x=norm(x.astype(float))
 if sr!=S:x=signal.resample_poly(x,S,sr,axis=0)
 return x
def fx(k,at,g,r=1,pan=0,rv=.1,h=0,l=0,trim=0,dur=None,anchor=None,rev=False,fade=(.001,.013),end=20,width=.78):
 y=read(k);y=y[N(trim):N(trim+dur) if dur else None]
 if rev:y=y[::-1]
 anchor=cat[k]['peak_s']-trim if anchor is None else anchor
 if rev:anchor=len(y)/S-anchor
 s=at-anchor/r
 cues.append([k,round(at,4),round(s,4),g,r])
 place(s,speed(y,r),g,pan,rv,h,l,fade,end,width)
def crunch(t,f,amp=1,body=.35):
 f0=f+(.8*f)*np.exp(-t/.121)+170*np.exp(-t/.013)
 phase=2*np.pi*np.cumsum(f0)/S
 x=np.tanh(amp*(np.sin(phase)+.54*np.sin(2*phase+.28)+.25*np.sin(3*phase+.54)))*np.exp(-t/body)
 return x
def sweep(t0,dur,g,dir=1,col=1.0,rv=.4):
 t=time(dur);p=t/dur;cut=p-.43
 vel=1/(1+np.abs(cut*15)**1.72)
 body=noise(t,90*col,690*col)*.72
 air=noise(t,560*col,5500*col)*.37
 f=135*col+col*220/(1+np.exp(cut*25))
 x=vel*(body+air+.13*tone(f)+.06*tone(1.9*f))
 place(t0-dur*.43,x,g,(-dir*.9,dir*.9),rv,fade=(.04,.09))
def glass(t0,g,sec=1.35,shards=115):
 t=time(sec);x=np.zeros((len(t),2))
 for i in range(shards):
  start=int(len(t)*rng.uniform(0,.96)**3)
  u=t[:min(N(.30),len(t)-start)]
  f=np.exp(rng.uniform(np.log(1110),np.log(6860)))
  shape=np.exp(-u/rng.uniform(.011,.064))*(1-np.exp(-u/.00015))
  wave=(sine(f*u)+.26*sine(f*1.43*u)+.22*sine(f*2.57*u)+.08*rng.normal(size=len(u)))*shape
  wave*=rng.uniform(.18,1)*np.exp(-t[start]*2.1)
  p=rng.uniform(-.99,.99)
  x[start:start+len(u)]+=wave[:,None]*np.sqrt([1-p,1+p])
 place(t0,x,g,0,.88,720,13300,fade=(.00015,.021),width=1)
 t=time(.245);x=noise(t,1300,13700)*np.exp(-t/.047)
 place(t0,x,g+1,0,.69,fade=(.00015,.02))
def impact(at,g=0,pitch=1):
 fx('hit-dark-low',at+.036,g-6.8,pitch,0,.53,35,5400,trim=.27,anchor=.026)
 fx('impact-sub-thump',at+.047,g-10.4,1.06*pitch,0,.16,30,112,anchor=.049)
 fx('set-down-heavy-1',at+.017,g-6.6,.63*pitch,0,.65,122,5800,trim=.012,anchor=.012)
 fx('toolbox-set-1',at+.020,g-8.4,.50*pitch,.08,.74,190,6100,trim=.021,anchor=.012)
 fx('swish-airy-1',at+.023,g-10.6,.57*pitch,(.15,-.55),.94,255,6410,trim=.335,anchor=.011)
 t=time(1.8)
 place(at,crunch(t,43*pitch,1.73,.34),g-8.3,0,.25,42,750)
 x=np.column_stack([(noise(t,100,580)+.43*noise(t,620,4300))*np.exp(-t/.21) for _ in range(2)])
 place(at+.003,x,g-9.1,0,.88,90,5500)
def tick(t0,g,r,pan=0):
 fx('lock-bolt-1',t0,g-3,r*.95,pan,.375,520,8400,trim=.047,dur=.113,anchor=.02)
 fx('tick-wood-2',t0,g-1,r*.88,pan*.5,.32,185,4300)
 fx('tool-clank-1',t0+.018,g-7,r*.77,-.26*pan,.44,1270,8800,trim=.021,dur=.125,anchor=.024)
def chalk(t0,g):
 t=time(.97)
 for k,r,d in [('crayon-line-1',.84,-.035),('pencil-stroke-1',.64,.037),('pencil-soft-2',1.02,.023)]:
  fx(k,t0+d,g-3,r,(rng.uniform(-.85,0),rng.uniform(.2,.9)),.74,660,10200)
 dust=np.zeros(len(t))
 for _ in range(190):
  ix=N(.81*rng.random()**3);u=t[:N(.02)]
  dust[ix:ix+len(u)]+=rng.normal(size=len(u))*np.exp(-u/.003)*np.exp(-t[ix]*3.6)
 place(t0,dust,g-3,(-.40,.84),.96,860,12200)
 x=np.column_stack([noise(t,380,2800)*np.exp(-t/.106)+noise(t,2700,9600)*np.exp(-t/.179)*.53 for _ in range(2)])
 place(t0,x,g,0,.84,170,11100)
 fx('glass-tap-1',t0+.005,g+1,.87,.05,.8,140,4800)
 fx('tock-deep-knock',t0+.012,g-2,.78,0,.75,130,2460)
def crowd(at,g):
 t=time(2.23);y=np.zeros((len(t),2))
 for i in range(114):
  j=N(.30*rng.random()**1.7);u=t[:len(t)-j];k=rng.uniform(.93,1.25)
  f=rng.uniform(152,382)*(1+.31*np.tanh((u-.08)*7)-.20*u+rng.uniform(.012,.025)*sine(rng.uniform(3.6,6.3)*u)+.07*sine(rng.uniform(.25,.82)*u))
  ph=np.cumsum(f)/S
  glot=(ph%1-.5)*2
  formants=0
  for fr,b,w in [(640,165,1),(1080,182,.57),(2490,340,.19),(3220,370,.08)]:
   formants+=w*signal.lfilter(*signal.iirpeak(fr*k,fr/b,fs=S), glot)
  s=formants*(1-np.exp(-u/.16))*np.exp(-u/rng.uniform(.65,2.2))
  p=rng.uniform(-.99,.99)
  y[j:]+=s[:,None]*np.sqrt([1-p,1+p])
 diffuse=np.column_stack([noise(t,255,1800)+.21*noise(t,1580,4500) for _ in range(2)])
 y=norm(y)+.64*diffuse*(1-np.exp(-t/.095))[:,None]
 place(at,y,g,0,.99,180,4250,(.048,.57),width=1.1)
# old CRT, mechanical contact and the ghost of a signal
fx('lamp-switch-1',.012,-8,.85,-.29,.23)
fx('switch-flick-1',.041,-9,.7,.13,.21)
fx('monitor-wake-1',.078,-15,1.15,0,.18,96,2500,anchor=.051,dur=.465,fade=(.002,.104))
fx('glitch-radio-1',.031,-20,1.24,.19,.2,1350,5600,dur=.128,fade=(.001,.045))
fx('ambience-space-wind-soft',0,-25,1,0,.23,130,2660,trim=42,dur=4.56,anchor=0,fade=(.054,.21))
fx('riser-rumble-soft',4.506,-17,.635,0,.16,40,1200,dur=2.5,end=4.562)
fx('swell-low-air',4.537,-16,.88,(-.41,.50),.22,250,4650,anchor=1.34,end=4.56)
fx('hit-dark-low',4.59,-20,.67,0,.1,38,1100,rev=True,anchor=.30,end=4.564)
for i,a in enumerate([.41,1.23,1.99,2.68,3.31,3.86,4.31]):
 tick(a,-24+.84*i, .84+i*.039, (-1)**i*.43)
 for delay,hz,amp in [(0,65,-19),(.143,76,-23)]:
  t=time(.35)
  x=crunch(t,hz,1.4,.055)*(1-np.exp(-t/.009))
  place(a+delay,x,amp+.65*i,0,.17,48,247)
for i,a in enumerate([2.493,2.61,2.71,2.789,2.857,2.917,2.97,3.011,3.049]):
 r=1.01+.118*i
 fx('page-turn-soft-1' if i%2==0 else 'page-turn-soft-2',a,-17+i*.43,r,(-1)**i*.59,.23,390,10200,trim=.0 if i%2==0 else .415,fade=(.005,.043))
sweep(2.895,.70,-15.5,1,1.4,.23)
# Glass shock, mechanical hull and expanding room.
impact(4.8,1.2)
glass(4.802,-9,1.33,145)
fx('page-turn-soft-2',4.846,-6,1.12,(-.83,.81),.43,515,8300,trim=.53,anchor=.036)
fx('paper-tap-1',4.813,-6,.79,.2,.73,185,8400,trim=.057,anchor=.009)
fx('ambience-space-wind-soft',4.803,-22,.94,0,.59,170,4000,trim=21,dur=9.96,anchor=0,fade=(.15,.54))
for j,(a,r,d) in enumerate([(5.60,1.16,-1),(6.4,1.36,1),(7.2,1.18,-1)]):
 sweep(a,.62/r,-10,d,1.05+j*.27)
 fx('page-turn-soft-2',a-.003,-8.6,r,(.68*d,-.62*d),.48,610,9170,trim=.28,fade=(.025,.05))
 fx('page-turn-soft-1',a+.048,-9.1,r*1.31,-d*.28,.4,455,9800)
 fx('swish-low-2',a,-10,.81*r,(-.77*d,.77*d),.4,45,690)
 fx('card-flip-1',a+.027,-9.0,r*.75,-d*.3,.4,220,6600)
 fx('impact-low-1',a+.021,-12.5,.83+j*.14,0,.2,55,550)
fx('swell-low-air',7.97,-12,.97,(.40,-.43),.41,168,3540)
chalk(8.,-6.9)
fx('impact-thud-distant',8.045,-8.6,1.10,0,.78,45,1450)
fx('shimmer-warm-hologram',8.28,-17,1.07,(.21,-.3),.77,450,5510)
fx('drone-space-hum',7.99,-20,.91,0,.61,95,2230,trim=14,dur=3.9,anchor=0,fade=(.17,.73))
fx('texture-granular-deep',9.49,-11,.88,(.70,-.7),.49,92,8400)
fx('riser-micro-1',9.56,-9,.78,0,.26,60,1830)
sweep(9.548,1.06,-8.4,-1,.68,.64)
fx('impact-sub-thump',9.64,-7.5,.94,0,.4,32,128,anchor=.041)
fx('bass-dive-soft',9.60,-10,1.22,0,.33,40,303)
fx('hit-dark-low',9.68,-9,.96,0,.53,58,1300,anchor=.296)
t=time(1.5)
x=crunch(t,39,1.89,.43)+.37*noise(t,390,1170)*np.exp(-t/.61)
place(9.60,x,-8,0,.52,40,1360)
fx('texture-granular-deep',10.19,-14,1.32,(-.52,.73),.65,142,2000,rev=True)
sweep(11.18,.62,-10,1,1.75,.77)
chalk(11.2,-7.3)
glass(11.23,-18,.82,33)
fx('impact-thud-distant',11.24,-9,1.28,0,.54,56,1650)
fx('pencil-soft-2',11.81,-13,.72,(-.42,.78),.4,710,9020)
fx('riser-micro-2',12.79,-11,1.33,0,.36,62,3200)
fx('glitch-sub-hit-1',12.832,-7.2,.98,0,.16,46,1600)
fx('glitch-osc-1',12.80,-11,.74,-.23,.36,630,7600)
fx('glitch-low-1',12.953,-11,1.14,(.46,-.46),.24,260,4720)
for i,a in enumerate([12.83,12.972,13.18,13.304,13.41,13.498,13.569]):
 fx('data-process-1',a,-14+.4*i,1.02+i*.147,(-1)**i*.64,.31,690,7200,trim=i*.037,dur=.132,anchor=.008)
fx('lock-mortise',14.4,-8,.89,0,.5,310,6600)
fx('riser-rumble-soft',14.34,-12.2,1.85,0,.34,70,4170,dur=2.56)
sweep(14.34,.56,-9.7,1,.96)
impact(14.40,.78,.88)
fx('tool-clank-1',14.452,-7.2,.47,-.14,.92,210,7650)
fx('safe-close-1',14.427,-5.8,.60,.08,.69,98,5120)
fx('lever-clunk-1',14.52,-8,.73,-.24,.69,153,5680)
fx('glitch-radio-1',14.414,-14,.79,.44,.29,2450,7800,dur=.12)
fx('swell-low-air',16.252,-14,.915,(-.64,.58),.27,112,3640,end=16.416)
for i,a in enumerate([15.2,15.6,15.8,16.0,16.2]):
 tick(a,-8+i*.60,.78+i*.125,(-1)**i*.41)
 fx('tock-deep-knock',a+.014,-13+i*.29,.81+.07*i,0,.39,75,450)
fx('hit-dark-low',17.39,-16,.87,0,.08,45,315,rev=True,anchor=.28,end=17.36)
impact(17.60,1.27,1.08)
crowd(17.623,-9.9)
fx('swish-airy-1',17.63,-9,.66,(-.42,.57),.95,220,8600,trim=.34,anchor=.014)
fx('impact-thud-distant',17.78,-11,.87,-.15,.62,50,760)
glass(17.739,-17,.7,40)
fx('swell-wind-soft',18.46,-16,.9,(.36,-.67),.64,150,5350)
fx('switch-flick-1',19.824,-5.3,.88,0,.07,100,7700)
fx('glitch-radio-1',19.819,-11,1.39,.08,.09,1550,7990,dur=.105,fade=(.002,.034))
fx('monitor-wake-1',19.811,-13,1.38,-.12,.05,110,3900,dur=.198,anchor=.047,rev=True)
t=time(.105)
place(19.798,sine(7450*t-17650*t*t)*np.exp(-t/.024),-22,.04,.02,fade=(.002,.015))
# Spacious hall with asymmetric early reflections, dried out at vacuum cuts.
wet=np.zeros_like(hall)
for a,b in [(0,4.57),(4.8,17.36),(17.6,19.788)]:
 src=hall[N(a):N(b)]
 for ch in range(2):
  t=time(2.86)
  ir=((1-np.exp(-t/.13))*np.exp(-t/.361)*rng.normal(size=len(t)))
  ir=filt(ir,144,5600)
  ir/=np.sqrt((ir**2).sum())
  for off,w in zip([.03,.053,.087,.117,.151,.211,.265],[.32,-.25,.19,.19,-.165,.134,.108]):
   ir[N(off+rng.random()*.012)]+=w
  wet[N(a):N(b),ch]=signal.oaconvolve(.62*src[:,ch]+.38*src[:,1-ch],ir)[:len(src)]
wet=filt(wet,160,6600)
mx=filt(bus+wet*.65,28,15800)
side=filt((mx[:,0]-mx[:,1])*.5,151)
mx=mx.mean(1)[:,None]+side[:,None]*np.array([1,-1])
t=time(20)
curve=np.interp(t,[0,.23,.25,2.38,2.49,3.1,3.24,4.52,4.57,4.79998,4.8,16.29,16.45,17.27,17.359,17.59998,17.6,19.68,19.786,19.797,19.806,19.92,20],[.78,.76,.54,.57,.83,.86,.56,1.01,0,0,1,.97,.16,.20,0,0,1,.98,.04,.03,.92,.88,0])
mx*=curve[:,None]
mx=np.tanh(mx*1.37)
mx=mx*db(-1.6)
for a,b in [(4.57,4.8),(17.36,17.60)]:mx[N(a):N(b)]=0
peak=np.max(abs(mx));print('Peak dB',round(20*np.log10(peak),1))
for a,b in [(0,2.5),(2.5,3.05),(3.05,4.57),(4.8,5.60),(5.6,8),(8,9.6),(9.6,11.2),(11.2,12.8),(12.8,14.40),(14.4,15.2),(15.2,16.45),(16.45,17.36),(17.6,18.4),(18.4,19.79),(19.8,20)]:
 x=mx[N(a):N(b)];print(a,b,'rms',round(10*np.log10((x*x).mean()),1),'peak',round(20*np.log10(np.max(abs(x))),1),'corr',round(np.corrcoef(x.T)[0,1],2))
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','f32le','-ar','48000','-ac','2','-i','pipe:0','-c:a','pcm_s24le','fx.wav'],input=mx.astype('float32').tobytes(),check=True)
Path('credits.md').write_text('# Efekt kaynakları\n\nBu kesitteki '+str(len(used))+' Epidemic Sound efekti, Avenox Motion yerel kataloğundan. Yayın kapsamını hesap ve kanal için ayrıca teyit edin. Cam parçacıkları, tebeşir tozu, stadyum uğultusu, bas darbeleri, kalp atışları ve salon yankısı bu iş için sentezlendi.\n\n'+''.join(f'- `{k}` {v}\n' for k,v in sorted(used.items())))
Path('placements.json').write_text(json.dumps([dict(name=k,target=t,source_start=s,gain_db=g,rate=r) for k,t,s,g,r in sorted(cues,key=lambda row:row[1])],indent=1))
