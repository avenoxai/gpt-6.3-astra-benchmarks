"""Compare local matched RGB captures. Never rewrites frame data."""
from pathlib import Path
import json
import statistics as st
import sys

import cv2 as cv
import numpy as np

cv.setNumThreads(1)
cv.ocl.setUseOpenCL(False)
root = Path(sys.argv[1] if len(sys.argv) > 1 else 'qa/hot/paired')
folder = root / 'variants'
batch = json.loads((folder / 'run.json').read_text())
full = json.loads((root / 'full.json').read_text())


def image(key):
    frame = cv.imread(str(folder / f'{key}.png'))
    assert frame is not None, key
    return frame


def differences(ref, frame):
    diff = cv.absdiff(ref, frame)
    worst = np.max(diff, axis=2)
    count = int(cv.countNonZero(worst))
    cnt2 = int((worst > 2).sum())
    cnt8 = int((worst > 8).sum())
    pixel = np.unravel_index(np.argmax(worst), worst.shape)
    return dict(changed=count, over2=cnt2, over8=cnt8, max=int(worst.max()),
                mean=round(float(diff.mean()), 7), peak=list(map(int, pixel[::-1])),
                bounds=list(cv.boundingRect(worst)))


result = {}
for view in batch['out']:
    key = view['id']
    assert view['restored'], f'Non-repeatable draw in {key}'
    reference = image(key + '-base')
    pristine = cv.imread(str(root / f'{key}.png'))
    data = result[key] = dict(control=differences(reference, pristine), variants={})
    print(key, 'control', data['control'])
    for name, counts in view['dropped'].items():
        if name == 'base':
            continue
        values = {**counts, **differences(reference, image(key+'-'+name))}
        data['variants'][name] = values
        print(name, values)
    items = view['samples']
    if not batch['disjoint'] and all('gpu' in q for q in items):
        lookup = {(q['i'], q['mask']):q['gpu'] for q in items}
        a, b = [[lookup[i,k] for i in range(len(items)//2)] for k in ['base','pick']]
        delta = [u-v for u,v in zip(a,b)]
        data['gpu'] = dict(base=st.median(a), pick=st.median(b), pairedDelta=st.median(delta),
                           wins=sum(x>0 for x in delta), pairs=len(a))
        print('ms', data['gpu'])
(folder/'difference.json').write_text(json.dumps(result, indent=2))
