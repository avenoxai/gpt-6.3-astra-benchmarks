import numpy as np,subprocess as sp,sys
file=sys.argv[1];rate=int(sys.argv[2])
xs=sp.check_output(['ffmpeg','-v','error','-threads','2','-i',file,'-filter_threads','2','-vf','scale=144:80,format=gray','-f','rawvideo','-'])
a=np.frombuffer(xs,np.uint8).reshape(-1,80,144)
d=np.abs(np.diff(a.astype(np.int16),axis=0)).mean((1,2))
print('frames',len(a),'avg_delta',np.mean(d),'peak',np.max(d),'minimum',np.min(d),'similarity anomalies',np.where(d<0.1)[0])
for sec in range(40):
 r=d[sec*rate:(sec+1)*rate]
 print('%2d %4.1f %4.1f %4.1f @%.3f'%(sec,np.min(r),np.mean(r),np.max(r),sec+(np.argmax(r)+1)/rate))
