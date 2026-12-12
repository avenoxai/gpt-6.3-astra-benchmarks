import subprocess as sp,sys
from pathlib import Path
# Low-resolution review strips, decoded as a stream
def inspect(start,stop,rate,w,cols,name):
    n=round((stop-start)*rate);h=w*9//16
    rows=(n+cols-1)//cols
    vf=f"fps={rate},scale={w}:{h}:flags=lanczos,tile={cols}x{rows}:padding=1:color=#141d23"
    sp.run(['ffmpeg','-v','error','-y','-threads','2','-ss',str(start),'-t',str(stop-start),'-i','master.mp4','-an','-filter_threads','1','-vf',vf,'-frames:v','1','-threads','1','-q:v','2',name+'.jpg'],check=True)
if __name__=='__main__':
    inspect(0,40,1,304,5,'overview')
    inspect(12.94,14.74,10,304,3,'gaze')
    inspect(23,29,4,352,4,'stroke')
    inspect(32,40,2,320,4,'fly')

