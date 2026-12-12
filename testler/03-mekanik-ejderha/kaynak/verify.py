"""Probe the actual delivery, validate every presentation timestamp, and decode QC stills."""
from pathlib import Path
import json,subprocess as sp,struct,numpy as np
from fractions import Fraction
import os
os.chdir(Path(__file__).resolve().parent)
c=Path('checks')
p=Path(json.loads((c/'delivery.json').read_text())['file'])
def probe(*args):return json.loads(sp.check_output(['ffprobe','-v','error',*args,'-of','json',str(p)]))
meta=probe('-count_frames','-show_streams','-show_format')
(c/'ffprobe.json').write_text(json.dumps(meta,indent=2))
v,a=meta['streams']
assert (v['codec_name'],v['pix_fmt'],v['width'],v['height'],v['avg_frame_rate'],v['nb_read_frames'],float(v['duration']))==('h264','yuv420p',1920,1080,'60/1','1200',20)
assert float(a['duration'])==20 and float(meta['format']['duration'])==20
pts=[int(frame['best_effort_timestamp']) for frame in probe('-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp')['frames']]
assert len(pts)==1200 and all(n*Fraction(v['time_base'])==Fraction(i,60) for i,n in enumerate(pts))
atoms={}
with p.open('rb') as fp:
    while fp.tell()<p.stat().st_size:
        start=fp.tell()
        n,key=struct.unpack('>I4s',fp.read(8))
        if n==1:n=struct.unpack('>Q',fp.read(8))[0]
        atoms[key.decode()]=start
        if n==0:break
        assert n>=8
        fp.seek(start+n)
assert atoms['moov']<atoms['mdat']
def decode(*args):
    return sp.check_output(['ffmpeg','-v','error','-xerror','-i',str(p),'-an',*args])
arr=np.frombuffer(decode('-vf','scale=160:90:flags=area','-pix_fmt','gray','-f','rawvideo','pipe:1'),np.uint8).reshape(-1,90,160).astype('f')
assert len(arr)==1200
ds=np.abs(np.diff(arr,axis=0)).mean((1,2))
luma=arr.mean((1,2))
report={'file':str(p),'size':p.stat().st_size,'boxes':atoms,'timed_frames':len(pts),'step':'1/60','minimum_luma':float(luma.min()),'maximum_luma':float(luma.max()),'identical_neighbors':int((ds==0).sum()),'largest_frame_differences':{str(k+1):round(float(ds[k]),3) for k in ds.argsort()[-7:][::-1]}}
print(json.dumps(report,indent=2));(c/'checks.json').write_text(json.dumps(report,indent=2))
assert ds.min()>0 and luma.min()>5 and luma.max()<250
indices=[0,65,269,270,491,601,703,755,805,878,1058,1199]
sel='+'.join(f'eq(n\\,{n})' for n in indices)
decode('-vf','select='+sel+',scale=960:540:flags=lanczos','-fps_mode','passthrough','-start_number','0','-y',str(c/'encoded-%02d.png'))
decode('-vf','select=not(mod(n\\,60)),scale=384:216,tile=4x5','-frames:v','1','-y',str(c/'continuity.jpg'))
