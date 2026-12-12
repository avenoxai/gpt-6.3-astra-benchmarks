"""Decode the delivery itself. Cross-check PCM alignment, timestamps and visible cuts."""
from pathlib import Path
import argparse,hashlib,json,subprocess
from fractions import Fraction
import numpy as np
from scipy.signal import correlate

def audio(path):
 data=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-vn','-map','0:a:0','-ar','48000','-ac','2','-f','f32le','-'])
 return np.frombuffer(data,np.float32).reshape((-1,2))

def align(movie,wav,n):
 # Search +/- 3200 samples on each stereo channel.
 start=n*800
 length=11840
 reach=3200
 channels=[]
 for ch in range(2):
  x=wav[start:start+length,ch].astype('float64')
  y=movie[start-reach:start+length+reach,ch].astype('float64')
  if np.mean(x*x)<1.e-10:continue
  r=correlate(y,x,mode='valid')
  sums=np.cumsum(np.r_[0,y*y])
  r/=np.maximum(1.e-16,np.sqrt(np.maximum(0,sums[length:]-sums[:-length])*np.sum(x*x)))
  m=int(r.argmax())
  channels.append({'channel':ch,'samples':m-reach,'score':round(float(r[m]),6)})
 return channels

def inspect():
 p=argparse.ArgumentParser()
 p.add_argument('movie',type=Path);p.add_argument('wav',type=Path)
 p.add_argument('dest',type=Path);p.add_argument('--plan',type=Path)
 p.add_argument('--cuts',default='');p.add_argument('--n',type=int,required=True)
 p.add_argument('--ticket',action='store_true')
 a=p.parse_args();movie=str(a.movie)
 meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',movie]))
 stream,= [s for s in meta['streams'] if s['codec_type']=='video']
 track,= [s for s in meta['streams'] if s['codec_type']=='audio']
 assert int(stream['nb_frames'])==a.n and stream['avg_frame_rate']=='60/1'
 assert track['channels']==2 and track['sample_rate']=='48000'
 ticks=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','packet=pts,duration','-of','json',movie]))['packets']
 pts=sorted(int(d['pts']) for d in ticks)
 base=Fraction(stream['time_base'])
 assert len(pts)==a.n and all(n*base==Fraction(i,60) for i,n in enumerate(pts))
 assert all(int(d['duration'])*base==Fraction(1,60) for d in ticks)
 print(a.movie.name,a.n,'packets, timestamp and duration verified')
 plan=json.loads(a.plan.read_text()) if a.plan else {}
 cuts=[s['f'] for s in plan.get('cuts',[]) if s['f']]+[round(float(t)*60) for t in a.cuts.split(',') if t]
 cues={n:key for n,key in plan.get('cues',[])}
 source=audio(a.wav);dest=audio(movie)
 assert abs(len(source)-a.n*800)<=1 and 0<=len(dest)-len(source)<1024
 markers=set(cuts+list(cues)+list(range(40,a.n-24,117))+[a.n-37])
 sync=[dict(frame=i,cue=cues.get(i),match=align(dest,source,i)) for i in sorted(markers) if 4<i<a.n-20]
 matches=[pair for row in sync for pair in row['match']]
 maxLag=max(abs(x['samples']) for x in matches)
 floor=min(x['score'] for x in matches)
 print('sample windows',len(matches),'max PCM shift',maxLag,'samples, min correlation',floor,flush=True)
 # Every decoded frame, in presentation order. Use filtered luma for the visual
 # step detector. Hue and fine-detail inspection is done at native size separately.
 w=480;h=round(w*stream['height']/stream['width']/2)*2
 table=[]
 data=subprocess.Popen(['ffmpeg','-v','error','-xerror','-threads','5','-i',movie,'-an','-filter_threads','3','-vf',f'scale={w}:{h}:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-'],stdout=subprocess.PIPE)
 prev=None;collisions=[];blacks=[];high=[];luma=[];change=[];hashes=set()
 for i in range(a.n):
  frame=data.stdout.read(w*h)
  assert len(frame)==w*h
  digest=hashlib.blake2s(frame,digest_size=12).digest()
  if digest in hashes:collisions.append(i)
  hashes.add(digest)
  f=np.frombuffer(frame,np.uint8).astype('int16')
  luma.append(float(f.mean()))
  if luma[-1]<5:blacks.append(i)
  high.append(float(np.mean(f>249)))
  if prev is not None:change.append(float(np.abs(f-prev).mean()))
  else:change.append(0.)
  prev=f
 assert not data.stdout.read() and not data.wait()
 for t in sorted(cuts):
  local=change[t-4:t+5]
  table.append(dict(n=t,seconds=round(t/60,5),peakOffset=int(np.argmax(local))-4,lumaStep=round(change[t],4)))
 largest=sorted((j for j in range(1,len(change)) if j not in cuts),key=lambda i:-change[i])[:10]
 samples=[dict(n=j,delta=round(change[j],4)) for j in largest]
 stop=a.n-151 if a.ticket else a.n
 freezes=[i for i in collisions if i<stop]
 out=dict(name=a.movie.name,frames=a.n,stream=stream,track=track,
  ptsOK=True,start=pts[0],last=pts[-1],base=str(base),nSamples=len(source),padding=len(dest)-len(source),maxLag=maxLag,worstCorrelation=floor,markers=sync,
  decodedDistinctLumaFrames=len(hashes),repeatedLumaFrames=collisions,activeDuplicates=freezes,dark=blacks,peakWhite=max(high),lumaRange=[min(luma),max(luma)],
  cuts=table,noncutMotion=samples)
 a.dest.parent.mkdir(exist_ok=True,parents=True)
 a.dest.write_text(json.dumps(out,indent=2))
 print('frames',a.n,'repeated',len(collisions),'active',len(freezes),'black',len(blacks),'max white',max(high))
 print('cut offsets',[k['peakOffset'] for k in table])
 assert maxLag<=2 and floor>.95 and not blacks and not freezes
if __name__=='__main__':inspect()
