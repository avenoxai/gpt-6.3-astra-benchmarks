"""Four locked camera paths, no scaling on either side. Invoke from project root."""
import argparse
from pathlib import Path
import json, subprocess
def run(*args):
    print(*args[:3],flush=True)
    subprocess.run(args,check=True)
def stream(path):
    meta=subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_streams','-of','json',path])
    return json.loads(meta)['streams'][0]
def assemble(root):
    cams=json.loads((root/'metrics.json').read_text())
    times={'iskele':360,'kosk':120,'kemer':360,'kavusma':360}
    assert [c['id'] for c in cams]==list(times)
    audio='qa/r5/pair-b/score.wav'
    args=[];graphs=[]
    stack=Path('tools/compare/stack.ffgraph').read_text().strip()
    # Retain the game capture's original sRGB transfer tag.
    stack=stack.replace('color_trc=bt709','color_trc=iec61966-2-1')
    for j,c in enumerate(cams):
        name=c['id']
        assert len(c['stats'])==2
        for s,side in zip(c['stats'],('ilk','son')):
            assert s['hash']==c['lens'] and s['n']==times[name]
            file=root/f'{name}-{side}.mp4'
            m=stream(file)
            assert [m[k] for k in ['width','height','avg_frame_rate','nb_frames','pix_fmt','color_range','color_space','color_transfer']]==[1920,1080,'60/1',str(s['n']),'yuv420p','tv','bt709','iec61966-2-1']
            args.extend(['-threads','2','-i',file])
        args.extend(['-framerate','60','-i',f'qa/caption/balik/{name}.png'])
        block=stack
        for index in [2,1,0]:
            block=block.replace(f'[{index}:v]',f'[{3*j+index}:v]')
        for x in ['pair','top','bottom','head','foot','comparison']:
            block=block.replace(f'[{x}]',f'[{x}{j}]')
        graphs.append(block)
    graphs.append(''.join(f'[comparison{i}]' for i in range(4))+'concat=n=4:v=1:a=0,settb=1/60,setpts=N,setsar=1[out]')
    graphs.append('[12:a]volume=5dB[sound]')
    outfile=root/'pair.mp4'
    run('ffmpeg','-v','error','-y','-filter_complex_threads','5',*args,'-i',audio,
        '-filter_complex',';'.join(graphs),'-map','[out]','-map','[sound]',
        '-c:v','libx264','-threads','10','-profile:v','high','-level:v','5.2','-preset','veryfast','-crf','14',
        '-g','120','-force_key_frames','6,8,14','-pix_fmt','yuv420p','-fps_mode:v','passthrough','-enc_time_base:v','1:60',
        '-c:a','aac','-b:a','320k','-ar','48000','-metadata','title=SON VAPUR | İlk ve Son',
        '-movflags','+faststart',outfile)
    run('python3','-B','tools/check-master.py',outfile,audio,root/'decoded.json','--n','1200','--cuts','6,8,14')
    run('python3','-B','tools/sonar/check.py',outfile,'--duration','20','--rate','48000','--cuts','6,8,14','--max-tp','-1','--strict','--json',root/'listen.json')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    assemble(p.parse_args().root)
