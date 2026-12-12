"""Write one SVG per live run, from the very same rAF callbacks as sections.mjs."""
import json
import sys
import math
from html import escape
from pathlib import Path

def fmt(n, p=1):
    return f"{n:.{p}f}".replace('.', ',')

def draw(src):
    def get(name):
        return json.loads((src / (name+'.json')).read_text())
    report=get('sections')['report']['play']
    capture=get('trace')
    samples=[s for s in capture['frames'] if s['n']>=0]
    test=get('reconstruction')
    tag='Kemerli hat' if samples[-1]['route']==1 else 'Dış hat'
    assert len(samples)==report['samples']+1==test['used']
    duration=report['seconds']
    bins=[0]*math.ceil(duration)
    slow=[]
    origin=samples[0]['t']
    def seconds(s):return (s['t']-origin)*.001
    for prev,s in zip(samples,samples[1:]):
        t=seconds(s)
        bins[min(len(bins)-1,int(t))]+=1
        d=round(s['t']-prev['t'],3)
        if d>90:slow.append((t,d))
    assert len(slow)==test['over90']
    a=['<svg width="1320" height="738" viewBox="0 0 1320 738" xmlns="http://www.w3.org/2000/svg">',
       '<title>Son Vapur | '+tag+'</title>',
       '<style>text{font-family:"Helvetica Neue",Arial,sans-serif;fill:#f1e7cb}.sub{fill:#9eb9c7}.time{fill:#ecc185}.main{font-family:Georgia,serif}</style>']
    def rect(x,y,w,h,color,opacity=1):
        a.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" fill="{color}" opacity="{opacity}"/>')
    def txt(x,y,size,s,style='',anchor='start'):
        a.append(f'<text class="{style}" x="{x:.2f}" y="{y:.2f}" font-size="{size}" text-anchor="{anchor}">{escape(str(s))}</text>')
    rect(0,0,1320,738,'#081725')
    txt(58,49,17,'SON VAPUR    /    BULUT İSKELESİ      +      CANLI SÜRÜŞ','time')
    txt(56,111,47,tag,'main')
    txt(1262,51,16,'SİNEMATİK     1920 × 1080     WEBGL 2','sub','end')
    hw=capture['hardware']
    txt(1262,91,19,hw['host']['cpu']+'     Chrome '+hw['browser'],'','end')
    worst=report['worst']
    nums=[('Ortanca FPS',fmt(report['median'],2)),('Ortalama FPS',fmt(report['average'],2)),
      ('Sefer p95',fmt(report['p95'])+' ms'),('En ağır 30 sn p95',fmt(worst['p95'])+' ms'),('90 ms üstü kare',str(len(slow)))]
    for i,(label,val) in enumerate(nums):
        x=58+246*i
        txt(x,158,18,label,'sub')
        txt(x,198,35,val,'time' if i==3 else '')
    l,w=84,1174
    unit=w/duration
    def X(t):return l+unit*t
    rect(l,263,w,240,'#10273b')
    rect(X(worst['from']),263,unit*30,240,'#e2aa68',.21)
    last=l-74
    for meter,name in [(0,'Kalkış'),(350,'Yol ayrımı'),(1070,'Sis'),(1610,'İskele'),(1740,'Açık gök')]:
        t=seconds(next(s for s in samples if s['s']>=meter))
        x=X(t)
        rect(x,251,1,252,'#7f9ca8',.5)
        txt(x,243,16,name,'sub')
        assert x-last>73
        last=x
    for value in [0,15,30,45,60]:
        y=503-value*3.65
        rect(l,y,w,1,'#487088',.55)
        txt(l-13,y+6,16,value,'sub','end')
    txt(45,263,14,'FPS','sub')
    for i,count in enumerate(bins):
        span=min(1,duration-i)
        if span<.2:continue
        h=min(64,count/span)*3.65
        rect(X(i),503-h,span*unit*.91,h,'#7ad3c9',.9)
    for t,ms in slow:
        rect(X(t)-1,514,2,min(ms/8,49),'#f7a176',.88)
    for i in range(0,int(duration)+1,30):
        txt(X(i),579,15,str(i)+' sn','sub','middle')
    txt(58,622,19,'En ağır 30 saniye     '+fmt(worst['from'])+' ile '+fmt(worst['to'])+' sn      /      Pencere ortalaması '+fmt(worst['averageFPS'],2)+' FPS      /      '+str(test['worst30over90'])+' kare 90 ms üstünde','time')
    txt(58,661,17,'Yeşil sütunlar her saniyedeki kare sayısını, turuncu çizgiler 90 ms üstünde süren tekil kareleri gösterir.','sub')
    txt(58,691,17,'Ölçüm, dümen oyuncuya geçtiğinde başlar. Açılış ve bilet hariçtir. Tarayıcı kare aralıkları aynı anda çalışan işlerden etkilenebilir.','sub')
    a.append('</svg>')
    (src/'timing.svg').write_text('\n'.join(a))

for folder in sys.argv[1:]:draw(Path(folder))
