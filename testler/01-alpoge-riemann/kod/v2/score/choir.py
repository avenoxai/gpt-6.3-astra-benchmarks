"""İspat | original sample-based orchestral arrangement with local Logic and GarageBand sounds."""
import numpy as np, subprocess, re, warnings, json, functools
from scipy.io import wavfile
from scipy import signal as sig
from pathlib import Path
warnings.filterwarnings('ignore',message='Chunk.*')
gpath=Path('/Library/Application Support/GarageBand/Instrument Library/Sampler/Sampler Files')
vox=Path('/Library/Application Support/Logic/Alchemy Samples/Vocals/Solo Vocals')
ds=Path('/Library/Application Support/Logic/EXS Factory Samples/Drum Kit Designer Consolidated/Drum Kit Designer/Stereo')
sfxdir=Path.home()/'Projects/avenox-motion/sfx'
sr=48000
n=sr*20
t=np.arange(n)/sr
r=np.random.default_rng(20261859)
def vec(d):return np.arange(round(sr*d))/sr
def line(x,*xy):return np.interp(x,xy[::2],xy[1::2])
def filt(x,f,b='low',order=2):return sig.sosfilt(sig.butter(order,f,b,fs=sr,output='sos'),x,axis=0)
def rms(x):return np.sqrt(np.mean(x*x)+1e-16)
def peak(x):return abs(x).max()+1e-8
def db(a):return 10**(a/20)
def env(x,a=.001,b=.02):return np.clip(x/a,0,1)*np.clip((x[-1]-x)/b,0,1)
def trans(k):return 2**(k/12)
def hz(k):return 440*trans(k-69)
def track():return np.zeros((n,2))
bed,vox1,vox2,horns,violins,pulse,kit,low,hits,air,space=map(lambda _:track(),range(11))
def add(bus,q,x,g=1,pan=0):
    off=round(q*4800)
    a=max(0,-off)
    b=min(n-off,len(x))
    if b<=a:return
    z=x[a:b]
    if z.ndim==1:z=z[:,None]
    bus[off+a:off+b]+=g*z*np.sqrt([1-pan,1+pan])
def resample(x,speed,length=None):
    idx=np.arange(0,len(x)-1,speed)
    if length is not None:idx=idx[:length]
    return np.interp(idx,np.arange(len(x)),x)
@functools.lru_cache(None)
def source(fname):
    sr0,x=wavfile.read(fname)
    x=x.astype(float)
    if x.ndim>1:x=x.mean(1)
    x/=peak(x)
    cut=max(0,np.argmax(abs(x)>.061)-int(sr0*.008))
    return x[cut:],sr0/sr
table={}
def register(name,folder,oct=0):
    table[name]=[]
    for p in folder.glob('*.wav'):
        m=re.search(r'([A-G])(#?)([0-9])(?: M)?$',p.stem)
        if m is None:continue
        a,b,c=m.groups(); key=(int(c)+1+oct)*12+'C D EF G A B'.index(a)+int(b!='')
        table[name].append((key,p))
    assert table[name],name
for name,d in [('str','String Ensemble'),('hn','French Horns/French Horns_nA_sus_f'),('hns','French Horns/French Horns_stac_f1'),('tb','Trombones/Trombones_nA_sus_ff'),('tbs','Trombones/Trombones_stac_ff1'),('bs','Tuba Solo/Tuba_stac_ff1')]:register(name,gpath/d)
for name,d in [('am','Amanda Aa'),('tom','Solo Tom Oh'),('tom2','Solo Tom Ahh'),('ta','Cherry Stacc Ta'),('ana','Anastacia Stacc Aa'),('ele','Eleanor Stacc Aa')]:register(name,next(vox.rglob(d)),1)
def note(bus,name,q,k,d,g,pan=0,det=.0,offset=0,attack=.009,rel=.073,fall=.0):
    paths=table[name]
    nearest=min(abs(p-k) for p,_ in paths)
    pool=[b for b in paths if abs(b[0]-k)<=nearest+.22]
    pitch,path=pool[r.integers(len(pool))]
    raw,speed=source(path)
    speed*=trans(k-pitch+det)
    a=round(offset*sr)
    raw=raw[a:a+round(d*4800*speed)+6]
    if len(raw)<64:return
    x=resample(raw,speed,round(d*4800))
    w=np.arange(len(x))/sr
    x=x/max(.066,rms(x[:round(sr*.4)]))
    gain=env(w,attack,min(w[-1]*.37,rel))*(1-fall+fall*np.exp(-w/.095))
    add(bus,q,x*gain,g,pan)
@functools.lru_cache(None)
def drumraw(name,stamp):
    file=ds/('SoCal Kit '+name+'_consolidated.caf')
    raw=subprocess.run(['ffmpeg','-v','error','-ss',str(max(0,stamp-.075)),'-i',str(file),'-t','1.67' if name=='Crash' else '0.73','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout
    x=np.frombuffer(raw,dtype='<f4').astype(float)
    x=x[max(0,np.argmax(abs(x)>.081*peak(x))-48):]
    return x/peak(x)
stamps={'Toms':[29.725,32.58,190.01,203.9,210.03,206.965,248.435,243.325],'Kick':[4.14,6.02,21.185,22.44],'Crash':[9.65,34.30,77.465,129.65],'Snare':[.005,1.86,5.785,15.82,22.965],'HiHat':[97.04,268.215,271.835]}
def drum(bus,q,kind,g,speed=1,pan=0,ix=None,d=None,reverse=False):
    raw=drumraw(kind,stamps[kind][r.integers(len(stamps[kind])) if ix==None else ix])
    x=resample(raw,speed,round(d*sr) if d else None)
    x=x*env(np.arange(len(x))/sr,.0003,.065 if not kind=='Crash' else .31)
    if reverse:x=x[::-1]
    add(bus,q,x,g,pan)
def effect(q,name,g,speed=1,pan=0):
    x,m=source(sfxdir/(name+'.wav'))
    add(air,q,resample(x,m*speed),g,pan)
duck=np.ones(n)
def stomp(q,g=1):
    drum(kit,q,'Kick',g*1.53,.85,0,1)
    drum(kit,q+.025,'Toms',g*.77,.57,-.32,2)
    drum(kit,q+.056,'Toms',g*.69,.74,.41,4)
    x=vec(.453)
    tone=np.sin(2*np.pi*np.cumsum(45+165*np.exp(-x/.018)+640*np.exp(-x/.0017))/sr)
    add(kit,q,np.tanh(1.62*tone)*np.exp(-x/.123)*env(x,.0005,.048),g*.86)
    i=round(q*4800)
    a=vec(.252)[:n-i]
    duck[i:i+len(a)]=np.minimum(duck[i:i+len(a)],line(a,0,1,.003,.12,.061,.27,.13,.84,.239,1))
def sn(q,g=1):
    drum(kit,q,'Snare',g*1.03,.78,0,1)
    drum(kit,q+.07,'Snare',g*.68,.91,.39,3)
    drum(kit,q-.051,'Snare',g*.67,.67,-.45,2)
    drum(hits,q-.065,'Toms',g*.58,.66,.08,0)
def shock(q,g):
    for pn,s in [(-.76,.72),(.76,.88)]:drum(air,q,'Crash',g*.41,s,pn,d=1.45)
    x=vec(1.42)
    y=np.sin(2*np.pi*np.cumsum(29+115*np.exp(-x/.061)+440*np.exp(-x/.006))/sr)
    add(hits,q,np.tanh(y*1.45)*np.exp(-x/.42)*env(x,.0004,.145),.66*g)
    effect(q,'paper-stack-drop',.63*g,.52)
def drone(q,k,d,g,drop=0):
    x=vec(d*.1)
    dist=drop*line(x,0,0,x[-1]*.64,0,x[-1],1)
    p=2*np.pi*np.cumsum(hz(k+dist+6*np.exp(-x/.023)))/sr
    a=np.sin(p)+.21*np.sin(2*p)+.135*np.sin(3*p)
    l=np.sin(2*np.pi*4.97*x)*.53+np.sin(p*.493)*.41
    grind=np.tanh(4.15*a+1.3*np.sin(p*3.008+l)+np.sin(4.01*p+np.sin(p*2.34)))
    mid=filt(np.sin(4.1*grind)+.83*grind,[125,1170],'band')
    add(low,q,(.76*np.sin(p)+.21*np.tanh(2.1*a)+.51*mid)*env(x,.004,.062),g)
def hall(source,d,lo,hi,delay=.016):
    w=vec(d)
    for a in range(2):
        ir=r.normal(size=len(w))*np.exp(-w/(d*.177))*line(w,0,0,delay,0,delay+.027,1,d,1)
        ir=filt(ir,[lo,hi],'band')
        ir/=np.linalg.norm(ir)
        space[:,a]+=sig.fftconvolve(source[:,a],ir)[:n]
def choir(q,k,d,g):
    for j,p in enumerate([-.87,.87,-.48,.48,-.19,.19]):
        name=['am','am','am','am','tom','tom2'][j]
        key=k if j<4 else k-12
        note(vox1,name,q-.19+r.uniform(-.07,.1),key,d+.47,g*(.207 if j<4 else .177),p,r.uniform(-.18,.18),r.uniform(0,.073),.063,.142)
def chant(q,k,g):
    for j,p in enumerate([-.53,.53,-.92,.92,-.13,.21]):
        name=['ana','ele','ta','ta','ele','ana'][j]
        note(vox2,name,q-.09+r.uniform(-.06,.06),k-(12 if j>3 else 0),3.35,g*(.18 if j not in [2,3] else .102),p,r.uniform(-.18,.18),attack=.006,rel=.119)
def long(q,k,d,g):
    note(horns,'hn',q-.24,k-12,d+.66,g*.47,-.45,.036,attack=.035,rel=.13)
    note(horns,'hn',q-.13,k-12,d+.57,g*.41,.48,-.067,attack=.041,rel=.11)
    note(horns,'tb',q-.19,k-24,d+.55,g*.48,-.02,.024,attack=.033,rel=.107)
    note(violins,'str',q-.48,k,d+.99,g*.51,-.47,.018,attack=.07,rel=.155)
    note(violins,'str',q-.47,k,d+.89,g*.39,.55,-.02,attack=.087,rel=.127)
    choir(q,k,d,g*1.12)
def stab(q,k,g):
    note(horns,'tbs',q-.15,k,3.51,.21*g,-.39,.021,rel=.089)
    note(horns,'hns',q-.12,k+12,3.31,.14*g,.41,-.08,rel=.117)
    note(horns,'bs',q-.27,k-12,3.81,.16*g,-.03,.009,rel=.128)
def strum(q,k,g,pan,accent=False):
    note(pulse,'str',q-.09,k,1.95,.163*g,pan,r.uniform(-.07,.07),.11,.015,.094,.69)
    note(pulse,'str',q-.067,k-12,2.19,.101*g,-pan,r.uniform(-.07,.07),.096,.013,.083,.65)
    if accent:note(pulse,'hns',q-.1,k,2.21,.105*g,-.21,.02,.003,.014,.087,.74)
def lift(q,d,g):
    x=vec(d*.1)
    for pan in [-.77,.77]:
        snd=filt(r.normal(size=len(x)),[390,7300],'band')*(x/x[-1])**2.4
        add(air,q-d,snd*env(x,.001,.028),g*.327,pan)
        small=min(d*.1,.83)
        drum(air,q-small*10,'Crash',g*.42,.91,pan,1,small,True)
# Intro in E minor, real DOX low pulse under the archival line.
_,song=wavfile.read('ES/DOX.wav')
song=song.astype(float).mean(1)
song=resample(song,75/74,round(4.56*sr))
add(bed,0,song/rms(song)*env(np.arange(len(song))/sr,.008,.094),.15)
effect(0,'paper-stack-drop',.59,.84)
effect(.44,'paper-flip-2',.37,1.21,-.24)
for j,q in enumerate([0,4,8,12,16,20,24,26,28,30,32,34,36,38,39,40,41,42,43,44,45]):
    effect(q,'typewriter-key',.176,r.uniform(.83,1.04)+q/120,.3*(-1)**j)
    if q>=12:effect(q,'paper-flip-3',.19,r.uniform(.83,1.21)+q/70,-.25*(-1)**j)
for q,k in [(0,64),(16,67),(32,66)]:
    choir(q+.11,k,15.62 if q!=32 else 13,.055)
    note(violins,'str',q,k-12,15,.056,-.37,attack=.197)
    note(violins,'str',q,k-5,15,.034,.44,attack=.212)
    stomp(q,.46)
for j,q in enumerate([16,20,24,26,28,30,32,34,36,38,39,40,41,42,43,43.5,44,44.5,45]):
    drum(hits,q,'Toms',.165+.018*j,.49+.019*j,(-1)**j*.51)
    if q>=32:drum(hits,q,'Snare',.085+.012*j,.74+.015*j)
lift(45.7,20,.76)
# Tonal roots and arcs. Soprano is split against rhythm section for a widescreen call/answer.
bars=[
 (40,[52,55,59],[(0,76,10.9),(11,74,2.8),(14,71,1.81)]),
 (36,[48,52,55],[(0,72,7.9),(8,71,4.9),(13,67,2.9)]),
 (43,[55,59,62],[(0,71,5.95),(6,74,5.82),(12,76,3.84)]),
 (38,[50,54,57],[(0,69,7.6),(8,74,5.91),(14,78,1.84)]),
 (40,[52,55,59],[(0,79,7.61),(8,78,2.9),(11,76,4.84)]),
 (36,[48,52,55],[(0,79,5.87),(6,76,5.79),(12,72,3.78)]),
 (38,[50,54,57],[(0,81,6.07),(6,78,4.7),(11,74,4.9)]),
 (35,[47,51,54],[(0,78,5.74),(6,75,7.28)]),
 (40,[52,55,59],[(0,83,7.85),(8,79,5.76),(14,78,1.88)]),
 (40,[52,55,59],[(0,76,7.66)])]
for i,(root,chord,mel) in enumerate(bars):
    q=48+i*16
    end=13.2 if i==7 else 7.92 if i==9 else 16
    if i%2==0 or i==9:shock(q,1.17 if i in [0,8,9] else .91)
    for j,k in enumerate(chord):
        note(violins,'str',q-.41,k+12,end+.91,.041+.007*j,[-.71,.23,.73][j],attack=.053,rel=.21)
        note(violins,'str',q-.23,k,end+.71,.037,[.59,-.63,-.04][j],attack=.075,rel=.18)
        choir(q,k+12,end,.074 if i<4 else .095)
    for a,k,d in mel:
        long(q+a,k,d,.199 if i<4 else .232)
        # Doubled choral line an octave down on the tenor side.
        for pos in [-.59,.59]:
            note(vox1,'tom',q+a-.12,k-24,d+.44,.087,pos,r.uniform(-.095,.095),.023,.028,.15)
        if a==0 and i in (0,4,6,8):
            chant(q+a,k-12,.29)
    for j,a in enumerate(range(0,16,2)):
        if a>=end-.51:continue
        strum(q+a,chord[[0,2,1,2,0,2,1,2][j]]+12,.81 if j%2 else 1.03,(-1)**j*.53,a in (0,6,8,14))
        if i>=4 and a+1<end-.44:strum(q+a+1,chord[(j+1)%3]+12,.45,-.63*(-1)**j)
        drum(hits,q+a,'HiHat',.11 if j%2 else .065,.84,.27*(-1)**j,d=.144)
    for a in [0,3,6,8,11,14]:
        if a>=end-.41:continue
        strong=a in [0,8]
        if strong or a in [6,14] or i in [2,4,6,8]:stomp(q+a,1.02 if strong else .68)
        stab(q+a,root+12,.92 if strong else .57)
        if a in [0,6,11] or (i>=4 and a in [3,8]):chant(q+a,chord[2]+12,.217 if strong else .178)
        drum(hits,q+a,'Toms',.67 if strong else .53,.75 if a%2 else .59,(-1)**a*.3)
        if a in (3,11):drum(hits,q+a,'Snare',.45,.59,.14)
    for a in [4,12]:
        if a>=end:continue
        sn(q+a,.95 if a==12 else .71)
    for a in [0,8]:
        if a>=end:continue
        drone(q+a,root-12 if root>=40 else root,min(end-a,7.92),.94,(-11 if i==9 else 0))
    if i in (0,2,4,6,8):
        for j in [0,6,11]:
            drum(kit,q+j,'Snare',.77,.71,.32)
    if i in (1,3,5,7):
        lift(q+end,5.97,.64 if i<7 else .96)
        for j in range(5):
            drum(hits,q+end-3+j*.57,'Toms',.26+.063*j,.84-.084*j,.23*(-1)**j)
effect(193.4,'paper-flip-2',.48,1.36)
hall(vox1*.57+vox2*.57+horns*.22+violins*.29,2.68,230,6450,.023)
hall(hits*.42+kit*.24+pulse*.29+air*.2,1.37,187,7900,.013)
hall(vox1*.29+horns*.16,4.5,313,6100,.055)
for name in ['bed','vox1','vox2','horns','violins','pulse','kit','low','hits','air','space']:print(name,round(20*np.log10(rms(globals()[name][5*sr:])),2))
p=duck[:,None]
band=2.07*vox1+1.65*vox2+.87*horns+.89*violins+1.06*pulse
band=filt(band,96,'high')+.21*filt(band,[675,2670],'band')
band=filt(band,13200)
band+=.12*filt(np.tanh(5.3*band),[226,3400],'band')
mix=band*(.55+.45*p)+1.17*kit+.94*hits+.83*air+1.21*bed+.87*low*p+.85*space*(.43+.57*p)
mix=filt(mix,24,'high')
gate=line(t,0,1.12,3.19,.95,4.53,.85,4.61,.04,4.79995,.035,4.8,1.18,4.97,1,17.258,1,17.377,.034,17.59998,.034,17.6,1.25,17.83,1,19.18,1,19.2,1.15,19.48,.89,19.78,.64,20,0)
mix*=gate[:,None]*env(t,.001,.062)[:,None]
mix=np.tanh(mix*.54)
mix=filt(mix,17500)
def measure(x):
    result=subprocess.run(['ffmpeg','-v','info','-f','f32le','-ar','48000','-ac','2','-i','pipe:0','-af','loudnorm=I=-12:LRA=7:TP=-1.7:print_format=json','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True).stderr.decode()
    j=json.loads(result[result.rfind('{'):result.rfind('}')+1])
    return float(j['input_i']),float(j['input_tp'])
v,tp=measure(mix)
print(v,tp)
mix*=db(min(-10.86-v,-1.67-tp))
print(measure(mix),np.corrcoef(mix.T)[0,1])
wavfile.write('choir.wav',sr,(mix*2147483647).astype(np.int32))
