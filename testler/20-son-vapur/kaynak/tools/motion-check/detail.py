"""Extract triplets, with the same three source frames above and below."""
import argparse
import json
from pathlib import Path
import subprocess


def sheet(root, obj, index, px, py, key):
    work = obj['work']
    width, height = obj['probe']['width'], obj['probe']['height']
    xr, yr = (px + 0.5) / work[0], (py + 0.5) / work[1]
    # Keep 1:1 pixels in the detail row of UHD sources. Lower-resolution
    # drafts show enlarged details, always cropped from their original frames.
    w = min(504, 2 * round(width / 9))
    h = min(318, 2 * round(height / 8))
    x = max(0, min(width - w, int(xr * width - w / 2))) // 2 * 2
    y = max(0, min(height - h, int(yr * height - h / 2))) // 2 * 2
    out = root / f'{index}-{key}.jpg'
    # Seek a fraction of a frame earlier to avoid timestamp round-up.
    start = max(0, (index - 1.14) / obj['fps'])
    source = Path(obj['source'])
    if not source.is_file():
        raise FileNotFoundError(source)
    filters = (
        '[0:v]split=2[a][b];'
        '[a]scale=504:-2:flags=area,tile=3x1:padding=2:margin=2[t];'
        f'[b]crop={w}:{h}:{x}:{y},scale=504:-2:flags=lanczos,tile=3x1:padding=2:margin=2[b];'
        '[t][b]vstack[v]'
    )
    cmd = [
        'ffmpeg', '-hide_banner', '-nostdin', '-v', 'error', '-threads', '2',
        '-filter_complex_threads', '1', '-y', '-ss', f'{start:.9f}',
        '-i', str(source), '-an', '-filter_complex', filters,
        '-map', '[v]', '-frames:v', '1', '-q:v', '1', str(out)
    ]
    subprocess.run(cmd, check=True)
    print(out, 'focus', x, y, w, h)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('keys', nargs='+', help='metric, metric:rank (zero based), or metric@frame')
    opts = parser.parse_args()
    obj = json.loads((opts.root / 'risk.json').read_text())
    values = {r['i']: r for r in json.loads((opts.root / 'samples.json').read_text())}
    for key in opts.keys:
        if '@' in key:
            name, idx = key.split('@')
            frame = int(idx)
            sig = values.get(frame, {}).get(name)
            if not sig:
                print(key, 'outside the scanned region, or crosses an editorial cut')
                continue
        else:
            name, _, rank = key.partition(':')
            seq = obj['selection'][name]
            index = int(rank or 0)
            if not 0 <= index < len(seq):
                print(key, 'no such candidate')
                continue
            frame = seq[index]['i']
            sig = seq[index]['signal']
        sheet(opts.root, obj, frame, sig[1], sig[2], name)


if __name__ == '__main__':
    main()
