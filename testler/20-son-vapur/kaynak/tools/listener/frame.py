from pathlib import Path
import cv2, numpy as np, json, sys
cv2.setNumThreads(1)
out=Path('qa/listener')
for v in sys.argv[1:] or ['A','B']:
 d=Path('qa/r6')/v
 score=json.loads((d/'score.json').read_text())
 start=[a for a,b in score['events'] if b=='mother'][0]
 glass=cv2.VideoCapture(str(d/'film.mp4'))
 sheet=[]
 rows=[]
 glass.set(1,start)
 for f in range(start,2760):
  ok, im=glass.read()
  assert ok
  h,w=im.shape[:2]
  b,g,r=cv2.split(im.astype('int16'))
  mask=((g-r>=18)&(b-r>=16)&(g>=30)).astype('uint8')
  mask[:54,:]=mask[267:,:]=0
  mask[:,:int(w*(.35-.066*min(1., (f-start)/108)))]=0
  m=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,9)))
  cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
  c=max(cs,key=cv2.contourArea)
  x,y,s,t=cv2.boundingRect(c)
  head=int(np.min(c[c[:,0,0] <= x+0.43*s,0,1]))
  rows.append({'forehead':head,'frame':f,'sec':round(f/60,4),'x':x,'y':y,'w':s,'h':t,'width%':round(s/w*100,2),'area%':round(cv2.contourArea(c)/(w*h)*100,2)})
  if f==start or f%30==15:
   cv2.drawContours(im,[c],-1,(0,235,250),2)
   cv2.putText(im,'%s f%d %.2f, %.1f%% wide'%(v,f,f/60,s/w*100),(8,39),0,.94,(255,255,255),2)
   sheet.append(cv2.resize(im,(432,243)))
  if f%30==0 or f==start:print(v,rows[-1])
 while len(sheet)%3:sheet.append(np.zeros_like(sheet[0]))
 cv2.imwrite(str(out/(v+'-track.jpg')),np.vstack([np.hstack(sheet[i:i+3]) for i in range(0,len(sheet),3)]))
 (out/(v+'-track.json')).write_text(json.dumps(rows,indent=1))
