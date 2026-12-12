"""AVX Dört Ton. Python 3, FFmpeg and ffprobe, no Python dependencies."""
import hashlib
import json
import subprocess
import sys
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'assets/kayit.m4a'
TARGET = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / '14-avenox-reel.mp4'

def probe(path, *args):
    return json.loads(subprocess.check_output(['ffprobe','-v','error',*args,'-of','json',str(path)]))

def decoded(path):
    return subprocess.check_output(['ffmpeg','-v','error','-nostdin','-i',str(path),
                                    '-map','0:a:0','-c:a','pcm_f32le','-f','f32le','-'])

def packets(path):
    seq=probe(path, '-select_streams','a:0','-show_packets','-show_data_hash','sha256',
                 '-show_entries','packet=pts,dts,duration,size,data_hash:packet_side_data=skip_samples,discard_padding')['packets']
    # ffprobe reports the last HE-AAC sample duration either before or after
    # discard_padding. Compare its presentation window, payload, PTS and trim.
    last=seq[-1]
    padding=sum(side.get('discard_padding',0) for side in last.get('side_data_list',[]))
    if last['duration']==2048 and padding:
        last['duration']-=padding
    return seq

def digest(data):
    return hashlib.sha256(data).hexdigest()

def require(condition,message):
    if not condition:
        raise ValueError(message)

def verify():
    original = probe(SRC, '-show_streams')['streams']
    require(len(original)==1 and original[0]['codec_type']=='audio','Kaynağın tek ses akışı olmalı.')
    out = probe(TARGET, '-show_streams')['streams']
    require(len(out)==2 and sorted(s['codec_type'] for s in out)==['audio','video'],'MP4 akış sayısı')
    video, = [s for s in out if s['codec_type']=='video']
    sound, = [s for s in out if s['codec_type']=='audio']
    require((video['width'],video['height'],video['pix_fmt'],video['codec_name'],video['r_frame_rate']) ==
            (1080,1920,'yuv420p','h264','60/1'),'Görüntü biçimi')
    for key in ('codec_name','profile','sample_rate','channels','time_base','duration_ts','start_pts','nb_frames'):
        require(original[0][key]==sound[key], 'Ses akışındaki fark '+key)
    delta=abs(Decimal(video['duration'])-Decimal(sound['duration']))
    require(60*delta<1 and video['start_pts']==0,'Kare veya başlangıç farkı')
    pa,pb=packets(SRC),packets(TARGET)
    require(pa==pb,'AAC paketleri, zamanları veya kodlayıcı dolguları değişmiş.')
    a,b=decoded(SRC),decoded(TARGET)
    rate=int(sound['sample_rate'])
    stride=int(sound['channels'])*4
    require(a==b and len(a)==stride*int(sound['duration_ts']),'Çözülmüş ses örnekleri farklı.')
    checks=[]
    for lo,hi in [(0,3),(21,24),(41,45.184)]:
        start,end=round(lo*rate)*stride,round(hi*rate)*stride
        require(a[start:end]==b[start:end],'Ses penceresi farklı.')
        checks.append({'aralik_sn':[lo,hi],'kayma_ornek':0,'pcm_sha256':digest(b[start:end])})
    return {
        'video':{key:video[key] for key in ('width','height','pix_fmt','codec_name','r_frame_rate','start_time','duration','nb_frames')},
        'ses':{key:sound[key] for key in ('codec_name','profile','channels','sample_rate','start_time','duration','duration_ts','nb_frames')},
        'sure_farki_ms':float(delta*1000),'ozdes_aac_paketi':len(pa),
        'kaynak_m4a_sha256':digest(SRC.read_bytes()),'ses_pcm_f32le_sha256':digest(a),
        'ozdes_pencereler':checks,'sonuc':'Tüm AAC paketleri, zaman damgaları ve PCM örnekleri aynı.'}

if __name__=='__main__':
    print(json.dumps(verify(),indent=2,ensure_ascii=False))
