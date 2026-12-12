"""Verify the two decoded apertures against their native captures, one frame at a time."""
from pathlib import Path
from statistics import median,mean
import argparse, json, math,subprocess
def compare(root,file):
    result=[]
    paths=json.loads((root/'metrics.json').read_text())
    for x,side in [(0,'ilk'),(1920,'son')]:
        sources=[]
        for cue in paths:
            sources+=['-threads','2','-i',root/(cue['id']+'-'+side+'.mp4')]
        report=root/(side+'-psnr.log')
        graph=f'[0:v]crop=1920:1080:{x}:180,settb=1/60,setpts=N[a];[1:v][2:v][3:v][4:v]concat=n=4:v=1:a=0,settb=1/60,setpts=N[b];[a][b]psnr=stats_file={report}:shortest=1[cmp]'
        subprocess.run(['ffmpeg','-v','error','-filter_complex_threads','3','-threads','5','-i',file,*sources,
            '-filter_complex',graph,'-map','[cmp]','-an','-f','null','-'],check=True)
        rows=[dict(pair.split(':') for pair in r.split()) for r in report.read_text().splitlines()]
        assert len(rows)==1200 and all(int(r['n'])==i+1 for i,r in enumerate(rows))
        y=[float(r['psnr_y']) for r in rows]
        point=min(range(len(y)),key=lambda i:y[i])
        m=mean(float(r['mse_y']) for r in rows)
        rec=dict(side=side,n=len(y),worst=point,minY=y[point],medY=median(y),totalY=round(10*math.log10(255**2/m),2),x=x,y=180,w=1920,h=1080)
        print(rec,flush=True)
        result.append(rec)
    (root/'halves.json').write_text(json.dumps(result,indent=2))
    assert min(r['minY'] for r in result)>35 and min(r['totalY'] for r in result)>40
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('--name',default='pair.mp4')
    a=p.parse_args()
    compare(a.root,a.root/a.name)
