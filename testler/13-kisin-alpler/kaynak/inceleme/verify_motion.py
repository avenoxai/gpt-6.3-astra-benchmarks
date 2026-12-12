import os,sys,subprocess as sp,json,pathlib
os.environ["OPENBLAS_NUM_THREADS"]="1"
os.environ["VECLIB_MAXIMUM_THREADS"]="1"
import cv2 as c, numpy as np
os.nice(16)
root=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"src"))
from gate import lease
from contextlib import ExitStack
scope=ExitStack()
scope.enter_context(lease("motion verification"))
report=[]

c.setNumThreads(1)
cuts=[13,151,224,297,445,521,593,672,818,893,966,1042,1114,1188,1485,1560,1634,1712,1787,1800]
w,h=480,270
p=sp.Popen(['ffmpeg','-v','error','-threads','1','-i',(pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root/'outputs/24-alps-code-only.mp4'),'-t','60','-an','-filter_threads','1','-vf',f"select=not(mod(n\\,2)),scale={w}:{h}:flags=fast_bilinear,format=gray",'-fps_mode','passthrough','-threads','1','-f','rawvideo','-'],stdout=sp.PIPE)
for i in range(1800):
    a=np.frombuffer(p.stdout.read(w*h),'uint8').reshape((h,w))
    if i<13: continue
    if i in cuts:
        start=i; vec=np.array([0.,0.,0.]); mv=np.zeros((3,2)); prev=a; last=i; continue
    end=(i+1) in cuts
    if i-last<6 and not end:continue
    u=c.goodFeaturesToTrack(prev,420,.001,8,blockSize=5)
    v,t,e=c.calcOpticalFlowPyrLK(prev,a,u,None,winSize=(17,17),maxLevel=3)
    valid=(t[:,0]>0)&(e[:,0]<26)
    cv=np.array([w/2,h/2])
    u=u[valid,0,:]-cv; v=v[valid,0,:]-cv
    M,_=c.estimateAffinePartial2D(u,v,ransacReprojThreshold=1.25)
    if M is not None:vec+=np.array([M[0,2],M[1,2],100*(M[0,0]-1)])
    for j in range(3):
        q=(v-u)[(u[:,1]+h/2)//90==j]
        if len(q):mv[j]+=np.median(q,axis=0)
    if end or (1188<i<1485 and (i-start)%30==0):
        report.append({'start_60':start*2,'last_sample_60':i*2,'cum_dx_dy_px_scale_pct':vec.round(2).tolist(),'upper_mid_lower_px':mv.round(2).tolist()})
    last=i;prev=a
assert p.wait()==0 and len(report)>=19
scope.close()
print(json.dumps(report,indent=1))
