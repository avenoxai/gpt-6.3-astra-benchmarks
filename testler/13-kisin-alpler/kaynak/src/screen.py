import os,sys,subprocess as sp,time,pathlib,hashlib
from gate import lease,pressure,ok
D=pathlib.Path(__file__).resolve().parent
B=D.parent/'bin'
C=D.parent/'run'
C.mkdir(exist_ok=True)
CUTS=[26,302,448,594,890,1042,1186,1344,1636,1786,1932,2084,2228,2376,2970,3120,3268,3424,3574,3600]
def build():
    if not (B/'alps').exists() or (B/'alps').stat().st_mtime < max(x.stat().st_mtime for x in [D/'alps.mm',D/'scene.hpp'] if x.exists()):
        sp.run(['sh',str(D/'build.sh')],check=True)
def command(start,cnt,w,h,step=1):
    return list(map(str,[B/'alps',D/'world.metal',start,cnt,w,h,step]))
def ffdata(w,h,r):
    return ['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-threads','1','-filter_threads','1','-filter_complex_threads','1','-f','rawvideo','-pix_fmt','rgba','-video_size',f'{w}x{h}','-framerate',str(r),'-i','pipe:0']
def video_flags(quality=16):
    return ['-an','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','2','-preset','veryfast','-crf',str(quality),'-x264-params','threads=2:lookahead-threads=1:aq-mode=3','-g','120','-movflags','+faststart','-video_track_timescale','60000']
def grade():
    return 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,eq=contrast=1.045:brightness=-0.009:saturation=1.035'
def pipe(start,count,w,h,step,cmd,fd):
    before=time.monotonic()
    proc=sp.Popen(command(start,count,w,h,step),stdout=sp.PIPE,stderr=sp.PIPE,pass_fds=(fd,))
    enc=sp.Popen(cmd,stdin=proc.stdout,pass_fds=(fd,));proc.stdout.close()
    try:
        log=proc.stderr.read().decode(errors="replace")
        print(log,end="",file=sys.stderr)
        rc=proc.wait();rc2=enc.wait()
        if not rc and not rc2 and w==1920:
            path=pathlib.Path(cmd[-1])
            path.with_suffix(".hash").write_text(log)
        if rc==75:raise InterruptedError
        if rc or rc2: raise RuntimeError((rc,rc2))
    finally:
        if proc.poll() is None:proc.terminate();proc.wait()
        if enc.poll() is None:enc.terminate();enc.wait()
    print(round(time.monotonic()-before,2),'s',count,'frames',pressure(),file=sys.stderr,flush=True)
def verify(file,N,W,H):
    import json
    a=json.loads(sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_streams','-of','json',file]))['streams'][0]
    assert (int(a['nb_frames']),a['width'],a['height'],a['codec_name'],a['pix_fmt'])==(N,W,H,'h264','yuv420p'),a
    return a
def preview(f):
    w,h=960,540
    temp=C/'first.tmp.mp4'
    pipe(26,138,w,h,2,ffdata(w,h,30)+['-vf',grade()]+video_flags(16)+[temp],f.fileno())
    a=verify(temp,138,w,h)
    sp.run(['ffmpeg','-v','error','-xerror','-threads','1','-i',temp,'-f','null','-'],check=True)
    dest=D.parents[1]/'outputs'/'Alpler-onizleme.mp4'
    dest.parent.mkdir(exist_ok=True)
    if not dest.exists():temp.rename(dest)
    print(a['duration'],a['nb_frames'],dest,file=sys.stderr)
def check(frames,f,w=800):
    import numpy as np
    from PIL import Image
    h=w*9//16;cols=2 if len(frames)>1 else 1
    sheet=Image.new('RGB',(w*cols,h*((len(frames)+cols-1)//cols)))
    for i,t in enumerate(frames):
        data=sp.check_output(command(t,1,w,h),pass_fds=(f.fileno(),))
        arr=np.frombuffer(data,'uint8').reshape(h,w,4)[:,:,:3]
        print(t,arr.mean((0,1)).astype(int),round(arr.std()),file=sys.stderr,flush=True)
        sheet.paste(Image.fromarray(arr),(w*(i%cols),h*(i//cols)))
    sheet.save(sys.stdout.buffer,'JPEG',quality=90)
if __name__=='__main__':
    os.nice(16)
    with lease(sys.argv[1]) as f:
        build()
        if sys.argv[1]=='first':preview(f)
        elif sys.argv[1]=='test':check([int(x) for x in sys.argv[3:]],f,int(sys.argv[2]))
