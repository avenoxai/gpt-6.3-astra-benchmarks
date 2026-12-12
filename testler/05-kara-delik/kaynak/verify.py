import numpy as np, subprocess,sys
from PIL import Image
f=sys.argv[1]
rate=int(sys.argv[2])
w,h=512,288
p=subprocess.Popen(['ffmpeg','-v','error','-threads','2','-i',f,'-filter_threads','2','-vf',f'scale={w}:{h}','-pix_fmt','rgb24','-f','rawvideo','-'],stdout=subprocess.PIPE)
prev=None
stats=[]
rows=[]
thumbs=[1.6,2.7,3.8,4.9,7.7,8.2,8.7,9.2,11.2,12.6,14.4,16.2,18.3,20.5,21.7,22.5,22.9,23.25,23.55,23.95,25.3,27.6,29.8,30.9,31.9,32.7,33.8,35.2,36.9,37.9,38.85,39.98]
keys=[min(round(rate*t),rate*40-1) for t in thumbs]
out=Image.new('RGB',(352*4,198*8))
idx=0
while True:
 b=p.stdout.read(w*h*3)
 if len(b)==0:break
 img=np.frombuffer(b,np.uint8).reshape(h,w,3)
 if idx in keys:
  j=keys.index(idx)
  out.paste(Image.fromarray(img).resize((352,198)),((j%4)*352,(j//4)*198))
 if prev is not None:
  diff=np.abs(img.astype(np.int16)-prev)
  stats.append([diff.mean(),diff.max(),(diff>12).mean(),np.mean(img)])
 rows.append(np.row_stack((img[h//2],img[h//4],img[3*h//4])) if hasattr(np,'row_stack') else np.stack((img[h//2],img[h//4],img[3*h//4])))
 prev=img;idx+=1
p.wait()
stats=np.array(stats)
print('Read',idx,'[mean diff, peak diff, fraction moved, brightness] min/avg/max',stats.min(0),stats.mean(0),stats.max(0),'cut?',stats[:,0].argmax()/rate)
print('Top acceleration',np.sort(np.abs(np.diff(stats[:,0])))[-5:],np.argsort(np.abs(np.diff(stats[:,0])))[-5:]/rate)
print('per 2s mean diff',np.round(stats[:(rate*38)*1,0].reshape(19,-1).mean(1),2))
out.save('contact.jpg',quality=95)
Image.fromarray(np.hstack(np.stack(rows).transpose(1,0,2,3))).resize((w*3,900)).save('timescan.jpg',quality=96)
