"""Mistral. Procedural stereo sound bed for the 40 second camera pass."""
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from scipy.interpolate import PchipInterpolator
rate=48000
N=40*rate
rng=np.random.default_rng(7382)
t=np.arange(N,dtype=np.float64)/rate
def keys(*pairs):return PchipInterpolator(*zip(*pairs))(t)
def filt(v,lo,hi,n=2):return sosfilt(butter(n,[lo,hi],btype="bandpass",fs=rate,output='sos'),v)
def noise(lo,hi,n=2):
 a=filt(rng.standard_normal(N),lo,hi,n)
 return a/np.std(a)
def peak(s,w):return np.exp(-.5*((t-s)/w)**2)
def harmonic(f):return np.sin(np.cumsum(f)*(np.pi*2/rate))
def mod(lo,hi,d):return np.exp(np.clip(noise(lo,hi)*d,-.73,.52))
def space(a,w):
 e=np.zeros_like(a)
 for delay,mix in [(int(rate*.018),.44),(int(rate*.063),.33),(int(rate*.115),.205),(int(rate*.19),.16)]:
  e[delay:]+=a[:-delay]*mix
 return (1.-w*.37)*a+e*w
drive=keys((0,.81),(2,.89),(4.8,.98),(7.3,1.14),(10.3,.86),(13,.88),(16.2,.98),(18.25,1.08),(19,1.16),(20.74,.77),(23.3,.61),(25.7,.72),(27,1.08),(30,1.22),(33.6,.945),(37.2,1.15),(40,1.185))
power=keys((0,.72),(2,.79),(3.8,.58),(5.9,.465),(7.76,.413),(10.8,.631),(13,.74),(16,.82),(18.15,.84),(18.88,1.15),(19.63,.67),(20.54,.284),(22.04,.124),(24,.055),(26,.082),(26.69,.23),(27.04,.68),(28.8,.53),(30.38,.421),(32.7,.58),(35.52,.554),(38.5,.65),(40,.64))
pan=keys((0,-.101),(3,-.15),(7,-.138),(11,-.17),(14,-.29),(17.83,-.32),(18.6,-.458),(19.4,-.81),(22,-.656),(25,-.35),(26.8,.14),(28.5,.285),(30.89,.062),(35,.257),(40,.22))
aft=keys((0,.88),(3,.68),(6.67,.244),(8.65,.2),(12.55,.873),(18.17,1),(19.99,.935),(23,.58),(26.21,.55),(27.9,.26),(30.6,.07),(34.32,.39),(40,.663))
doppler=1+.038*np.sin(t*.94)-.21*np.tanh((t-19.006)/.272)+.159*np.tanh((t-25.93)/.96)-.063*np.tanh((t-30.1)/.86)
f=(drive*.56+.46)*doppler*(1+noise(.9,4)*.0048)
whine=(.1*harmonic(f*385)+.075*harmonic(f*771.71)+.048*harmonic(f*1534.4)+.026*harmonic(f*2319.1)+.049*harmonic(f*1334+.3*noise(.24,9)))*mod(.72,2,.147)
core=(.75*noise(37,86)+.62*noise(68,163)+.46*noise(181,343)+.376*harmonic(64.41*f)+.179*harmonic(128.83*f))*mod(2,15,.132)
crackle=filt(np.tanh(core*2.81+noise(87,366)*.52),290,4350)
thrust=core*(.69+.47*aft)+1.37*crackle*aft+(.76-.49*aft)*whine*2.3
gust=mod(.52,1.9,.171)
roar=peak(19.02,.48)+peak(26.95,.373)*.55
deck=keys((0,.06),(17,.075),(19,.15),(20.21,.76),(22,1),(25,.91),(26.76,.7),(27.18,.12),(40,.061))
wash=keys((0,.93),(3,1.1),(8,.25),(14,.53),(17,.91),(19.5,1.43),(23,.872),(26.8,1.18),(30,.3),(40,.16))
res=[]
for s in [-1,1]:
 angle=np.sqrt(1+s*pan*.88)
 plume=noise(368,1654)*.376+noise(1500,5555)*.162+noise(4320,11640)*.059
 plume*=mod(7,32,.144)
 air=(noise(70,222)*.089+noise(426,1925)*.064+noise(2143,6842)*.05)*gust
 low=noise(30,94)*.244+noise(114,277)*.244
 near=power*angle*(thrust+low+plume*drive)
 waves=(.085*noise(191,735)+.074*noise(633,3245)+.034*noise(3304,10600))*mod(.33,.793,.308)*wash
 wake=(.32*noise(27,116)+.55*noise(102,754)+.44*noise(835,3672)+.14*noise(3407,10976))*roar*angle
 hull=deck*(.14*noise(39,121)+.167*harmonic(2*np.sin(.42*t)+56.5)+.067*harmonic(113.09+np.sin(t))+.08*noise(234,523)+.053*noise(749,1904))
 hum=0
 for j,sec in enumerate([20.9,23.76,26.234]):
  k=t-sec
  hum+=peak(sec,.762)*(1+s*.47)*(.096*harmonic((1-.098*np.tanh(k/.337))*(211+28*j))+.095*noise(182,391))
 bus=space(near+wake,.25+deck*.55)+air+waves+hull+hum
 v=filt(bus,26,16900)
 res.append(v)
mix=np.array(res).T
mix=np.tanh(mix*.23)
mix*=.691/np.max(np.abs(mix))
fade=np.sin(np.pi/2*np.clip(t/.104,0,1))*np.sin(np.pi/2*np.clip((40-t)/.768,0,1))
mix*=fade[:,None]
write('mix.wav',rate,(mix*32767).astype('int16'))
print('peak',np.max(abs(mix)), 'rms',np.round(20*np.log10(np.mean(mix.reshape(40,-1)**2,axis=1)**.5),1))

