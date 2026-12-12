import json,subprocess,numpy as np, pathlib
src='film/Avenox-Zoo-Punch.mp4'
data=json.load(open('review/final.json'))
v,a=data['streams']
assert float(data['format']['duration'])==60 and v['avg_frame_rate']=='60/1' and int(v['nb_frames'])==3600 and float(a['duration'])==60
p=subprocess.check_output(['ffprobe','-loglevel','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',src]).decode().splitlines()
z=sorted(float(q.split(',')[0]) for q in p if q)
assert len(z)==3600 and max(abs(t*60-i) for i,t in enumerate(z))<.0001
a=subprocess.check_output('ffmpeg -v error -xerror -i'.split()+[src]+['-map','0:v:0','-vf','scale=128:72:flags=area,format=gray','-f','rawvideo','pipe:1','-map','0:a:0','-f','null','-'])
img=np.frombuffer(a,np.uint8).reshape(-1,72,128)
d=np.abs(np.diff(img.astype('int16'),axis=0)).mean((1,2))
assert len(img)==3600
k=np.flatnonzero(d<.12)
runs=[[int(a[0]),int(a[-1])] for a in np.split(k,np.where(np.diff(k)>1)[0]+1) if len(a)>1]
print('Frames',len(img),'flat runs',runs,'hard cuts',np.round((np.argsort(d)[-16:]+1)/60,3))
print('Average luminance each second',img.reshape(60,-1).mean(axis=1).astype(int))
assert not any(y-x>10 and x<3560 for x,y in runs)
print('PTS, cadence, decode and streams OK')
