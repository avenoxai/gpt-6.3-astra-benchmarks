"""Record timing and composition directly from the authored shot plot."""
from pathlib import Path
import csv,json,sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from stage import *
with (D/'qa'/'camera.csv').open('w') as fd:
 rows=csv.writer(fd);rows.writerow(['shot','name','first','last','seconds','first_mm','last_mm','focus_min','focus_max','fstop','last_fstop'])
 for i,(a,z,n) in enumerate(CUTS):
  q=[camera(tm(k)) for k in range(fr(a),fr(z))]
  ds=[c[4] for c in q]
  rows.writerow([i+1,n,fr(a),fr(z)-1,z-a,round(q[0][3],3),round(q[-1][3],3),round(min(ds),3),round(max(ds),3),round(q[0][5],3),round(q[-1][5],3)])
