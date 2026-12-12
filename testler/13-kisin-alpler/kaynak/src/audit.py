"""Verify every decoded video frame plus the timestamp table, codec and decoded audio."""
from finish import *
for k in ['VECLIB_MAXIMUM_THREADS','OPENBLAS_NUM_THREADS','OMP_NUM_THREADS']:os.environ[k]='1'
import numpy as np
def ffprobe(m,*opt):
    return json.loads(sp.check_output(['ffprobe','-v','error','-threads','1',*opt,'-of','json',m]))
def measure(m):
    answer={}
    summary=ffprobe(m,'-count_frames','-show_streams','-show_format')
    streams=summary['streams']
    assert len(streams)==2
    v,a=streams
    fields='codec_name width height pix_fmt r_frame_rate avg_frame_rate nb_frames nb_read_frames start_time duration sample_rate channels channel_layout color_space time_base bit_rate'.split()
    answer['streams']=[{k:b[k] for k in fields if k in b} for b in streams]
    answer['duration']=summary['format']['duration']
    assert (v['codec_name'],v['width'],v['height'],v['nb_read_frames'],v['pix_fmt'],v['avg_frame_rate'])==('h264',1920,1080,'3600','yuv420p','60/1')
    assert (a['codec_name'],a['channels'],a['sample_rate'])==('aac',2,'48000')
    assert v['start_time']==a['start_time']=='0.000000' and v['duration']==a['duration']==answer['duration']=='60.000000'
    t=ffprobe(m,'-select_streams','v','-show_packets','-show_entries','packet=pts,duration')['packets']
    ticks=int(v['time_base'].split('/')[1])//60
    expect=np.arange(3600)*ticks
    assert np.array_equal(sorted(int(x['pts']) for x in t),expect)
    assert all(int(x['duration'])==ticks for x in t)
    answer['pts_per_frame']=ticks
    boxes={}
    with open(m,'rb') as h:
        while True:
            i=h.tell();buf=h.read(8)
            if len(buf)<8:break
            n,b=struct.unpack('>I4s',buf);boxes[b.decode()]=i
            if n==0:break
            if n==1:n=struct.unpack('>Q',h.read(8))[0]
            h.seek(i+n)
    answer['atoms']=boxes;assert boxes['moov']<boxes['mdat']
    raw=['ffmpeg','-nostdin','-hide_banner','-v','error','-xerror','-threads','1','-filter_threads','1','-i',m]
    aud=np.frombuffer(sp.check_output(raw+['-vn','-f','f32le','-']),dtype='<f4').reshape(-1,2)[:2880000]
    assert len(aud)==2880000
    def rms(x):return round(float(10*np.log10(np.mean(x*x)+1e-12)),3)
    answer['sound']={'sample_frames':len(aud),'dBFS_peak':round(float(20*np.log10(np.max(abs(aud)))),3),'dBFS_rms':rms(aud),'dBFS_L_minus_R':rms(aud[:,0]-aud[:,1]),'dBFS_each_second':[rms(t) for t in np.split(aud,60)]}
    p=sp.Popen(raw+['-an','-vf','scale=320:180:flags=area,format=gray','-fps_mode','passthrough','-threads','1','-f','rawvideo','-'],stdout=sp.PIPE)
    counts=[];prev=None;start=None
    with p.stdout:
        for i in range(3600):
            x=np.frombuffer(p.stdout.read(320*180),dtype='uint8').reshape(180,320).astype('i2')
            if i in CUTS:
                start=x;d=[];l=[]
            if i<26:assert x.mean()<1
            else:
                l.append(x.mean())
                if i not in CUTS:d.append(np.abs(x-prev).mean())
                if i+1 in CUTS:
                    counts.append(dict(first=CUTS[len(counts)],last=i,luma=round(float(np.mean(l)),2),diff_per_frame=round(float(np.mean(d)),4),diff_endpoints=round(float(abs(x-start).mean()),3),identical_adjacent=int(np.sum(np.array(d)==0.0)),max_step=round(float(np.max(d)),3)))
            prev=x
        assert not p.stdout.read(1)
    assert p.wait()==0 and len(counts)==19
    answer['motion_320x180']=counts;answer['sha256']=sha(m)
    answer['size_bytes']=m.stat().st_size
    print(json.dumps(answer,indent=2))
    (C/'audit.json').write_text(json.dumps(answer,indent=2))
if __name__=='__main__':
    os.nice(16)
    with lease('full verification') as lock:measure(O/MOV)
