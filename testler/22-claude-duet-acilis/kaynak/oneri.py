"""İkinci izleme sonrasındaki öneriyi yerel v5 kaydından çıkarır. Kaynağa yazmaz."""
import subprocess, sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root.parent / '2026-12-11-claude-duet'
mp4 = src/'final video/Claude Duet - v5.mp4'
motion = src/'02-grafik/motion'
still = motion/'assets/kayit/kare/telefon/vault-sorusu-kirpik.png'
out = Path(sys.argv[1]) if len(sys.argv)>1 else root/'izle'
out.mkdir(parents=True,exist_ok=True)
def make(args,name):
    dest=out/(name+'.mp4')
    subprocess.run(['/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg','-hide_banner','-loglevel','error','-n',*args,'-pix_fmt','yuv420p','-c:v','libx264','-crf','16','-preset','veryfast','-c:a','aac','-b:a','224k','-ar','48000','-movflags','+faststart',str(dest)],check=True)

# Kareler 30 fps. Son sınır aralığa dahil değil. Kaynaktaki konuşma ve efektler birlikte kesilir.
graphs=[]
def shot(inp,a,b,k,pad=0):
    graphs.append(f'[{inp}:v]trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS,scale=1280:720:flags=lanczos,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop={pad}[{k}]')
def sound(inp,a,b,k,pad=0):
    graphs.append(f'[{inp}:a]atrim=start_sample={1600*a}:end_sample={1600*b},asetpts=PTS-STARTPTS,afade=t=in:d=0.006,afade=t=out:st={(b-a)/30-.012:.6f}:d=0.012,apad=pad_len={pad*1600}[{k}]')

# 0..133 duyuru ve harita. Sayacın ara değerinden doğrudan nihai tutara geç.
shot(0,0,39,'v1')
shot(0,91,185,'v2')
shot(0,249,258,'v3',30)
shot(0,288,393,'v4')
# İki telefonun orta ekseninde gerçek kayıt. İstekte ve uygulamanın yanıtında dur.
shot(1,309,347,'v5')
graphs.append('[2:v]trim=end_frame=115,setpts=PTS-STARTPTS,crop=1170:406:0:1404,scale=1148:398:flags=lanczos,pad=1280:720:66:160:color=0x0f0f0f,drawtext=fontfile=/System/Library/Fonts/Supplemental/Arial Bold.ttf:text=Obsidian’daki notlarım:x=(w-tw)/2:y=78:fontsize=40:fontcolor=0xF0D0A2,setsar=1,format=yuv420p[v6]')
shot(0,447,621,'v7',17)
graphs.append(''.join(f'[v{i}]' for i in range(1,8))+'concat=n=7:v=1:a=0,fps=30,fade=out:st=20.5:d=0.2[v]')
sound(0,0,133,'a1')
sound(0,249,425,'a2',6)
sound(1,325,414,'a3',4)
sound(0,425,621,'a4',17)
graphs.append('[a1][a2][a3][a4]concat=n=4:v=0:a=1[base]')
graphs.append('[3:a]atrim=duration=0.31,asetpts=PTS-STARTPTS,afade=t=in:d=0.1,afade=t=out:st=0.19:d=0.12,adelay=13370:all=1[bed]')
graphs.append('[4:a]atrim=duration=0.4,asetpts=PTS-STARTPTS,afade=t=in:d=0.1,afade=t=out:st=0.3:d=0.1,adelay=10200:all=1[bridge]')
graphs.append('[5:a]atrim=duration=0.68,asetpts=PTS-STARTPTS,afade=t=in:d=0.09,afade=t=out:st=0.13:d=0.53,adelay=20040:all=1[tail]')
graphs.append('[base][bed][bridge][tail]amix=inputs=4:duration=first:normalize=0[a]')
make(['-t','21','-i',str(mp4),'-ss','210','-t','14','-i',str(mp4),'-loop','1','-framerate','30','-t','4.0','-i',str(still),'-ss','223.70','-t','0.68','-i',str(motion/'mix/music.wav'),'-ss','14.06','-t','0.4','-i',str(motion/'mix/music.wav'),'-ss','20.607','-t','0.68','-i',str(motion/'mix/music.wav'),'-filter_complex',';'.join(graphs),'-map','[v]','-map','[a]','-t','20.7'],'04-oneri')
