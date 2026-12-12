from pathlib import Path
import subprocess as sp, json, hashlib, os, shutil, math, sys
from fractions import Fraction
def run(*args):
    print(*args,flush=True)
    sp.run(args,check=True)
def ff(*args):
    run('ffmpeg','-hide_banner','-nostdin','-loglevel','warning','-y','-threads','3','-filter_threads','1',*args)
def report(path):
    return json.loads(sp.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',path]))
def digest(path):
    with open(path,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def complete():
    assert len(list(Path('parts').glob('*.mp4')))==20
    Path('list.txt').write_text(''.join(f"file 'parts/{i:04d}.mp4'\nduration 2.000000\n" for i in range(0,2400,120)))
    ff('-i','sound.wav','-c:a','aac','-ar','48000','-ac','2','-b:a','320k','-threads','2','-movflags','+faststart','../outputs/coast.m4a')
    ff('-f','concat','-safe','0','-i','list.txt','-i','../outputs/coast.m4a','-c','copy','-map','0:v:0','-map','1:a:0','-movflags','+faststart','-metadata','title=The Ashen Tide','master.mp4')
def verify(path):
    probe=report(path);v,a=probe['streams']
    print(v['duration'],v['r_frame_rate'],a['duration'],a['bit_rate'],flush=True)
    assert v['codec_name']=='h264' and v['pix_fmt']=='yuv420p' and int(v['nb_frames'])==2400
    assert Fraction(v['avg_frame_rate'])==Fraction(v['r_frame_rate'])==60
    assert (v['width'],v['height'])==(1920,1080)
    assert a['codec_name']=='aac' and a['channels']==2 and a['channel_layout']=='stereo' and a['sample_rate']=='48000'
    assert all(float(s['duration'])==40 for s in (a,v,probe['format']))
    with open(path,'rb') as f:data=f.read(1800000)
    assert 0<data.index(b'moov')<data.index(b'mdat')
    pts=sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','packet=pts','-of','csv=p=0',path],text=True)
    vals=sorted(map(int,pts.split()))
    assert len(vals)==2400 and all(x*Fraction(v['time_base'])==Fraction(i,60) for i,x in enumerate(vals))
    md=sp.check_output(['ffmpeg','-v','error','-threads','3','-i',path,'-map','0:v','-an','-threads','1','-f','framemd5','-'],text=True)
    vals=[x.split(',')[-1].strip() for x in md.splitlines() if not x.startswith('#')]
    print('Distinct decoded frames',len(set(vals)),flush=True)
    assert len(vals)==len(set(vals))==2400
    probe['quality']={'unique_decoded_frames':len(set(vals)),'uniform_pts':True,'faststart':True,'sha256':digest(path)}
    Path('verified.json').write_text(json.dumps(probe,indent=2))
    return probe
if __name__=='__main__':
    complete()
    print(verify('master.mp4')['quality'])

