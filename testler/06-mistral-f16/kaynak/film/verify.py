import sys, struct, json, subprocess, re
from pathlib import Path
p=Path(sys.argv[1]).resolve()
result=subprocess.check_output(['ffprobe','-v','error','-count_frames','-threads','3','-show_entries','stream=codec_type,codec_name,profile,bit_rate,width,height,pix_fmt,avg_frame_rate,r_frame_rate,nb_frames,nb_read_frames,time_base,duration,start_time,sample_rate,channels,channel_layout,color_space:format=duration,size,bit_rate','-of','json',str(p)])
info=json.loads(result)
print(result.decode())
v,a=info['streams']
assert (v['codec_name'],v['width'],v['height'],v['pix_fmt'])==('h264',1920,1080,'yuv420p')
assert v['r_frame_rate']==v['avg_frame_rate']=='60/1' and v['nb_frames']==v['nb_read_frames']=='2400'
assert a['codec_name']=='aac' and a['sample_rate']=='48000' and a['channels']==2
assert all(float(s['duration'])==40 for s in [a,v,info['format']])
assert all(float(s['start_time'])==0 for s in [a,v])
atoms=[]
with open(p,'rb') as f:
 while f.tell()<p.stat().st_size:
  n,tag=struct.unpack('>I4s',f.read(8))
  atoms.append((tag.decode('ascii'),f.tell()-8))
  if n==0:break
  if n==1:
   n,=struct.unpack('>Q',f.read(8))
   f.seek(n-16,1)
  else:f.seek(n-8,1)
print('atoms',atoms)
d=dict(atoms)
assert d['moov']<d['mdat']
out=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-nostats','-i',str(p),'-vn','-af','ebur128=peak=true','-f','null','-'],capture_output=True,check=True).stderr.decode().split('Summary:')[-1]
print(out)
peak=re.search(r'Peak:\s+([-.0-9]+) dBFS',out)
assert peak and float(peak[1]) < -1.0
out=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',str(p)])
times=sorted(map(float,out.splitlines()))
assert len(times)==2400 and max(abs(t-i/60) for i,t in enumerate(times))<1e-6
print('All checks passed, 2400 timestamps spaced at 1/60 second')
