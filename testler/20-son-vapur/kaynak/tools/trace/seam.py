"""Measure the last opening camera movement on stationary architectural edges."""
from pathlib import Path
import cv2 as cv, numpy as np, math, json, sys
cv.setNumThreads(2)
root=Path(sys.argv[1])
results=[]
clips=[]
mosaic=[]
for tag in ('old','new'):
    stream=cv.VideoCapture(str(root/(tag+'.mp4')))
    assert stream.isOpened()
    assert abs(stream.get(cv.CAP_PROP_FPS)-60)<.01
    rows=[]
    still=[]
    prev=None
    for i in range(72):
        ok,bgr=stream.read()
        assert ok and bgr.shape==(1080,1920,3)
        gray=cv.cvtColor(bgr,cv.COLOR_BGR2GRAY)
        if i in (34,35,36,37):
            still.append(bgr[214:500,45:399].copy())
        if 25<=i<=46:
            mask=np.zeros_like(gray)
            mask[190:836,26:713]=255
            mask[238:498,1300:1888]=255
            x=cv.goodFeaturesToTrack(prev,maxCorners=460,qualityLevel=.009,minDistance=8,mask=mask)
            y,flags,err=cv.calcOpticalFlowPyrLK(prev,gray,x,None,winSize=(23,23),maxLevel=2)
            take=(flags.flatten()>0)&(err.flatten()<24)
            a=x[take].reshape(-1,2)
            b=y[take].reshape(-1,2)
            matrix,inside=cv.estimateAffinePartial2D(a,b,method=cv.RANSAC,ransacReprojThreshold=1.15)
            used=inside.flatten().astype(bool)
            flow=np.linalg.norm(a[used]-b[used],axis=1)
            deg=math.degrees(math.atan2(matrix[1,0],matrix[0,0]))
            rows.append(dict(frame=i,angle=round(deg,5),medianPx=round(float(np.median(flow)),4),
               p90Px=round(float(np.percentile(flow,90)),4),inliers=int(used.sum())))
        prev=gray
    stream.release()
    print(tag,rows[10:13])
    results.append(dict(name=tag,rows=rows,transfer=rows[11]))
    mosaic.append(np.hstack(still))
cv.imwrite(str(root/'match.jpg'),np.vstack(mosaic),[cv.IMWRITE_JPEG_QUALITY,98])
(root/'flow.json').write_text(json.dumps(results,indent=2))
