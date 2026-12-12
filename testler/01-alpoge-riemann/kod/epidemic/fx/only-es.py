"""Epidemic-only V4 effects. Audio input is limited to records in the local ES catalogue."""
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
def filt(x,h=0,l=0):
 if h:x=signal.sosfilt(signal.butter(3,h,'high',fs=S,output='sos'),x,axis=0)
 if l:x=signal.sosfilt(signal.butter(3,l,'low',fs=S,output='sos'),x,axis=0)
 return x
def norm(x):return x/max(np.abs(x).max(),1e-10)
def speed(x,r):
 if r==1:return x.copy()
 return signal.resample_poly(x,1000,round(r*1000),axis=0)
def stereo(x):return np.repeat(x[:,None],2,axis=1) if x.ndim==1 else x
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

def sweep(t0,dur,g,dir=1,col=1.0,rv=.4):
 fx('swish-airy-1',t0,g-.8,.79/dur,(-dir*.85,dir*.85),rv,round(280*col),11900,anchor=.373)
def glass(t0,g,sec=1.35,shards=115):
 fx('tool-clank-1',t0+.013,g-.3,1.66,(-.45,.80),.85,811,13920,trim=.026,anchor=.019)
 fx('glass-tap-1',t0+.008,g-1.2,1.36,(.28,-.43),.70,710,12500)
def impact(at,g=0,pitch=1):
 fx('hit-dark-low',at+.036,g-6.8,pitch,0,.53,35,5400,trim=.27,anchor=.026)
 fx('impact-sub-thump',at+.047,g-10.4,1.06*pitch,0,.16,30,112,anchor=.049)
 fx('set-down-heavy-1',at+.017,g-6.6,.63*pitch,0,.65,122,5800,trim=.012,anchor=.012)
 fx('toolbox-set-1',at+.020,g-8.4,.50*pitch,.08,.74,190,6100,trim=.021,anchor=.012)
 fx('swish-airy-1',at+.023,g-10.6,.57*pitch,(.15,-.55),.94,255,6410,trim=.335,anchor=.011)
def tick(t0,g,r,pan=0):
 fx('lock-bolt-1',t0,g-3,r*.95,pan,.375,520,8400,trim=.047,dur=.113,anchor=.02)
 fx('tick-wood-2',t0,g-1,r*.88,pan*.5,.32,185,4300)
 fx('tool-clank-1',t0+.018,g-7,r*.77,-.26*pan,.44,1270,8800,trim=.021,dur=.125,anchor=.024)
def chalk(t0,g):
 t=time(.97)
 for k,r,d in [('crayon-line-1',.84,-.035),('pencil-stroke-1',.64,.037),('pencil-soft-2',1.02,.023)]:
  fx(k,t0+d,g-3,r,(rng.uniform(-.85,0),rng.uniform(.2,.9)),.74,660,10200)
 fx('glass-tap-1',t0+.005,g+1,.87,.05,.8,140,4800)
 fx('tock-deep-knock',t0+.012,g-2,.78,0,.75,130,2460)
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
 fx('tock-deep-knock',a+.008,-22+.72*i,.59,0,.12,48,228,dur=.27,fade=(.001,.076))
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
fx('swish-airy-1',17.63,-9,.66,(-.42,.57),.95,220,8600,trim=.34,anchor=.014)
fx('impact-thud-distant',17.78,-11,.87,-.15,.62,50,760)
glass(17.739,-17,.7,40)
fx('swell-wind-soft',18.46,-16,.9,(.36,-.67),.64,150,5350)
fx('switch-flick-1',19.824,-5.3,.88,0,.07,100,7700)
fx('glitch-radio-1',19.819,-11,1.39,.08,.09,1550,7990,dur=.105,fade=(.002,.034))
fx('monitor-wake-1',19.811,-13,1.38,-.12,.05,110,3900,dur=.198,anchor=.047,rev=True)

def reflections(hall,scale=1.):
 # Stereo multi-tap delay. Every echo is a delayed copy of the source bus.
 wet=np.zeros_like(hall)
 for ch in range(2):
  m=.61*hall[:,ch]+.39*hall[:,1-ch]
  for j,d in enumerate([.019,.026,.043,.052,.071,.088,.102,.132,.153,.187,.216,.245,.281,.297,.36,.402,.448,.531,.67,.74]):
   lag=round(S*scale*(d+.0037*ch*(j%4+1)))
   wet[lag:,ch]+=m[:-lag]*(.38*(-1 if (j+ch)%3==1 else 1)*np.exp(-d/.246))
 return wet
wet=np.zeros_like(hall)
for a,b in [(0,4.57),(4.8,17.36),(17.6,19.788)]:
 wet[N(a):N(b)]=reflections(hall[N(a):N(b)],1.34)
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

timeline=np.loadtxt('../../v3/docs/tempo.tsv')
def real(at):return float(np.interp(at,*timeline.T))
first=[dict(name=k,hit=round(real(at),6),start=round(real(start),6),gain_db=g,pitch=r) for k,at,start,g,r in cues]
t=time(20)
warped=np.interp(t,*timeline.T[::-1])*S
fx1=np.column_stack([np.interp(warped,np.arange(len(t)),ch) for ch in mx.T])
def gain(*pairs):return np.interp(t,pairs[::2],pairs[1::2])[:,None]
fx1=signal.sosfilt(signal.butter(2,62,'high',fs=S,output='sos'),fx1,axis=0)
fx1=fx1*gain(0,.45,2.38,.43,2.51,.68,3.01,.63,3.19,.42,4.45,.58,4.7,.52,4.98,.45,6,.51,7.8,.48,8.08,.55,9.42,.45,9.70,.38,11.22,.44,11.46,.48,12.74,.42,13.39,.41,14.58,.51,15.24,.50,16.51,.55,16.73,.26,17.57,.14,17.82,.50,18.18,.35,19.77,.33,19.821,.89,20,.71)
bus.fill(0);hall.fill(0);cues=[]
D={int(s.split('\t')[0]):float(s.split('\t')[1]) for s in Path('../../v3/docs/planlar.tsv').read_text().splitlines()[1:]}
def cut(a):
 return a/60 if a<274 else D[a]
def flutter(frames,vol,step=1):
 for i,k in enumerate(frames):
  a=cut(k);p=(-1)**i*step*(.68+.12*np.cos(i))
  v=.84+.107*i
  # Page, tooth of sprocket, weight of the card, all anchored to the frame
  fx('page-turn-soft-1',a,vol+i*.18,v*1.23,p,.18,1170,12300,trim=.045,dur=.116,anchor=.039,fade=(.009,.021))
  fx('card-place-2' if i%2 else 'card-place-1',a,vol-.75+i*.13,v,-p*.78,.15,205,4400,trim=.0 if i%2 else .13,dur=.077,anchor=.015 if i%2 else .024,fade=(.003,.012))
  if i%3==0:fx('paper-tap-1',a+.009,vol-.5,v*.79,-p*.7,.14,570,7100,anchor=.032)
def shutter(a,g,side,rate=1):
 fx('shutter-1',a,g,rate,side,.29,880,14500,anchor=.025,dur=.152,fade=(.002,.029))
 fx('latch-snap-1',a+.007,g-1,rate*.73,-side*.64,.35,230,6630,trim=.047,anchor=.019,dur=.091,fade=(.004,.026))
 fx('dial-click-1',a+.073,g-3,rate*1.38,side*.87,.31,725,9500,trim=.179,anchor=.088)
def air(a,g,d=.40,p=1,reverse=False):
 # Paper rasp and recorded air sweep
 fx('cardboard-slide-1',a,g-3,.385/d,(-.95*p,.95*p),.39,670,11300,trim=.129,dur=.318,anchor=.206,rev=reverse,fade=(.045,.045))

 fx('swish-airy-1',a,g-.9,.663/d,(-p*.75,p*.75),.37,1850,13800,trim=.071,dur=.658,anchor=.304,rev=reverse,fade=(.045,.037))
def bass(a,g=0,f=72):
 fx('impact-low-1',a+.017,g-1.6,f/72.,0,.18,49,653,anchor=.015)
 fx('safe-set-1',a+.003,g-.8,.865,0,.35,130,3100,trim=.203,anchor=.015,dur=.153)
def tv(a,g,p):
 fx('dial-click-1',a,g-.7,1.37,p,.22,400,8500,trim=.215,anchor=.052)
 fx('switch-flick-1',a+.011,g-2,1.13,-p*.5,.15,90,6800)
 fx('glitch-radio-1',a+.004,g-4,1.62,(-p,p),.09,1900,11900,trim=.005,dur=.125,anchor=.009,fade=(.001,.023))
def draw(a,g,d):
 fx('pen-check-soft-1',a,g-.7,1.12,(-.77,.72),.35,970,11400,anchor=.146)
 fx('marker-line-1',a+.009,g-3.8,.84,(.56,-.82),.26,3800,12400,anchor=.036,dur=d,fade=(.014,.066))
 fx('pencil-soft-1',a+.05,g-2,.84,(-.8,.86),.45,730,8700,trim=.43,anchor=.132,dur=.31,fade=(.021,.029))
 fx('tile-place-1',a,g,.85,.19,.58,420,9200)
def choke(a,g,d):
 fx('impact-thud-distant',a,g,.89/d,0,.2,70,935,trim=.129,dur=.87,anchor=.057,rev=True,end=a+.005)
 air(a,g-1,d,-1,True)
# Television and paper. Preserve the spoken sentence.
tv(.008,-10,-.47)
tv(cut(52),-10,.66)
flutter([52,64,74,82,88,94,99,104,108],-12.0)
tv(cut(113),-10,-.57)
air(cut(113),-16,.254,-1,True)
shutter(cut(149),-11,-.52,1.06)
flutter([149,155,160,164,167,171,174,177,179],-10.7,-1)
air(cut(179),-10,.38,1,True)
tv(cut(182),-10,.54)
fx('thud-mid-1',cut(182)+.011,-9.1,.74,-.03,.28,95,2190)
fx('latch-soft-1',cut(203),-10,.79,.17,.25,215,7250)
fx('swell-reverse-harmony',4.45,-18,1.43,0,.25,650,3700,anchor=1.59,end=4.495)
choke(4.522,-8.6,.28)
# Sharp double transient marks first lift.
A=D[284]
shutter(A+.006,-7.5,-.17,.77)
bass(A,-8.2,66)
air(A+.017,-8.6,.678,.80)
air(D[325],-9.6,.42,-1,True)
shutter(D[333],-7.5,.54,1.15)
draw(D[357],-9.8,.21)
choke(D[378],-8.4,.27)
shutter(D[382],-6,.05,.80)
bass(D[382],-8.2)
fx('lens-zoom-1',D[382]+.032,-14,1.42,(-.68,.56),.37,470,5800,trim=.512,anchor=.211)
air(D[423],-9.9,.43,.92,True)
for i,k in enumerate([431,447,460,468]):
 fx('card-flip-1',D[k],-6.8,.77+.24*i,(-1)**i*.60,.4,190,8400)
 fx('lock-unlock-1',D[k]+.008,-10,.84+i*.19,(-1)**i*-.48,.28,450,7500,trim=.12,anchor=.037)
draw(8,-7.8,.34)
air(D[496],-8.7,.48,-1,True)
bass(D[496],-9,83)
# Fast doppler pass through a dust field
sweep(D[545],.56,-8.4,1,1.93,.45)
choke(D[578]-.018,-8.5,.382)
bass(D[578],-7.0,67)
air(D[578],-8.6,.71,-1)
fx('swell-wind-soft',D[635],-12,1.39,(.71,-.73),.48,1300,6600)
air(D[635],-9.5,.557,1,True)
fx('snap-magnet-1',D[635],-7,.73,-.18,.50,310,8400)
draw(D[676],-8.7,.19)
draw(D[693],-9.5,.23)
air(D[709],-11,.33,1,True)
flutter([717,727,736,744,750,757,761],-8.2)
fx('counter-gear-1',D[717],-13,1.42,(.87,-.88),.2,890,11500,anchor=.012)
for i,k in enumerate([766,779,791,799]):
 fx('key-thock-1',D[k],-6.7,.74+i*.16,(-1)**i*.63,.29,175,5200)
 fx('key-thock-2',D[k]+.012,-8,.83+i*.14,(-1)**i*-.46,.24,480,11400)
 fx('shutter-1',D[k],-10,.8+.25*i,(-1)**i*.5,.23,2800,13600,anchor=.025,dur=.094)
choke(D[807]-.012,-8.6,.548)
bass(D[807],-8.2)
tempo=np.loadtxt("../../v3/docs/tempo.tsv")
# V4 proof cut moves from 13.84/14.20 to 13.90/14.14 in the edit timeline.
shutter(np.interp(13.90,*tempo.T),-7.2,-.55,.91)
air(np.interp(14.14,*tempo.T),-10.1,.32,-1)
draw(D[873],-7.5,.256)
bass(D[873],-7.8)
# Flashbulbs chasing the film to a sudden mechanical stop
for i,k in enumerate([922,946,959,971]):
 shutter(D[k],-6.5+.12*i,(-1)**i*.54,.85+i*.16)
 if i==1 or i==3:air(D[k]-.008,-10,.211,(-1)**(i//2),True)
t=time(D[1004]-D[959])
u=t/t[-1]
speedcurve=1.72+3.62*u**1.75-5.20*u**11
ix=np.cumsum(speedcurve)
for j,n in enumerate(['counter-gear-1','lens-zoom-1']):
 x=read(n)[::-1].mean(1)
 cycles=(ix*[.84,.52][j]+.07*S)%len(x)
 wave=np.interp(cycles,np.arange(len(x)),x)
 place(D[959],wave*(.04+u**1.55),-6-j*2,(-.68,.71) if j==0 else (.8,-.76),.07,360 if not j else 520,9700,fade=(.01,.007))

 cues.append([n,D[959],D[959],-6-j*2,'reverse ramp'])
tv(D[987],-9.6,.67)
fx('latch-snap-1',D[1004]-.019,-5.2,.96,.10,.06,180,9410,trim=.045,anchor=.021)
fx('safe-set-1',D[1004]-.026,-7,.91,0,.05,86,1760,trim=.152,anchor=.066)
# No sound under final line.
A=D[1069]
shutter(A,-7.4,.11,.74)
bass(A,-7.4,78)
air(A+.013,-9.4,.56,-.83)
fx('swish-low-1',A+.546,-11.8,.70,(-.7,.8),.35,190,3400)
fx('page-turn-soft-2',A+.554,-11.7,.60,(-.74,.83),.43,780,13800,trim=.224,anchor=.349,fade=(.13,.15))
fx('swell-wind-soft',A+1.09,-13.3,1.75,(.75,-.64),.36,1300,11950,trim=.39,anchor=.74)
fx('swell-reverse-harmony',18.382,-13.5,1.15,(.87,-.83),.54,1850,8800,trim=.95,anchor=.574)
sweep(19.4636,.44,-11,1,2.21,.43)
air(D[1190]-.02,-11,.312,.85,True)
tv(D[1190],-7.2,-.50)
# Early reflections and distance cues on short plates
wet=filt(reflections(hall,.62),539,7610)
x=filt(bus+wet*.67,48,16400)
side=filt((x[:,0]-x[:,1])*.5,212)
x=x.mean(1)[:,None]+side[:,None]*np.array([1,-1])
t=time(20)
mask=np.interp(t,
[0,.077,.12,.625,.84,1.95,2.06,2.36,2.49,3.049,3.17,3.38,4.19,4.46,4.535,4.716,4.728,16.711,D[1004],D[1069]-.008,D[1069]+.002,19.953,20],
[1,.85,0,0,.87,.87,0,0,.78,.78,0,.63,.30,1,0,0,1,1,0,0,1,1,0])
x*=mask[:,None]
x=np.tanh(x*1.46)
def report(x):
 import re
 f=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ac','2','-ar','48000','-i','pipe:0','-af','ebur128=peak=true','-f','null','-'],input=x.astype('float32').tobytes(),stderr=subprocess.PIPE,check=True)
 raw=f.stderr.decode().split('Summary:')[-1]
 return float(re.search(r'I:\s+(-?[.0-9]+)',raw)[1]),float(re.search(r'Peak:\s+(-?[.0-9]+)',raw)[1])
from scipy.ndimage import maximum_filter1d,uniform_filter1d
def adjust(x,target):
 for j in range(4):
  lu,tp=report(x)
  x=x*db(target-lu)
  lim=np.minimum(1,db(-1.65)/np.maximum(1e-8,maximum_filter1d(abs(x).max(1),1301)))
  x*=uniform_filter1d(lim,501)[:,None]
 return x
b1=adjust(fx1,-22.8)
b2=adjust(x,-19)
master=adjust(b1+b2,-17.7)
for a,b in [(4.57,4.716),(17.647272727,17.81)]:master[N(a):N(b)]=0
print('LUFS / TP',report(b1),report(b2),report(master))
second=[dict(name=k,hit=round(at,6),start=round(start,6),gain_db=g,pitch=r) for k,at,start,g,r in cues]
placements=sorted(first+second,key=lambda q:q['hit'])
assert set(used)=={p['name'] for p in placements}
print('Source count, use count',len(used),len(placements))
assert len(used)==62
# No music or other source audio is loaded at any stage.
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','f32le','-ar','48000','-ac','2','-i','pipe:0','-c:a','pcm_s24le','only-es.wav'],input=master.astype('float32').tobytes(),check=True)
Path('placements.json').write_text(json.dumps(placements,indent=1))
Path('sources.md').write_text('# Epidemic Sound efektleri\n\n'+str(len(used))+' ayrı kayıt, geri sarma dahil '+str(len(placements))+' ses yerleşimi. Kaynaklar yerel Avenox Motion arşivinin Epidemic Sound kayıtlarıdır.\n\n'+''.join(f'- `{k}` {v}\n' for k,v in sorted(used.items())))
