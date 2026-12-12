#!/usr/bin/env python3
"""Son Vapur | 48 kHz stereo son dinleme. Yalnız yerel ses izini okur."""
import argparse
import contextlib
from fractions import Fraction
import json
from pathlib import Path
import subprocess
import sys

import numpy as np

RATE = 48_000
BLOCK = RATE // 1000            # one millisecond
BATCH = 2 * RATE
CHANNELS = ('L', 'R')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def probe(path):
    raw = subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'a:0', '-of', 'json',
        '-show_entries', 'stream=channels,sample_rate,codec_name,duration_ts,time_base,start_time',
        str(path)])
    streams = json.loads(raw)['streams']
    require(len(streams) == 1, f'{path.name} ilk ses izi bulunamadı')
    stream = streams[0]
    require(int(stream['sample_rate']) == RATE and stream['channels'] == 2,
            f'{path.name} 48 kHz stereo bekleniyor, otomatik dönüşüm yok')
    require('duration_ts' in stream, f'{path.name} örnek sayısı bilinmiyor')
    samples = round(int(stream['duration_ts']) * Fraction(stream['time_base']) * RATE)
    require(samples >= RATE // 4, 'En az 250 ms ses gerekli')
    return dict(name=path.name, codec=stream['codec_name'], rate=RATE, samples=samples,
                seconds=round(samples / RATE, 8), start_s=float(stream.get('start_time', 0)))


@contextlib.contextmanager
def decoder(path, info):
    args = ['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-threads', '1', '-hwaccel', 'none',
            '-vn', '-sn', '-dn', '-i', str(path), '-map', '0:a:0', '-f', 'f32le', 'pipe:1']
    with subprocess.Popen(args, stdout=subprocess.PIPE) as proc:
        try:
            def read(samples):
                buf = proc.stdout.read(8 * samples)
                require(len(buf) == 8 * samples, f'{path.name} eksik PCM')
                audio = np.frombuffer(buf, '<f4').reshape(-1, 2).astype('float64')
                require(np.isfinite(audio).all(), f'{path.name} geçersiz örnek')
                return audio
            yield read
            # AAC's last packet may be padded. Analyse exactly the presentation
            # duration, then verify that the decoder's remainder really fits.
            tail = proc.stdout.read(8 * 1024)
            require(len(tail) % 8 == 0 and (not tail or (info['codec'] == 'aac' and len(tail) < 8192)),
                    f'{path.name} bildirilen süreyi aşan PCM')
            require(proc.wait() == 0, f'{path.name} çözülemedi')
            info['padding_samples'] = len(tail) // 8
        finally:
            if proc.poll() is None:
                proc.kill()


def blocks(x):
    return np.pad(x, ((0, -len(x) % BLOCK), (0, 0))).reshape(-1, BLOCK, 2)


def energy(x, y):
    return np.einsum('ijk,ijk->ik', x, y)


def scan(chunks):
    """Keep only millisecond statistics. All chunks except the last span whole ms."""
    parts = []
    count, prior = 0, np.zeros((2, 2))
    for y, x in chunks:
        require(count % BLOCK == 0, 'Blok başlangıcı hatalı')
        a = blocks(y)
        sizes = np.full(len(a), BLOCK, dtype=float)
        sizes[-1] = (len(y) - 1) % BLOCK + 1
        # Causal form of x[n] - mean(x[n-1], x[n+1]); n is reported one
        # sample before the array index. Retain the two-sample block history.
        v = np.concatenate((prior, y))
        d = blocks(v[1:-1] - .5 * (v[:-2] + v[2:]))
        if count == 0:
            d[0, 0] = 0
        prior = v[-2:]
        row = dict(samples=sizes, power=energy(a, a),
                   lr=np.einsum('ij,ij->i', a[:, :, 0], a[:, :, 1]),
                   curvature=energy(d, d), impulse=np.max(np.abs(d), axis=1),
                   offset=np.argmax(np.abs(d), axis=1))
        if x is not None:
            require(x.shape == y.shape, 'Kaynak ve teslim uzunlukları farklı')
            b = blocks(x)
            row.update(source=energy(b, b), agreement=energy(b, a))
        parts.append(row)
        count += len(y)
    require(count >= RATE // 4, 'En az 250 ms ses gerekli')
    stats = {k: np.concatenate([p[k] for p in parts]) for k in parts[0]}
    stats.update(last=prior[-1], total=count)
    return stats


def db(power):
    # Retain a finite floor even in digital silence or perfect cancellation.
    return 10 * np.log10(np.maximum(power, 1e-18))


def level(power):
    return round(float(db(power)), 3)


def rolling(data, width):
    # Bound the look-ahead and accumulation error. No FFT and no SciPy.
    sums = np.zeros((len(data) + 1,) + data.shape[1:])
    np.cumsum(data, axis=0, out=sums[1:])
    return sums[width:] - sums[:-width]


def runs(mask, minlen=1):
    edges = np.flatnonzero(np.diff(mask, prepend=False, append=False)).reshape(-1, 2)
    return [(int(a), int(b)) for a, b in edges if b-a >= minlen]


def sections(issues, tag, channel, mask, width, minimum=1):
    for a, b in runs(mask, minimum):
        issues.append(dict(kind=tag, channel=channel, start_s=a/1000,
                           end_s=(b-1+width)/1000))


def tail_stats(s, issues):
    """Examine both channels before an appended silent hold as well as EOF."""
    rows = {}
    for i, name in enumerate(CHANNELS):
        energy = s['power'][:, i]
        p = energy / s['samples']
        hot = np.flatnonzero(db(p) > -76)
        end = int(hot[-1]+1) if len(hot) else 0
        def before(k, ms):
            a = max(0, k-ms)
            return level(energy[a:k].sum() / max(1, s['samples'][a:k].sum()))
        n = len(p)
        row = dict(last_sample_dbfs=level(s['last'][i]**2), last_2ms_dbfs=before(n, 2),
                   last_20ms_dbfs=before(n, 20), last_100ms_dbfs=before(n, 100),
                   quiet_end_ms=max(0., round(s['total']/BLOCK-end, 3)),
                   before_quiet_3ms_dbfs=before(end, 3), before_quiet_8ms_dbfs=before(end, 8))
        rows[name] = row
        if not end:
            issues.append(dict(kind='silent_channel', channel=name))
        elif row['last_sample_dbfs'] > -55 or row['last_2ms_dbfs'] > -52:
            issues.append(dict(kind='live_endpoint', channel=name, at_s=round(s['total']/RATE, 7)))
        elif row['before_quiet_3ms_dbfs'] > -52 and row['before_quiet_8ms_dbfs'] > -46:
            issues.append(dict(kind='abrupt_terminal_mute', channel=name, at_s=end/1000))
    return rows


def mono_stats(s, issues):
    """Loss from folding down to (L+R)/2 vs RMS of two original channels."""
    result = {}
    for ms in (20, 100):
        lr = rolling(s['lr'], ms)
        p = rolling(s['power'], ms)
        stereo = p.sum(axis=1)/2
        active = db(stereo/rolling(s['samples'], ms)) >= -45
        loss = db(np.maximum(0, .5*(stereo+lr))/np.maximum(stereo, 1e-18))
        if not active.any():
            result[str(ms)] = None
            continue
        j = int(np.argmin(np.where(active, loss, np.inf)))
        result[str(ms)] = dict(start_s=j/1000, loss_db=round(float(loss[j]), 3),
                               correlation=round(float(lr[j]/max(1e-18, np.sqrt(p[j,0]*p[j,1]))), 5),
                               rms_dbfs=level(stereo[j]/s['samples'][j:j+ms].sum()))
        if ms == 20:
            sections(issues, 'mono_cancellation', 'LR', active & (loss < -8), 20, minimum=16)
    return result


def impulses(s, issues):
    result = {}
    for i, name in enumerate(CHANNELS):
        power = s['curvature'][:, i] / s['samples']
        peak = s['impulse'][:, i]**2
        # Compare both sides so legitimate bright attacks and note releases
        # with high-frequency content on one side are not called isolated.
        j = np.arange(len(power))
        prefix = np.r_[0., np.cumsum(power)]
        def side(u, v):
            lo, hi = np.clip(j+u, 0, len(j)), np.clip(j+v, 0, len(j))
            return (prefix[hi]-prefix[lo])/np.maximum(1, hi-lo)
        near = np.maximum(side(-12, -2), side(3, 13))
        # Zero pad only the crest estimate when the final ms is partial.
        crest = db(peak)-db(s['curvature'][:, i]/BLOCK)
        contrast = db(peak)-db(near)
        candidates = (db(peak) > -42) & (crest > 11.5) & (contrast > 22)
        # A real clapper can fall on a block edge, leaving the strongest
        # sample at the end of a quiet ms and most energy in the next one.
        # Require one sample to carry at least 1/8 of the curvature over 5 ms.
        local = rolling(np.pad(s['curvature'][:, i], (2,2)), 5)
        isolated = candidates & (peak > .125*local)
        result[name] = dict(sharp_attacks=int(candidates.sum()), isolated=int(isolated.sum()))
        for a, b in runs(isolated):
            t = a + int(peak[a:b].argmax())
            sample = int(t*BLOCK + s['offset'][t, i] - 1)
            issues.append(dict(kind='isolated_impulse', channel=name, sample=sample,
                               at_s=round(sample/RATE, 8), deviation_dbfs=level(peak[t]),
                               contrast_db=round(float(contrast[t]), 3),
                               concentration=round(float(peak[t]/max(1e-18,local[t])), 5)))
    return result


def compare(s, issues):
    # Use one constant gain across both channels. Inverting, muting or
    # auto-normalizing one channel must not silently become the reference.
    source = rolling(s['source'], 50)[::50]
    output = rolling(s['power'], 50)[::50]
    active = source > 50 * BLOCK * 1e-5
    require(active.any(), 'Karşılaştırma için kaynakta yeterli sinyal yok')
    g2 = float(np.median(output[active]/source[active]))
    require(g2 > 1e-12, 'Teslimde kaynak sinyali bulunamadı')
    result = dict(gain_db=level(g2))
    for i, name in enumerate(CHANNELS):
        a = s['source'][:, i] * g2
        b = s['power'][:, i]
        z = s['agreement'][:, i] * np.sqrt(g2)
        # Energy loss in each 5 ms interval, including the last one.
        x, y = rolling(a, 5), rolling(b, 5)
        use = db(x / rolling(s['samples'], 5)) > -64
        delta = db(y)-db(x)
        # AAC can suppress the very beginning of a quiet attack for a few ms.
        # Require support in three sliding windows, and keep the minimum
        # including shorter differences in the report.
        sections(issues, 'source_loss', name, use & (delta < -14), 5, 3)
        # Zero-lag waveform agreement in every 10 ms, at 1 ms steps.
        x, y, xy = rolling(a, 10), rolling(b, 10), rolling(z, 10)
        den = np.sqrt(np.maximum(x, 0) * np.maximum(y, 0))
        corr = np.clip(xy / np.maximum(den, 1e-18), -1, 1)
        mask = db(np.minimum(x,y)/rolling(s['samples'], 10)) > -52
        sections(issues, 'inverted_polarity', name, mask & (corr < -.75), 10)
        sections(issues, 'waveform_mismatch', name, mask & (corr >= -.75) & (corr < .60), 10, 6)
        worst = int(np.argmin(np.where(use, delta, np.inf)))
        result[name] = dict(min_5ms_level_change_db=round(float(delta[worst]), 3) if use.any() else None,
                            min_5ms_start_s=worst/1000 if use.any() else None,
                            min_10ms_correlation=round(float(corr[mask].min()), 6) if mask.any() else None,
                            active_10ms_windows=int(mask.sum()))
        ok = active[:, i]
        if ok.any():
            result[name]['gain_db'] = level(np.median(output[ok, i] / source[ok, i]))
    if all('gain_db' in result[name] for name in CHANNELS):
        change = result['R']['gain_db'] - result['L']['gain_db']
        if abs(change) > 1.5:
            issues.append(dict(kind='balance_change', channel='LR', delta_db=round(change, 3)))
    return result


def analyse(stats):
    issues = []
    report = dict(tail=tail_stats(stats, issues), mono=mono_stats(stats, issues))
    if 'source' in stats:
        report['reference'] = compare(stats, issues)
    report['clicks'] = impulses(stats, issues)
    for item in issues:
        if 'end_s' in item:
            item['end_s'] = min(item['end_s'], round(stats['total']/RATE, 8))
    report.update(review_count=len(issues), review=issues[:30])
    return report


def check(path, reference=None):
    meta = probe(path)
    if reference:
        ref = probe(reference)
        require(ref['samples'] == meta['samples'], 'Kaynak ve teslim süreleri farklı')
        require(abs(ref['start_s']-meta['start_s']) <= 1/RATE, 'Kaynak ve teslim başlama zamanları farklı')
    with contextlib.ExitStack() as stack:
        read = stack.enter_context(decoder(path, meta))
        other = stack.enter_context(decoder(reference, ref)) if reference else None
        sizes = (min(BATCH, meta['samples']-a) for a in range(0, meta['samples'], BATCH))
        stats = scan((read(n), other(n) if other else None) for n in sizes)
    result = dict(input=meta, **analyse(stats))
    if reference:
        result['reference_input'] = ref
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('input', type=Path)
    p.add_argument('--reference', type=Path, help='Tüm geçiş ve sönüşler tamamlanmış, AAC öncesi stereo miks')
    p.add_argument('--json', action='store_true', help='JSON raporunu standart çıktıya yaz')
    p.add_argument('--strict', action='store_true', help='İncelenecek olay varsa 1 döndür')
    a = p.parse_args()
    try:
        path = a.input.resolve(strict=True)
        src = a.reference.resolve(strict=True) if a.reference else None
        require(not src or not src.samefile(path), 'Aynı dosya kaynak ve teslim olarak karşılaştırılamaz')
        r = check(path, src)
        if a.json:
            print(json.dumps(r, indent=2, ensure_ascii=False, allow_nan=False))
        else:
            print(path.name, r['input']['seconds'], 'sn, incelenecek olay', r['review_count'])
            for k in ('tail', 'mono', 'clicks', 'reference', 'review'):
                if k in r:
                    print(k, json.dumps(r[k], ensure_ascii=False))
        return 1 if a.strict and r['review_count'] else 0
    except (OSError, ValueError, subprocess.CalledProcessError) as err:
        print('Denetim tamamlanamadı.', err, file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
