import cv2,numpy as np, json,subprocess
from pathlib import Path
cv2.setNumThreads(1)
out=Path('qa/listener')
for v in 'AB':
 d=Path('qa/r6')/v
 src=d/'film.mp4'
 cap=cv2.VideoCapture(str(src))
 t=json.loads((out/f'{v}-track.json').read_text())
 score=json.loads((d/'score.json').read_text())
 cuts={c['f']:c['name'] for c in score['records']['cuts'] if c['f']>0}
 r={}
 rows=[]
 apex=min(t,key=lambda x:x['forehead'])
 s=t[0]['frame']
 r['rawForehead']={'apex':apex,'first':t[0],'last':t[-1],'apparentRisePx':t[0]['forehead']-apex['forehead'],'apparentDropPx':t[-1]['forehead']-apex['forehead']}
 wire=[round(a*60) for a,k,*_ in score['list'] if k=='wire' and a>=s/60]
 r['wire']=wire
 tmap={x['frame']:x for x in t}
 pairs=[s,2520,wire[0],apex['frame'],wire[-1],2759,2760,2764,2807]
 lookup={}
 changes=[]
 prev=None
 errors=[]
 for f in range(2880):
  ok,x=cap.read()
  assert ok
  timestamp=cap.get(cv2.CAP_PROP_POS_MSEC)
  errors.append(abs(timestamp-f*1000/60))
  y=cv2.cvtColor(cv2.resize(x,(216,122),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY)
  changes.append(0 if prev is None else round(float(cv2.absdiff(y,prev).mean()),3))
  if f in pairs:
   z=cv2.resize(x,(432,243),interpolation=cv2.INTER_AREA)
   if f in tmap:
    a=tmap[f]
    y0=a['forehead']//2
    cv2.line(z,(a['x']//2,y0),(a['x']//2+a['w']//6,y0),(18,190,244),1)
   cv2.putText(z,f'{v} f{f} {f/60:.3f}s',(6,21),0,.55,(255,255,255),1,cv2.LINE_AA)
   lookup[f]=z
  prev=y
 r['decodedFrames']=len(changes)
 r['maxTimeErrorMs']=round(float(max(errors)),8)
 r['cuts']={k:{'name':name,'relativeFramePeak':int(np.argmax(changes[k-5:k+6]))-5,'diff':changes[k]} for k,name in cuts.items()}
 assert not any(w['relativeFramePeak']!=0 for w in r['cuts'].values())
 print(v,'frame position error, ms',r['maxTimeErrorMs'],'actual decoded transitions',len(r['cuts']),'apex',apex,'wire',wire)
 (out/f'{v}-cuts.json').write_text(json.dumps(r,indent=1,ensure_ascii=False))
 sheet=[lookup[k] for k in sorted(pairs)]
 cv2.imwrite(str(out/f'{v}-frames.jpg'),np.vstack([np.hstack(sheet[i:i+3]) for i in range(0,len(sheet),3)]))
