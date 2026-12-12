import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from flight import *
for j,(start,end,n) in enumerate(CUTS):
 wx=[];wy=[];mx=[];my=[]
 for frame in range(fr(start),fr(end)):
  t=tm(frame);_,c,q,lens,dist,stop=camera(t)
  for name,pos in marks(t).items():
   p=q.inverted()@(pos-c)
   x=abs(p.x*lens/(18*p.z));y=abs(p.y*lens/(10.125*p.z))
   if name in ('head','beak','eye.R'):
    mx.append((x,frame,name));my.append((y,frame,name))
   wx.append((x,frame,name));wy.append((y,frame,name))
 print(n, *[str(round(max(v)[0],2))+'@'+str(max(v)[1]) for v in (wx,wy,mx,my)])
