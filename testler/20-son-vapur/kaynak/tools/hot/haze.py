from pathlib import Path
import numpy as np,cv2,json
cv2.setNumThreads(1)
root=Path('qa/r7/fog-fast')
poses=json.loads((root/'full/poses.json').read_text())
rows=[]
for i,record in enumerate(poses,1):
 name=f'1-{i:02}.png'
 a,b=(cv2.imread(str(root/x/name)) for x in ['full','fast'])
 err=cv2.absdiff(a,b)
 d=err.max(axis=-1)
 rows.append(dict(n=record['n'],mean=round(float(err.mean()),4),p99=int(np.percentile(d,99)),peak=int(d.max()),over8=int((d>8).sum()),psnr=round(cv2.PSNR(a,b),2)))
 if i==4:
  out=np.hstack([x[282:869,671:1161] for x in [a,b,np.minimum(err.astype('float')*30,255).astype(np.uint8)]])
  cv2.imwrite(str(root/'detail.jpg'),out,[1,97])
print('mean',max(r['mean'] for r in rows),'max',max(r['peak'] for r in rows),'min PSNR',min(r['psnr'] for r in rows),'over8',sum(r['over8'] for r in rows))
(root/'compare.json').write_text(json.dumps(rows,indent=2))
