"""Local motion-compensated inspection for a constant-frame-rate cut.
Uses local ffmpeg/ffprobe, numpy and cv2. No browser or GPU context required.
Example from project root for an external UHD master and its timeline:
    python3 -B tools/motion-check/scan.py MASTER.mp4 qa/motion-check/master --plan PLAN.json
    python3 -B tools/motion-check/detail.py qa/motion-check/master bank_step bank_pulse edge
To focus on the ship's passage use --from-sec 12 --to-sec 22 --width 1440.

Each ranked signal lists mean excess in the top patch, x, y, peak excess
and changed pixel count. Coordinates refer to the scan resolution. Signals
are only comparable within the same metric, resolution and frame rate.
"ok" is the fraction of pixels with forward-backward flow closure.
"bank_" uses an approximate gameplay mask excluding the ship. The "untracked"
diagnostic checks severe isolated extremes where flow could not be trusted.
Rapid occlusion, cloth flutter and particles can legitimately trigger all
metrics, so verify against the adjacent local frames with detail.py.
A UHD master is decoded without retaining the recording in memory. Its
default 864px scan emphasizes coherent motion rather than subpixel sparkle.
The detail sheet uses native UHD crops for inspection.
"""
import argparse,json,subprocess,time
from pathlib import Path
from fractions import Fraction
import numpy as np
import cv2 as cv
cv.setNumThreads(1)
cv.ocl.setUseOpenCL(False)

def probe(source):
    data=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries',
        'stream=width,height,avg_frame_rate,nb_frames,duration','-of','json',str(source)])
    return json.loads(data)['streams'][0]

def stream(source,w,h,first,until,rate):
    # Sequential software decode and bounded downscale also work for UHD masters.
    cmd=['ffmpeg','-v','error','-nostdin','-threads','3','-filter_threads','1']
    if first:cmd+=['-ss',f'{(first-.14)/rate:.9f}']
    cmd+=['-i',str(source),'-an','-vf',f'scale={w}:{h}:flags=area,format=gray','-frames:v',str(until-first),
          '-f','rawvideo','-']
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as child:
        for i in range(first,until):
            b=child.stdout.read(w*h)
            if len(b)!=w*h: raise RuntimeError(f'truncated decode at frame {i}')
            yield i,np.frombuffer(b,dtype=np.uint8).reshape(h,w)
        if child.wait()!=0:raise RuntimeError('ffmpeg exit')

class Motion:
    def __init__(self,w,h):
        self.w,self.h=w,h
        self.opt=cv.DISOpticalFlow_create(cv.DISOpticalFlow_PRESET_ULTRAFAST)
        self.opt.setFinestScale(0)
        self.opt.setPatchStride(4)
        self.xx,self.yy=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
        self.inside=(self.xx>5)&(self.yy>5)&(self.xx<w-6)&(self.yy<h-6)
        self.banks=(self.xx<.29*w)|(self.xx>.59*w)|(self.yy<.275*h)
        self.cross=cv.getStructuringElement(cv.MORPH_ELLIPSE,(3,3))
        self.halo=cv.getStructuringElement(cv.MORPH_RECT,(11,11))

    def state(self,img):
        small=cv.resize(img,(self.w//2,self.h//2),interpolation=cv.INTER_AREA)
        soft=cv.GaussianBlur(img,(7,7),1.28)
        contrast=cv.subtract(cv.dilate(soft,self.cross),cv.erode(soft,self.cross))
        return img,small,soft,contrast

    def map_ref(self,frame,forward,back):
        x=self.xx+forward[:,:,0]
        y=self.yy+forward[:,:,1]
        b=cv.remap(back,x,y,cv.INTER_LINEAR)
        err=cv.magnitude(b[:,:,0]+forward[:,:,0],b[:,:,1]+forward[:,:,1])
        valid=(err<1.15)&self.inside&(x>4)&(x<self.w-5)&(y>4)&(y<self.h-5)
        img=cv.remap(frame[0],x,y,cv.INTER_LINEAR)
        soft=cv.remap(frame[2],x,y,cv.INTER_LINEAR)
        return img,soft,valid

    def align(self,a,b):
        def flow(x,y):
            v=self.opt.calc(x[1],y[1],None)
            return cv.resize(v,(self.w,self.h),interpolation=cv.INTER_LINEAR)*2
        ab=flow(a,b)
        ba=flow(b,a)
        return self.map_ref(b,ab,ba),self.map_ref(a,ba,ab)

    def peak(self,img,w,mask=None):
        # A spatial cluster must survive the window. A single pixel cannot win by itself.
        if mask is not None:img=cv.bitwise_and(img,img,mask=mask.astype(np.uint8))
        profile=cv.boxFilter(img,cv.CV_32F,(w,w),normalize=False,borderType=cv.BORDER_CONSTANT)
        _,energy,_,(x,y)=cv.minMaxLoc(profile)
        crop=img[max(0,y-w//2):y+w//2+1,max(0,x-w//2):x+w//2+1]
        return [round(energy/(w*w),3),x,y,int(crop.max()),int(cv.countNonZero(crop))]

    def measure(self,cur,left,right,watch,past,future):
        image,_,soft,contrast=cur
        a,pa,va=left
        b,pb,vb=right
        valid=va&vb
        # 1-frame bright edges. Require both neighbors' *local* highlights to be weaker.
        envelope=cv.dilate(cv.max(a,b),self.cross)
        highlight=cv.subtract(cv.subtract(image,envelope),22)
        highlight[(~valid)|(image<155)]=0
        # 1-frame shadow or diffuse lift. Suppress seams and fine moving textures.
        dark=cv.subtract(cv.min(pa,pb),soft)
        light=cv.subtract(soft,cv.max(pa,pb))
        base=cv.addWeighted(contrast,.5,contrast,0,7)
        pulse=cv.subtract(cv.max(dark,light),base)
        pulse[~valid]=0
        # Step onset: clear change from past but stable in the following frame.
        # Ignore the new silhouettes of moving foreground objects at borders.
        prev=cv.absdiff(soft,pa)
        after=cv.absdiff(soft,pb)
        jump=cv.subtract(cv.subtract(prev,cv.addWeighted(after,1.42,after,0,9)),cv.convertScaleAbs(contrast,alpha=.55))
        jump[~valid]=0
        # Major flashes can break optical flow itself. In rejected pixels look for
        # transient extremes that have no neighbor within a +/-5 px motion radius.
        # Keep this diagnostic separate: rapid reappearances can also trigger it.
        high=cv.subtract(image,cv.dilate(cv.max(past,future),self.halo))
        low=cv.subtract(cv.erode(cv.min(past,future),self.halo),image)
        untracked=cv.subtract(cv.max(low,high),42)
        untracked[valid|(~self.inside)]=0
        metrics={'ok':round(float(np.mean(valid)),4)}
        for tag,img,sz in [('edge',highlight,11),('pulse',pulse,21),('step',jump,25),('untracked',untracked,21)]:
            metrics[tag]=self.peak(img,sz)
            if watch:metrics['bank_'+tag]=self.peak(img,sz,self.banks)
        return metrics

def rank(samples,key,rate,count=5):
    chosen=[]
    for row in sorted((r for r in samples if key in r),key=lambda r:-r[key][0]):
        if row[key][0]==0:break
        if all(abs(row['i']-other['i'])>=.34*rate for other in chosen):
            chosen.append({'i':row['i'],'t':row['t'],'signal':row[key],'ok':row['ok']})
            if len(chosen)==count:break
    return chosen

def main():
    ap=argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('source',type=Path)
    ap.add_argument('dest',type=Path)
    ap.add_argument('--plan',type=Path)
    ap.add_argument('--cuts',default='',help='additional cut times in seconds separated by commas')
    ap.add_argument('--width',type=int,default=864)
    ap.add_argument('--watch',nargs=2,type=float,default=[12,22])
    ap.add_argument('--from-sec',type=float,default=0)
    ap.add_argument('--to-sec',type=float,default=0)
    p=ap.parse_args()
    if not p.source.is_file():raise FileNotFoundError(p.source)
    info=probe(p.source)
    fps=float(Fraction(info['avg_frame_rate']))
    total=int(info.get('nb_frames') or round(float(info['duration'])*fps))
    w=min(p.width,info['width'])//2*2
    h=round(w*info['height']/info['width']/2)*2
    if min(w,h)<64:raise ValueError('scan size must cover at least 64px on each axis')
    begin=max(0,round(fps*p.from_sec))
    until=min(total,round(fps*p.to_sec)) if p.to_sec else total
    if until-begin<3:raise ValueError('at least 3 frames required')
    cuts={round(float(t)*fps) for t in p.cuts.split(',') if t}
    plan=p.plan or p.source.parent/'picture-plan.json'
    if p.plan and not plan.exists():raise FileNotFoundError(plan)
    if plan.exists():
        cuts.update(round(q['at']*fps) if 'at' in q else q['f'] for q in json.loads(plan.read_text())['cuts'])
    if len(cuts-{0}) == 0:print('No cut list. Editorial transitions may lead the ranking.')
    p.dest.mkdir(exist_ok=True,parents=True)
    start=time.perf_counter()
    engine=Motion(w,h)
    prior=from_prev=past=None
    samples=[]
    for i,frame in stream(p.source,w,h,begin,until,fps):
        current=engine.state(frame)
        if i in cuts:prior=from_prev=past=None
        if prior is not None:
            next_in_prior,prior_in_next=engine.align(prior,current)
            if from_prev is not None:
                t=(i-1)/fps
                metrics=engine.measure(prior,from_prev,next_in_prior,p.watch[0]<=t<p.watch[1],past,current[0])
                samples.append({'i':i-1,'t':round(t,5),**metrics})
            past=prior[0]
            from_prev=prior_in_next
        prior=current
    selection={k:rank(samples,k,fps) for k in ['bank_pulse','bank_step','bank_edge','bank_untracked','pulse','step','edge','untracked']}
    result={'source':str(p.source),'probe':info,'fps':fps,'work':[w,h],'watch':p.watch,'cuts':sorted(cuts),
            'seconds':round(time.perf_counter()-start,3),'first':begin,'until':until,'count':len(samples),'selection':selection}
    (p.dest/'samples.json').write_text(json.dumps(samples,separators=(',',':')))
    (p.dest/'risk.json').write_text(json.dumps(result,indent=2))
    print(p.source,result['seconds'],'s',len(samples),'triplets')
    for name,rows in selection.items():
        print(name,[(q['i'],q['t'],q['signal']) for q in rows[:4]])

if __name__=='__main__':main()
