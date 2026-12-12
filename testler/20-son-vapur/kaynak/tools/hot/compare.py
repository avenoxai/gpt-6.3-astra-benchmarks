"""Offline before/after sanity checks. Run both captures at the same player resolution."""
from pathlib import Path
import json
import sys

import cv2 as cv
import numpy as np

cv.setNumThreads(1)
cv.ocl.setUseOpenCL(False)
root, trial = map(Path, sys.argv[1:3])
old, new = (json.loads((p / 'full.json').read_text()) for p in (root, trial))
assert old['source'] == new['source']
assert old['device']['size'] == new['device']['size']
assert not (old['errors'] or new['errors'])
output = []
for a, b in zip(old['out'], new['out'], strict=True):
    assert a['view'] == b['view'] and a['state'] == b['state']
    assert np.allclose(a['pose'], b['pose'], atol=1e-7, rtol=0)
    view = a['view']['id']
    original, candidate = (cv.imread(str(p / f'{view}.png')) for p in (root, trial))
    assert original is not None and candidate is not None
    residual = cv.absdiff(original, candidate)
    worst = residual.max(axis=2)
    row = dict(view=view, calls=[q['raw']['calls'] for q in (a,b)], triangles=[q['raw']['triangles'] for q in (a,b)],
               changed=int((worst>0).sum()), above2=int((worst>2).sum()), above8=int((worst>8).sum()),
               peak=int(worst.max()), mean=round(float(residual.mean()),7), bounds=list(cv.boundingRect(worst)))
    row['trianglesRemoved'] = row['triangles'][0] - row['triangles'][1]
    row['callsRemoved'] = row['calls'][0] - row['calls'][1]
    print(row)
    output.append(row)
(trial / 'delta.json').write_text(json.dumps({'before':str(root),'after':str(trial),'results':output},indent=2))
