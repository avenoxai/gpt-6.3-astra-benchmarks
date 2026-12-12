"""Recheck the same spatial patches of the A/B drafts and optional local retakes."""
from pathlib import Path
import json

from scan import Motion, stream


def peak(path, index, x, y, metric):
    m = Motion(864, 486)
    m.banks = (abs(m.xx - x) <= 37) & (abs(m.yy - y) <= 37)
    a, b, c = [m.state(f) for _, f in stream(path, 864, 486, index-1, index+2, 60)]
    _, before = m.align(a, b)
    after, _ = m.align(b, c)
    result = m.measure(b, before, after, True, a[0], c[0])
    valid = (before[2] & after[2])[m.banks]
    return dict(signal=result['bank_'+metric], tracked=round(float(valid.mean()), 4))


shots = [
    ('A', 1019, 671, 82, 'step', 1007, ['lamp/time.09', 'lamp/time.18']),
    ('A', 1047, 637, 212, 'step', 1007, ['lamp/time.09', 'lamp/time.18']),
    ('A', 1130, 425, 55, 'pulse', 1108, ['flicker/tower']),
    ('A', 1306, 399, 47, 'pulse', 1108, ['flicker/tower']),
    ('B', 457, 772, 365, 'step', 422, ['flicker/tear'])
]
checks = []
for cut, i, x, y, metric, offset, files in shots:
    item = dict(cut=cut, i=i, x=x, y=y, metric=metric)
    for name, frame in [(cut + '/film', i)] + [(f, i-offset) for f in files]:
        path = Path('qa/r6') / (name+'.mp4')
        if path.exists():
            item[name] = peak(path, frame, x, y, metric)
    checks.append(item)
    print(item)
Path('qa/motion-check/retest.json').write_text(json.dumps(checks, indent=2))
