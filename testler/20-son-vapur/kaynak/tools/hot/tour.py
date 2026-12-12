import json,cv2 as cv,numpy as np
from pathlib import Path
cv.setNumThreads(1)
r=Path('qa/r7')
def get(s):
 return json.loads((r/s/'poses.json').read_text())
rows=[]
for i,(a,b) in enumerate(zip(get('before'),get('after'),strict=True)):
 assert a['n']==b['n'] and np.allclose(a['p'],b['p'],atol=1.e-8)
 x,y=map(lambda d:cv.imread(d['dest']),(a,b))
 d=cv.absdiff(x,y);v=d.max(axis=2)
 rows.append(dict(frame=a['n'],index=i+1,removed=a['stats']['triangles']-b['stats']['triangles'],
      changed=int((v>0).sum()),peak=int(v.max()),over8=int((v>8).sum()),mean=round(float(d.mean()),7),bounds=cv.boundingRect(v)))
 if v.max()>8:
  l,t,w,h=cv.boundingRect(v)
  x1=min(832,max(0,(l+w//2)-160));y1=min(388,max(0,(t+h//2)-130))
  cv.imwrite(str(r/f'delta-{i+1}.jpg'),np.hstack([img[y1:y1+260,x1:x1+320] for img in (x,y,np.minimum(d.astype(float)*15,255).astype(np.uint8))]))
(r/'tour.json').write_text(json.dumps(rows,indent=2))
print('unchanged',sum(d['changed']==0 for d in rows),'of',len(rows),'over eight',sum(d['over8'] for d in rows))
print([(d['index'],d['frame'],d['removed'],d['peak'],d['over8']) for d in rows if d['peak']])
