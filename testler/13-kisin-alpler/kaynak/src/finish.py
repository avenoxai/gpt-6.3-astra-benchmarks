"""Offline editorial, mixing and proof of reproducibility. Requires the same local lock."""
from screen import *
import shutil, tempfile, json, math, struct, re
O=D.parents[1]/'outputs'
MOV='24-alps-code-only.mp4'
W,H=1920,1080
PROOF=[122,648,1471,2111,2689,3185,3523]
LIB=['world.metal','alps.mm','scene.hpp','build.sh','gate.py','screen.py','finish.py','music.py']
def sha(file):
    h=hashlib.sha256()
    with open(file,'rb') as t:
        for block in iter(lambda:t.read(1048576),b''):h.update(block)
    return h.hexdigest()
def digest():
    return hashlib.sha256(''.join(sha(D/x) for x in LIB[:3]+LIB[5:7]).encode()).hexdigest()[:12]
def outcheck():
    p=pressure()
    if not ok(p):
        print('resource pause',p,file=sys.stderr,flush=True)
        raise InterruptedError
def mixdown(f):
    file=C/'score.m4a'
    sig=sha(D/'music.py')+sha(D/'finish.py')
    info=C/'score.key'
    if file.exists() and info.exists() and sig==info.read_text():return file
    outcheck()
    graph=('asplit=3[k][b][s];[k]pan=stereo|c0=c0|c1=c1,highpass=f=58,equalizer=f=2260:t=q:w=1.1:g=1.3[keys];'
           '[b]pan=stereo|c0=c2|c1=c3,highpass=f=23,lowpass=f=7400[orchestra];'
           '[s]pan=stereo|c0=c4|c1=c5,highpass=f=23,lowpass=f=14200[fx];'
           '[keys][orchestra][fx]amix=inputs=3:duration=first:normalize=0:weights=1.23 1.07 1.04,'
           'acompressor=threshold=0.32:ratio=1.6:attack=17:release=190:makeup=1.1,'
           'alimiter=limit=0.923:attack=5:release=91:level=0:latency=1,atrim=end_sample=2880000,asetpts=N/SR/TB[m]')
    print('synth',file=sys.stderr,flush=True)
    syn=sp.Popen([sys.executable,D/'music.py'],stdout=sp.PIPE,pass_fds=(f.fileno(),))
    enc=sp.Popen(['ffmpeg','-nostdin','-v','error','-y','-filter_complex_threads','1','-threads','1','-f','f32le','-ar','48000','-ac','6','-channel_layout','5.1','-i','pipe:0','-filter_complex',graph,'-map','[m]','-c:a','aac','-threads','1','-b:a','256k','-ar','48000','-ac','2','-t','60',file],stdin=syn.stdout,pass_fds=(f.fileno(),))
    syn.stdout.close()
    a,b=syn.wait(),enc.wait()
    if a or b:raise RuntimeError((a,b))
    info.write_text(sig);return file
def sections():
    # Preserve all 30 Hz edit decisions at even frame numbers on the 60 Hz timeline.
    for j,(start,end) in enumerate(zip(CUTS,CUTS[1:])):
        if j!=13:yield j,start,end-start
        else:
            for a,b in [(2376,2544),(2544,2688),(2688,2832),(2832,2970)]:yield j,a,b-a
def filters(j,a):
    g=grade()
    if j in (2,9,17,18):
        g+=',colorbalance=rh=0.017:gh=0.008:bs=0.013,format=yuv420p'
    if j in (13,15,17):
        # Secondary bloom from our own highlights, composited in FFmpeg.
        g+=(',split=2[plate][glow];[glow]scale=480:270,'
            'lut=y=clip((val-144)*2.6\\,0\\,235):u=128:v=128,gblur=sigma=6.6,scale=1920:1080[halo];'
            '[plate][halo]blend=c0_mode=screen:c0_opacity=0.126:c1_opacity=1:c2_opacity=1')
    if j==13:
        g+=f",eq=brightness='0.055*exp(-pow((t+{(a-2376)/60:.7f}-4.95)/0.29,2))':eval=frame"
    if j==0:g+=',tpad=start=26:start_mode=add:color=black'
    return g+',setsar=1'
def render(f):
    build();v=digest();clips=[];O.mkdir(exist_ok=True)
    for j,a,cnt in sections():
        path=C/f'{v}-{a:04}.mp4'
        clips.append(path)
        expect=cnt+26*(j==0)
        if path.exists():
            verify(path,expect,W,H);continue
        outcheck()
        print(time.strftime('%T'),'shot',j+1,'start',a,'frames',cnt,flush=True,file=sys.stderr)
        tmp=C/f'{v}-{a:04}.part.mp4'
        pipe(a,cnt,W,H,1,ffdata(W,H,60)+['-vf',filters(j,a)]+video_flags()+[tmp],f.fileno())
        verify(tmp,expect,W,H)
        os.replace(tmp,path)
    outcheck()
    soundtrack=mixdown(f)
    index=C/'edit.ffconcat'
    index.write_text('ffconcat version 1.0\n'+''.join(f"file '{x.name}'\n" for x in clips))
    output=C/f'{v}-film.mp4'
    sp.run(['ffmpeg','-nostdin','-v','error','-xerror','-y','-threads','1','-f','concat','-safe','1','-i',index,'-i',soundtrack,'-map','0:v:0','-map','1:a:0','-map_metadata','-1','-c','copy','-video_track_timescale','60000','-movflags','+faststart',output],check=True)
    verify(output,3600,W,H)
    target=O/MOV
    if not target.exists():os.link(output,target)
    elif sha(output)!=sha(target):raise FileExistsError('Keeping existing delivery '+str(target))
    return target
def proof(f):
    build()
    folder=C/'proof'
    folder.mkdir(exist_ok=True)
    records=[]
    seen={int(i):v for n in C.glob(digest()+"-*.part.hash") for i,v in re.findall(r"HASH (\d+) ([a-f0-9]{64})",n.read_text())}
    with tempfile.TemporaryDirectory(dir=folder) as t:
        root=pathlib.Path(t)
        for n in LIB:shutil.copy2(D/n,root/n)
        assert sorted(x.name for x in root.iterdir())==sorted(LIB)
        sp.run(['sh',root/'build.sh'],cwd=root,check=True)
        clean=folder/'bin/alps'
        for i in PROOF:
            outcheck()
            r1=sp.check_output(command(i,1,W,H),pass_fds=(f.fileno(),))
            # No assets, paths to the reference or data in the original checkout are passed to the new binary.
            r2=sp.check_output([clean,'world.metal',str(i),'1',str(W),str(H)],cwd=root,env={'PATH':'/usr/bin:/bin','LANG':'C'},pass_fds=(f.fileno(),))
            one,two=map(lambda x:hashlib.sha256(x).hexdigest(),(r1,r2))
            print(i,one,one==two,file=sys.stderr,flush=True)
            records.append({'frame':i,'render_sha256_rgba':seen.get(i),'sha256_rgba':one,'clean_sha256_rgba':two,'equal':one==two})
            if seen:assert seen[i]==one
            assert len(r1)==W*H*4 and r1==r2 and len(set(r1[::137]))>64
    (C/'proof.json').write_text(json.dumps({'clean_inputs':{x:sha(D/x) for x in LIB},'tested':records},indent=2))
def action(key):
    os.nice(16)
    while True:
        try:
            with lease(key) as f:
                if key=='all':
                    from audit import measure
                    movie=render(f)
                    outcheck()
                    proof(f)
                    outcheck()
                    measure(movie)
                elif key=='mix':mixdown(f)
                elif key=='proof':proof(f)
                elif key=='render':render(f)
                else:raise ValueError(key)
            break
        except InterruptedError:time.sleep(15)
if __name__=='__main__':action(sys.argv[1])
