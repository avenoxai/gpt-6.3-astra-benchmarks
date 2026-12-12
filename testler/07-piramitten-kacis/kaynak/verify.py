import json,re,subprocess as sp,sys
from pathlib import Path
r=json.load(open('rendition.json'))
f=sys.argv[1] if len(sys.argv)>1 else r['file']
assert r['frames']==2400 and len(set(r['hashes']))==2400 and r['finish'][1] and not r['finish'][2]
probe=json.loads(sp.check_output(['ffprobe','-threads','2','-v','error','-count_frames','-show_entries','format=duration,size:stream=index,codec_name,width,height,pix_fmt,r_frame_rate,avg_frame_rate,duration,nb_frames,nb_read_frames,sample_rate,channels,channel_layout,start_time','-of','json',f]))
print(json.dumps(probe,indent=2))
v,a=probe['streams']
assert v['codec_name']=='h264' and v['width']==1920 and v['height']==1080 and v['pix_fmt']=='yuv420p'
assert v['r_frame_rate']==v['avg_frame_rate']=='60/1' and v['nb_frames']==v['nb_read_frames']=='2400'
assert a['codec_name']=='aac' and a['channels']==2 and a['sample_rate']=='48000'
assert float(probe['format']['duration'])==float(v['duration'])==float(a['duration'])==40.0
with open(f,'rb') as stream:
 head=stream.read(1048576)
assert 0<head.index(b'moov')<head.index(b'mdat')
print('Fast start confirmed')
log=sp.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-map','0:a:0','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True).stderr
print(log[log.rindex('Summary:'):])
assert float(re.findall(r'Peak:\s+(-?[.0-9]+) dBFS',log)[-1])< -1
hashes=sp.check_output(['ffmpeg','-v','error','-threads','2','-i',f,'-map','0:v:0','-f','framemd5','-'],text=True)
sums=[l.split(',')[-1].strip() for l in hashes.splitlines() if l and not l.startswith('#')]
print('Decoded frames',len(sums),'Distinct decoded MD5',len(set(sums)))
assert len(sums)==len(set(sums))==2400
