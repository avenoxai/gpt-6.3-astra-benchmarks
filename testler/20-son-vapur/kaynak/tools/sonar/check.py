#!/usr/bin/env python3
"""SON VAPUR stereo ölçümü. Süreler ilk ses örneğinden itibaren saniye cinsinden verilir."""
import argparse
import json
import math
from pathlib import Path
import re
import subprocess
import sys
from fractions import Fraction

import numpy as np

LIMIT = 24


def run(*args):
    result = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode:
        raise ValueError(result.stderr.decode(errors='replace')[-800:].strip())
    return result


def db(amp):
    return round(20 * math.log10(float(amp)), 3) if amp > 0 else None


def ratio(a, b):
    return db(a / b) if a and b else None


def rms(x):
    return np.sqrt(np.einsum('ij,ij->j', x, x, dtype=np.float64) / len(x))


def span(a, b, sr):
    return dict(start_s=round(int(a) / sr, 8), end_s=round(int(b) / sr, 8),
                duration_s=round(int(b - a) / sr, 8))


def events(items):
    return dict(count=len(items), items=items[:LIMIT])


def runs(mask, minimum=1):
    edges = np.flatnonzero(np.diff(mask, prepend=False, append=False)).reshape(-1, 2)
    return edges[edges[:, 1] - edges[:, 0] >= minimum]


def probe(path):
    args = ('ffprobe', '-v', 'error', '-of', 'json')
    info = json.loads(run(*args, '-show_entries',
        'stream=index,codec_type,codec_name,start_time,duration,duration_ts,time_base,sample_rate,channels,avg_frame_rate:format=duration',
        path).stdout)
    streams = info.get('streams', [])
    audio = next((s for s in streams if s['codec_type'] == 'audio'), {})
    video = next((s for s in streams if s['codec_type'] == 'video'), None)
    if audio.get('channels') != 2:
        raise ValueError('İlk ses izi stereo olmalı')
    sr = int(audio['sample_rate'])
    if sr < 1000:
        raise ValueError('Örnekleme hızı 1 ms çözünürlüğe uygun değil')
    tick = Fraction(audio['time_base'])
    declared = (round(int(audio['duration_ts']) * tick * sr) if 'duration_ts' in audio
                else round(float(audio.get('duration', 0)) * sr))
    frames = json.loads(run(*args, '-select_streams', 'a:0', '-show_frames',
                            '-show_entries', 'frame=pts,nb_samples', path).stdout)['frames']
    anomalies, last, total = [], None, 0
    # A coarser timestamp clock can move consecutive frame starts by part of a tick.
    rounding = 0 if tick * sr == 1 else math.ceil(tick * sr)
    for frame in frames:
        if 'pts' in frame:
            at = round(int(frame['pts']) * tick * sr)
            if last is not None and abs(at - last) > rounding:
                anomalies.append(dict(at_s=round(total / sr, 8), gap_samples=at - last,
                                      gap_ms=round((at - last) * 1000 / sr, 4)))
            last = at + frame['nb_samples']
        else:
            last = None
        total += frame['nb_samples']
    # Some MP4 AAC decoders emit one partial final packet as 1024 samples.
    pad = total - declared if audio['codec_name'] == 'aac' and not anomalies and declared and 0 < total - declared < 1024 else 0
    start = float(audio.get('start_time', 0))
    timing = dict(sample_rate=sr, codec=audio['codec_name'], decoded_samples=total,
                  aac_pad_samples=pad, stream_s=declared / sr if declared else None,
                  audio_start_s=start, container_s=float(info.get('format', {}).get('duration', 0)),
                  pts_discontinuities=events(anomalies))
    if video:
        vs = float(video.get('start_time', 0))
        vd = float(video.get('duration', 0))
        timing.update(video_start_s=vs, video_s=vd, video_fps=video.get('avg_frame_rate'),
                      av_start_ms=round((start - vs) * 1000, 4),
                      av_end_ms=round((start + (declared or total) / sr - vs - vd) * 1000, 4))
    return timing


def decode(path, timing):
    trim = ('atrim=end_sample=' + str(timing['decoded_samples'] - timing['aac_pad_samples']) + ','
            if timing['aac_pad_samples'] else '')
    # Flush the oversampler's latency even if the last sample is the loudest one.
    # The unpadded branch remains authoritative for duration, PCM, LUFS and LRA.
    graph = (f'[0:a:0]{trim}asplit=2[m][s];'
             '[s]adelay=128S:all=1,apad=pad_len=128,ebur128@peak=peak=true:framelog=quiet,anullsink;'
             '[m]ebur128@programme=framelog=quiet[out]')
    out = run('ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-v', 'info', '-xerror',
              '-threads', '1', '-hwaccel', 'none', '-i', path, '-map', '[out]', '-vn', '-sn', '-dn',
              '-filter_complex_threads', '1', '-filter_complex', graph,
              '-c:a', 'pcm_f32le', '-f', 'f32le', 'pipe:1')
    pcm = np.frombuffer(out.stdout, '<f4').reshape(-1, 2)
    if not len(pcm) or not np.isfinite(pcm).all():
        raise ValueError('Boş ses veya geçersiz örnek bulundu')
    log = out.stderr.decode(errors='replace')
    def value(label, branch='programme'):
        body = log.split('[ebur128@' + branch + ' @')[-1].split('\n[')[0]
        m = re.search(r'^\s*' + label + r':\s+([\d.\-]+|-inf)\s', body, re.M)
        if not m:
            raise ValueError('FFmpeg ebur128 ölçümü eksik (' + label + ')')
        return None if m[1] == '-inf' else float(m[1])
    lufs = value('I')
    lra = value('LRA')
    return pcm, dict(integrated_lufs=lufs if lufs is not None and lufs > -70 else None,
                     lra_lu=lra if len(pcm) >= timing['sample_rate'] * 3 and lufs is not None and lufs > -70 else None,
                     true_peak_dbtp=value('Peak', 'peak'))


def block_rms(x, width):
    """Per-channel RMS, preserving a short partial last block."""
    end = len(x) // width * width
    y = x[:end].reshape(-1, width, 2)
    levels = np.sqrt(np.einsum('ijk,ijk->ik', y, y, dtype=np.float64) / width)
    if end < len(x):
        levels = np.vstack([levels, rms(x[end:])])
    return levels


def brief_dropouts(x, sr):
    """Lossy coding can leave a quiet residual in an otherwise obvious mute."""
    width = round(.002 * sr)
    levels = block_rms(x, width).max(axis=1)
    holes = []
    for i, j in runs(levels < 10 ** (-55/20), 3):
        if j-i >= 40 or i < 8 or j+8 > len(levels):
            continue
        shoulders = min(np.median(levels[i-8:i]), np.median(levels[j:j+8]))
        low = levels[i:j].max()
        if shoulders > .01 and shoulders > 16 * low:
            holes.append(dict(**span(i * width, j * width, sr), inside_dbfs=db(low),
                              adjacent_dbfs=db(shoulders)))
    return events(holes)


def quiet_stats(x, sr, db_floor, minimum_ms):
    width = round(.01 * sr)
    floor = 10 ** (db_floor / 20)
    b = block_rms(x, width)
    quiet = b < floor
    both = quiet[:, 0] & quiet[:, 1]
    def regions(mask):
        spans = []
        for i, j in runs(mask):
            a, z = i * width, min(len(x), j * width)
            if (z - a) * 1000 >= sr * minimum_ms:
                spans.append(span(a, z, sr))
        return events(spans)
    lengths = np.diff(np.arange(0, len(x), width), append=len(x))
    return dict(quiet_fraction=round(float(lengths[both].sum() / len(x)), 8),
                max_block_dbfs=db(b.max()), silence=regions(both),
                left_only_silent=regions(quiet[:, 0] & ~quiet[:, 1]),
                right_only_silent=regions(quiet[:, 1] & ~quiet[:, 0]))


def failures_and_edges(x, sr):
    gaps, rails = [], []
    for label, channel in zip(('L', 'R'), x.T):
        for i, j in runs(np.abs(channel) >= .9999, 3):
            rails.append(dict(**span(i, j, sr), channel=label, samples=int(j - i)))
    for i, j in runs((x[:, 0] == 0) & (x[:, 1] == 0), round(.004 * sr)):
        gaps.append(span(i, j, sr))
    edges = {}
    for label, y in [('start', x), ('end', x[::-1])]:
        boundary = np.abs(y[0]).max()
        edges[label] = dict(boundary_dbfs=db(boundary), hard_edge=bool(boundary > .035),
                            rms_20ms_dbfs=db(rms(y[:round(sr * .02)]).max()),
                            rms_100ms_dbfs=db(rms(y[:round(sr * .1)]).max()))
    return dict(edges=edges, near_rail_runs=events(rails), digital_zero=events(gaps),
                brief_dropouts=brief_dropouts(x, sr))


def level(x):
    lr = rms(x)
    peak = np.abs(x).max(axis=0)
    full = np.linalg.norm(lr) / math.sqrt(2)
    return dict(peak_dbfs=db(peak.max()), rms_dbfs=db(full),
                L_dbfs=db(lr[0]), R_dbfs=db(lr[1]), R_minus_L_db=ratio(lr[1], lr[0]))


def signal(x, sr):
    summary = level(x)
    for name, ch in zip(('left', 'right'), x.T):
        k = int(np.abs(ch).argmax())
        summary[name] = dict(peak_linear=round(abs(float(ch[k])), 8), peak_dbfs=db(abs(ch[k])),
                             peak_s=round(k / sr, 8), dc=round(float(ch.mean(dtype=np.float64)), 8),
                             over_samples=int(np.count_nonzero(np.abs(ch) > 1)))
    ll, rr = rms(x) ** 2
    m, n = x.mean(axis=0, dtype=np.float64)
    lr = np.multiply(x[:, 0], x[:, 1], dtype=np.float64).mean()
    scale = math.sqrt(max(ll - m*m, 0) * max(rr - n*n, 0))
    summary['correlation'] = round(float(np.clip((lr - m*n) / scale, -1, 1)), 6) if scale > 1e-18 else None
    summary['side_minus_mid_db'] = ratio(math.sqrt(max(0, ll + rr - 2*lr)), math.sqrt(max(0, ll + rr + 2*lr)))
    summary['crest_db'] = None
    if summary['peak_dbfs'] is not None:
        summary['crest_db'] = round(summary['peak_dbfs'] - summary['rms_dbfs'], 3)
    b = block_rms(x, round(.1 * sr))
    blocks = np.sqrt((b ** 2).mean(axis=1))
    p10, p90 = np.percentile(blocks, [10, 90])
    summary['rms_100ms'] = dict(p10_dbfs=db(p10), p90_dbfs=db(p90), spread_db=ratio(p90, p10))
    return summary


def clicks(x, sr):
    """Compare each millisecond's largest delta against adjacent derivative energy."""
    width = round(sr * .001)
    hits = []
    for name, ch in zip(('L', 'R'), x.T):
        n = (len(ch) - 1 + width - 1) // width
        if n < 4:
            continue
        dx = np.zeros(n * width, dtype=np.float32)
        np.subtract(ch[1:], ch[:-1], out=dx[:len(ch)-1])
        np.abs(dx, out=dx)
        blocks = dx.reshape(n, width)
        peaks = blocks.max(axis=1)
        sums = np.r_[0., np.cumsum(np.mean(blocks ** 2, axis=1, dtype=np.float64))]
        loc = np.arange(n)
        # Leave one millisecond each side out of the reference. Require contrast on both sides.
        lo, hi = np.maximum(0, loc - 11), np.minimum(n, loc + 12)
        p, q = np.maximum(0, loc - 1), np.minimum(n, loc + 2)
        baseline = np.sqrt(np.maximum((sums[p] - sums[lo]) / np.maximum(1, p - lo),
                                      (sums[hi] - sums[q]) / np.maximum(1, hi - q)))
        for i in np.flatnonzero((peaks >= .035) & (peaks > 9 * baseline)):
            k = int(i * width + blocks[i].argmax() + 1)
            hits.append(dict(at_s=round(k / sr, 8), sample=k, channel=name, step_dbfs=db(peaks[i]),
                             over_local_db=ratio(peaks[i], baseline[i])))
    grouped = []
    for h in sorted(hits, key=lambda t: t['sample']):
        if not grouped or h['sample'] - grouped[-1]['sample'] > sr * .004:
            grouped.append(h)
        elif h['step_dbfs'] > grouped[-1]['step_dbfs']:
            grouped[-1] = h
    return events(sorted(grouped, key=lambda t: -t['step_dbfs']))


def transitions(x, sr, cuts, silence_db):
    window = round(.05 * sr)
    step = round(.002 * sr)
    def change(a, b):
        if max(a, b) == 0:
            return 0.
        return round(db(max(1e-6, b)) - db(max(1e-6, a)), 3)
    markers = []
    for t in cuts:
        k = round(t * sr)
        if not 0 < k < len(x):
            raise ValueError('Geçiş sesin dışında veya sınırında ' + str(t))
        before = rms(x[max(0, k-window):k])
        after = rms(x[k:k+window])
        local = x[max(0, k-step-1):k+step+1]
        markers.append(dict(at_s=t, sample=k, exact_step_dbfs=db(np.abs(x[k] - x[k-1]).max()),
                            max_step_2ms_dbfs=db(np.abs(np.diff(local, axis=0)).max()),
                            before_dbfs=db(np.linalg.norm(before) / math.sqrt(2)),
                            after_dbfs=db(np.linalg.norm(after) / math.sqrt(2)),
                            delta_db=change(np.linalg.norm(before)/math.sqrt(2), np.linalg.norm(after)/math.sqrt(2)),
                            delta_L_db=change(before[0], after[0]), delta_R_db=change(before[1], after[1])))
    # Move a pair of 50 ms RMS windows in 5 ms steps, keeping one maximum per event.
    hop = round(.005 * sr)
    full = len(x) // hop * hop
    jumps = []
    if full >= hop * 20:
        b = np.mean(block_rms(x[:full], hop) ** 2, axis=1)
        env = np.sqrt(np.convolve(b, np.ones(10) / 10, mode='valid'))
        a, z = env[:-10], env[10:]
        delta = 20 * np.log10(np.maximum(z, 1e-6) / np.maximum(a, 1e-6))
        has_audio = np.maximum(a, z) > 10 ** (max(-42, silence_db) / 20)
        for lo, hi in runs((np.abs(delta) >= 12) & has_audio):
            k = lo + int(np.argmax(np.abs(delta[lo:hi])))
            jumps.append(dict(at_s=round(float(k+10)*hop/sr, 8), delta_db=round(float(delta[k]), 3),
                              before_dbfs=db(a[k]), after_dbfs=db(z[k])))
    return dict(cuts=markers, jumps_50ms=events(sorted(jumps, key=lambda j: -abs(j['delta_db']))))


def measure(args):
    path = args.input.resolve(strict=True)
    timing = probe(path)
    sr = timing['sample_rate']
    pcm, meter = decode(path, timing)
    duration = len(pcm) / sr
    timing.update(samples=len(pcm), duration_s=round(duration, 8),
                  target_s=args.duration, target_rate=args.rate)
    report = dict(file=path.name, timeline=timing, ebu_r128=meter, signal=signal(pcm, sr),
                  silence_dbfs=args.silence_db, min_silence_ms=args.min_silence_ms,
                  **quiet_stats(pcm, sr, args.silence_db, args.min_silence_ms),
                  **failures_and_edges(pcm, sr), possible_clicks=clicks(pcm, sr),
                  **transitions(pcm, sr, args.cuts, args.silence_db), ranges=[])
    checks = []
    if timing['decoded_samples'] - timing['aac_pad_samples'] != len(pcm):
        checks.append('ffprobe ve FFmpeg örnek sayıları farklı')
    if args.rate is not None and sr != args.rate:
        checks.append(f'Örnekleme hızı {args.rate} Hz hedefinden farklı')
    if args.duration is not None:
        for name, seconds in [('PCM', duration), ('video', timing.get('video_s'))]:
            if seconds is not None and abs(seconds - args.duration) * 1000 > args.tolerance_ms + 1e-6:
                checks.append(f'{name} süresi hedef dışında')
    if timing['stream_s'] and abs(duration - timing['stream_s']) * 1000 > args.tolerance_ms + 1e-6:
        checks.append('Çözülen ses süresi izden farklı')
    if timing['pts_discontinuities']['count']:
        checks.append('Ses zaman damgalarında boşluk veya çakışma')
    if max(abs(timing.get('av_start_ms', 0)), abs(timing.get('av_end_ms', 0))) > args.tolerance_ms:
        checks.append('Ses ve görüntü sınırları farklı')
    if meter['true_peak_dbtp'] is not None and meter['true_peak_dbtp'] > args.max_tp:
        checks.append(f'True peak {args.max_tp:g} dBTP üzerinde')
    if any(report['signal'][side]['over_samples'] for side in ('left', 'right')):
        checks.append('Tam ölçeği aşan örnek var')
    if report['signal']['peak_dbfs'] is None:
        checks.append('Sesin tümü dijital sıfır')
    for quiet, intervals in [(False, args.ranges), (True, args.quiet)]:
        for interval in intervals:
            a, b = (round(float(t) * sr) for t in interval.split(':'))
            if not 0 <= a < b <= len(pcm):
                raise ValueError('Aralık sesin dışında veya boş ' + interval)
            y = pcm[a:b]
            item = dict(**span(a, b, sr), **level(y), expect_quiet=quiet,
                        **quiet_stats(y, sr, args.silence_db, args.min_silence_ms))
            for key in ('silence', 'left_only_silent', 'right_only_silent'):
                for region in item[key]['items']:
                    for field in ('start_s', 'end_s'):
                        region[field] = round(region[field] + a / sr, 8)
            if quiet and item['quiet_fraction'] < 1:
                checks.append(f'{interval} içinde sessizlik eşiği aşıldı')
            report['ranges'].append(item)
    report.update(max_tp_dbtp=args.max_tp, tolerance_ms=args.tolerance_ms, failures=checks)
    return report


def display(report):
    t = report['timeline']
    s = report['signal']
    e = report['ebu_r128']
    def f(x):
        return 'n/a' if x is None else str(x)
    print(f"{report['file']}  {t['codec']}  {t['sample_rate']} Hz  stereo  {t['duration_s']} s  {t['samples']} örnek/kanal")
    if 'video_s' in t:
        print(f"Video {t['video_s']} s  A/V baş ve son farkı {t['av_start_ms']} / {t['av_end_ms']} ms  AAC dolgu {t['aac_pad_samples']} örnek")
    print(f"Tepe {f(s['peak_dbfs'])} dBFS  gerçek tepe {f(e['true_peak_dbtp'])} dBTP  {f(e['integrated_lufs'])} LUFS  LRA {f(e['lra_lu'])} LU")
    print(f"RMS {f(s['rms_dbfs'])} dBFS  L/R {f(s['L_dbfs'])} / {f(s['R_dbfs'])}  R-L {f(s['R_minus_L_db'])} dB  korelasyon {f(s['correlation'])}")
    print(f"Tepe/RMS farkı {f(s['crest_db'])} dB  100 ms P90-P10 {f(s['rms_100ms']['spread_db'])} dB")
    print(f"İlk ve son örnek {f(report['edges']['start']['boundary_dbfs'])} / {f(report['edges']['end']['boundary_dbfs'])} dBFS")
    for key in ('silence', 'digital_zero', 'brief_dropouts', 'left_only_silent', 'right_only_silent',
                'near_rail_runs', 'possible_clicks', 'jumps_50ms'):
        part = report[key]
        places = [str(i['at_s']) if 'at_s' in i else f"{i['start_s']}..{i['end_s']}" for i in part['items'][:6]]
        print(key, part['count'], *places)
    for gap in t['pts_discontinuities']['items'][:6]:
        print(f"Zaman damgası {gap['at_s']} s  {gap['gap_ms']:+g} ms")
    if s['correlation'] is not None and s['correlation'] < -.5:
        print('Mono toplamı dinle, ters faz olasılığı var')
    for label, edge in report['edges'].items():
        if edge['hard_edge']:
            print('Sert sınırı dinle', label, edge['boundary_dbfs'], 'dBFS')
    for c in report['cuts']:
        print(f"Geçiş {c['at_s']} s  adım {f(c['exact_step_dbfs'])} dBFS  50 ms fark {c['delta_db']:+g} dB")
    for r in report['ranges']:
        print(f"{r['start_s']}..{r['end_s']} s  RMS {f(r['rms_dbfs'])} dBFS  R-L {f(r['R_minus_L_db'])} dB  sessizlik %{r['quiet_fraction']*100:.2f}")
    print('Kontrol ihlali', len(report['failures']), *report['failures'], sep='  ')


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('input', type=Path, help='Stereo WAV veya MP4, ilk ses izi')
    ap.add_argument('--duration', type=float, help='Hedef süre, saniye')
    ap.add_argument('--rate', type=int, help='Hedef örnekleme hızı, Hz')
    ap.add_argument('--tolerance-ms', type=float, default=1, help='Süre ve ses/görüntü toleransı, varsayılan 1 ms')
    ap.add_argument('--cuts', type=lambda s: [float(i) for i in s.split(',')], default=[],
                    metavar='T,T,...', help='İç geçişlerin saniyeleri')
    ap.add_argument('--range', dest='ranges', action='append', default=[], metavar='START:END',
                    help='Ayrıca ölçülecek aralık, tekrarlanabilir')
    ap.add_argument('--quiet', action='append', default=[], metavar='START:END',
                    help='Her iki kanalı da eşik altında olması beklenen aralık, tekrarlanabilir')
    ap.add_argument('--silence-db', type=float, default=-55, help='10 ms RMS eşiği, varsayılan -55 dBFS')
    ap.add_argument('--min-silence-ms', type=float, default=80, help='Listelenecek en kısa sessizlik, varsayılan 80 ms')
    ap.add_argument('--max-tp', type=float, default=0, help='İzin verilen gerçek tepe, varsayılan 0 dBTP')
    ap.add_argument('--json', type=Path, metavar='PATH', help='Ayrıntılı .json raporu yaz')
    ap.add_argument('--strict', action='store_true', help='Denetim başarısızsa 1 döndür')
    a = ap.parse_args()
    try:
        if a.json and (a.json.suffix.lower() != '.json' or a.json.is_symlink() or
                       (a.json.exists() and a.json.samefile(a.input))):
            raise ValueError('Rapor yolu ayrı bir .json dosyası olmalı')
        if not all(math.isfinite(v) for v in [a.tolerance_ms, a.silence_db, a.min_silence_ms, a.max_tp,
                                                *a.cuts, a.duration if a.duration is not None else 1]):
            raise ValueError('Sayısal değerler sonlu olmalı')
        if a.rate is not None and a.rate <= 0:
            raise ValueError('Geçersiz örnekleme hızı')
        if a.tolerance_ms < 0 or a.min_silence_ms < 0 or a.silence_db > 0 or (a.duration is not None and a.duration <= 0):
            raise ValueError('Geçersiz zaman, eşik veya tolerans')
        report = measure(a)
        if a.json:
            a.json.write_text(json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False) + '\n')
        display(report)
        return 1 if a.strict and report['failures'] else 0
    except (OSError, ValueError, OverflowError) as err:
        print('Ses ölçümü başarısız.', err, file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
