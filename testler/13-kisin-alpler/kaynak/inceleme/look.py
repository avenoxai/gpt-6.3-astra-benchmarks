import subprocess as sp, numpy as np, os, sys, io
from PIL import Image, ImageDraw
ref=os.environ['REF']
def images(offset=0,n=60,step=1,w=320):
    hh=round(w*9/16)
    p=sp.Popen(['ffmpeg','-loglevel','error','-threads','1','-ss',str(offset),'-i',ref,'-t',str(min(step*n,60-offset)),'-an','-filter_threads','1','-vf',f"select='not(mod(n,{round(30*step)}))',scale={w}:{hh}:flags=fast_bilinear",'-fps_mode','passthrough','-pix_fmt','rgb24','-threads','1','-f','rawvideo','-'],stdout=sp.PIPE)
    while (b:=p.stdout.read(w*hh*3)):
        yield np.frombuffer(b,dtype='uint8').reshape(hh,w,3)
    p.wait()
if sys.argv[1]=='diff':
    prev=None
    changes=[]
    for i,x in enumerate(images(0,1800,1/30,128)):
        y=x.astype(np.int16)
        if prev is not None: changes.append((round(np.abs(y-prev).mean(),2).item(), i))
        if i%30==0: print(i//30, np.round(y.mean((0,1))).astype(int),round(y.std()))
        prev=y
    print('diff',sorted(changes,reverse=True)[:45])
else:
    a,n,step,w,cols=map(float,sys.argv[1:]); n,w,cols=map(int,(n,w,cols))
    h=round(w*9/16)
    buf=Image.new('RGB',(w*cols,h*((n+cols-1)//cols)))
    for i,d in enumerate(images(a,n,step,w)):
        im=Image.fromarray(d); draw=ImageDraw.Draw(im)
        draw.rectangle([0,0,46,14],fill='black'); draw.text((3,0),f'{a+i*step:05.2f}',fill='white')
        buf.paste(im,(i%cols*w,i//cols*h))
    buf.save(sys.stdout.buffer,'JPEG',quality=84)
