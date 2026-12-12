import json, numpy as np, subprocess, hashlib
from pathlib import Path
from scipy.signal import correlate, sosfiltfilt, butter
from scipy.ndimage import median_filter
rate,spf=48000,800
def read(path):
 data=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-map','0:a:0','-vn','-ac','2','-ar','48000','-f','f32le','-'])
 return np.frombuffer(data,np.float32).astype(float).reshape(-1,2)[:rate*48]
def db(x):return round(float(10*np.log10(1e-17+np.mean(x*x))),2)
def crop(x,a,b):return x[round(a*rate):round(b*rate)]
def mono(x):return np.mean(x,axis=1)
def lr(x):
 m=mono(x)
 s=np.diff(x,axis=1)*.5
 f=np.fft.rfftfreq(len(x),1/rate)
 p=np.mean(abs(np.fft.rfft(x*np.hanning(len(x))[:,None],axis=0))**2,axis=1)
 q=np.cumsum(p)/np.sum(p)
 return dict(dBFS=db(x),side_rel_mid=round(db(s)-db(m),2),lr_correlation=round(float(np.corrcoef(x.T)[0,1]),4),centroid=round(float(np.average(f,weights=p))),p95=round(float(f[np.argmax(q>=.95)])),p99=round(float(f[np.argmax(q>=.99)])),gt1k_dB=round(float(10*np.log10(p[f>1000].sum()/p.sum())),2))
def lag(x,y,f):
 idx=f*spf
 src=mono(y[idx:idx+rate//4])
 z=mono(x[idx-2*spf:idx+rate//4+2*spf])
 w=correlate(z,src,mode='valid')
 b=np.cumsum(np.r_[0,z*z])
 w/=np.maximum(1e-13, np.sqrt((b[len(src):]-b[:-len(src)])*np.sum(src*src)))
 return {'sample_lag':int(w.argmax()-2*spf),'correlation':round(float(w.max()),5)}
def loud(x,a,b):
 ix=np.arange(round(a*rate),round(b*rate),rate//120)
 lo,hi=ix-2400,ix+2400
 cs=np.cumsum(np.r_[0,np.mean(x*x,axis=1)])
 power=cs[hi]-cs[lo]
 j=power.argmax()
 return {'peak_sec':round(float(ix[j]/rate),4),'peak_frame':round(float(ix[j]/spf),1),'peak_100ms':round(float(10*np.log10(power[j]/4800)),3)}
out=Path('qa/listener')
for v in ['A','B']:
 d=Path('qa/r6')/v
 mp4=d/'film.mp4'
 x=read(mp4)
 y=read(d/'mix.wav')
 r={'file':str(mp4),'sha256':hashlib.sha256(mp4.read_bytes()).hexdigest()}
 score=json.loads((d/'score.json').read_text())
 scan=json.loads((d/'picture-scan.json').read_text())
 cues={f:t for f,t in score['events']}
 events={c['f']:c['name'] for c in score['records']['cuts']}
 r['sync']={}
 for f in sorted(set([34,69,125,*cues.keys(),*events.keys()])-{0}):
  delta=[e['delta'] for e in scan[f-2:f+3]]
  r['sync'][f]=dict(cue=cues.get(f),cut=events.get(f),sec=round(f/60,4),max_visual_delta_rel_frame=int(np.argmax(delta)-2) if f in events else None,**lag(x,y,f))
 print(v,'sync',len(r['sync']),set(t['sample_lag'] for t in r['sync'].values()),min(t['correlation'] for t in r['sync'].values()), 'bad cuts',[k for k,t in r['sync'].items() if t['max_visual_delta_rel_frame']])
 start=next(f for f,c in cues.items() if c=='mother')/60
 r['mother']={}
 tracks=json.loads((out/(v+'-track.json')).read_text())
 top=median_filter(np.array([w['forehead'] for w in tracks]),size=11)
 ids=np.flatnonzero(top<=top.min()+2)
 r['projected']={'crest_start':tracks[ids.min()]['sec'],'crest_end':tracks[ids.max()]['sec'],'top_lift_px':int(top[0]-top.min()),'top_lift_percent':round(float((top[0]-top.min())*100/486),2)}
 for freq in [(38,135),(380,3500)]:
  z=sosfiltfilt(butter(4,freq,btype='bandpass',fs=rate,output='sos'),x,axis=0)
  r['mother'][str(freq)]=[loud(z,start,start+1.44),loud(z,start+1.44,start+2.9),loud(z,start+2.9,45.8)]
 r['level']={}
 for a,b in [(39.7,40),(40,41),(41,42),(42,43),(43,44),(44,45),(45,45.5),(45.5,45.75),(45.75,46),(46,46.06667),(46.07,46.75),(46.78,47.44),(47.44,47.75),(47.75,48)]:
  r['level'][str(a)]=db(crop(x,a,b))
 r['end']={}
 for a,b in [(46.08,46.78),(46.78,47.42),(47.42,47.83),(46,48)]:
  z=crop(x,a,b)
  r['end'][str(a)]={**lr(z),**loud(x,a,min(b,47.95))}
 print(v,r['projected'],r['mother'],r['level'],r['end'])
 r['frames']=[{'frame':f,'dBFS':db(x[f*spf:(f+1)*spf])} for f in range(round(start*60),2880)]
 (out/(v+'-meter.json')).write_text(json.dumps(r,indent=2))
