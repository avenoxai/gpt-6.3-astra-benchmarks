"""İlk 621 kareyi ve aynı uzunluktaki öneriyi yerel v5 kaydından çıkarır. Kaynağa yazmaz."""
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
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-n',*args,'-pix_fmt','yuv420p','-c:v','libx264','-crf','16','-preset','veryfast','-c:a','aac','-b:a','224k','-ar','48000','-movflags','+faststart',str(dest)],check=True)

# Kareler 30 fps. Son sınır aralığa dahil değil. Kaynaktaki konuşma ve efektler birlikte kesilir.
make(['-t','20.7','-i',str(mp4),'-vf','scale=1280:720:flags=lanczos,setsar=1','-af','afade=t=out:st=20.65:d=0.05'],'01-orijinal')
graphs=[]
def shot(inp,a,b,k,pad=0):
    graphs.append(f'[{inp}:v]trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS,scale=1280:720:flags=lanczos,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop={pad}[{k}]')
def sound(inp,a,b,k,pad=0):
    graphs.append(f'[{inp}:a]atrim=start_sample={1600*a}:end_sample={1600*b},asetpts=PTS-STARTPTS,afade=t=in:d=0.006,afade=t=out:st={(b-a)/30-.012:.6f}:d=0.012,apad=pad_len={pad*1600}[{k}]')
shot(0,0,39,'v1')
shot(0,145,174,'v2')
shot(0,249,425,'v3')
shot(0,481,583,'v4',8)
# İkinci video girişi 210. saniyeden başlar. Kutunun kilitlenmesine ve kayıt ekranına odaklan.
graphs.append('[1:v]trim=start_frame=195:end_frame=252,setpts=PTS-STARTPTS,split=2[front][grain];[front]crop=920:1080:944:0[lock];[grain]crop=1920:108:0:0,split=10[g0][g1][g2][g3][g4][g5][g6][g7][g8][g9];[g0][g1][g2][g3][g4][g5][g6][g7][g8][g9]vstack=inputs=10[paper];[paper][lock]overlay=500:0,scale=1280:720:flags=lanczos,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop=37[v5]')
shot(1,309,346,'v5b')
# Gerçek kullanıcı isteği ile yanıt aynı kadrajda. Bir üst ve bir alt mesajı kısmen göstermemek için kes.
graphs.append('[2:v]trim=end_frame=136,setpts=PTS-STARTPTS,crop=1170:406:0:1404,scale=1148:398:flags=lanczos,pad=1280:720:66:160:color=0x0f0f0f,setsar=1,format=yuv420p[v6]')
graphs.append(''.join(f'[v{i}]' for i in range(1,6))+'[v5b][v6]'+'concat=n=7:v=1:a=0,fps=30,fade=out:st=20.45:d=0.25[v]')
sound(0,0,68,'a1')
sound(0,249,425,'a2')
sound(0,481,583,'a3',8)
sound(1,184,414,'a4',37)
graphs.append('[a1][a2][a3][a4]concat=n=4:v=0:a=1[base]')
graphs.append('[3:a]atrim=duration=1.3,asetpts=PTS-STARTPTS,afade=t=in:d=0.075,afade=t=out:st=0.35:d=0.9,adelay=19400:all=1[bed]')
graphs.append('[4:a]atrim=duration=0.42,asetpts=PTS-STARTPTS,afade=t=in:d=0.075,afade=t=out:st=0.34:d=0.08,adelay=11460:all=1[bridge]')
graphs.append('[base][bed][bridge]amix=inputs=3:duration=first:normalize=0[a]')
make(['-t','20','-i',str(mp4),'-ss','210','-t','14','-i',str(mp4),'-loop','1','-framerate','30','-t','4.6','-i',str(still),'-ss','223.733333','-t','1.3','-i',str(motion/'mix/music.wav'),'-ss','19.36','-t','0.42','-i',str(motion/'mix/music.wav'),'-filter_complex',';'.join(graphs),'-map','[v]','-map','[a]','-t','20.7'],'02-deneme')
