#!/usr/bin/env python3
"""CPU-only end-to-end checks. Generated media live only inside a short-lived QA directory."""
import argparse
from pathlib import Path
import sys
import tempfile
import subprocess
import json
import struct

import numpy as np


HERE = Path(__file__).resolve().parent
QA = HERE.parents[1] / 'qa' / 'sonar'
SR = 48000


def write_wav(path, pcm):
    data = pcm.astype('<f4').tobytes()
    channels = 1 if pcm.ndim == 1 else pcm.shape[1]
    stride = 4 * channels
    header = struct.pack('<4sI4s4sIHHIIHH4sI', b'RIFF', len(data) + 36, b'WAVE',
                         b'fmt ', 16, 3, channels, SR, stride * SR, stride, 32,
                         b'data', len(data))
    path.write_bytes(header + data)


def video(source, path, seconds, af='anull'):
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-threads', '1', '-filter_threads', '1',
                    '-f', 'lavfi', '-i', f'color=c=black:s=128x72:r=60:d={seconds}',
                    '-i', source, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264',
                    '-threads', '1', '-preset', 'ultrafast', '-af', af, '-c:a', 'aac',
                    '-b:a', '192k', '-ar', str(SR), path], check=True)


def check(source, *args, code=0, keep=None):
    output = keep or source.with_suffix('.json')
    command = [sys.executable, '-B', HERE / 'check.py', source, '--json', output, '--strict', *args]
    proc = subprocess.run(command, capture_output=True, text=True)
    if proc.returncode != code:
        raise AssertionError(f'{source.name} return {proc.returncode} != {code}\n{proc.stdout}{proc.stderr}')
    if code < 2:
        return json.loads(output.read_text())


def test(folder, guide):
    results = {}
    def ok(name, condition, **evidence):
        if not condition:
            raise AssertionError(name + ' ' + repr(evidence))
        print('OK', name, evidence)
        results[name] = evidence

    wav = folder / 'tone.wav'
    t = np.arange(SR * 4) / SR
    tone = .1 * np.sin(2 * np.pi * 1000 * t)
    write_wav(wav, np.column_stack([tone, tone]))
    data = check(wav, '--duration', '4', '--cuts', '1,2', '--range', '1:1.1')
    signal = data['signal']
    meter = data['ebu_r128']
    ok('tone', abs(signal['peak_dbfs'] + 20) < .01 and abs(signal['rms_dbfs'] + 23.0103) < .01
       and abs(meter['integrated_lufs'] + 20) < .1 and abs(meter['true_peak_dbtp'] + 20) < .1
       and meter['lra_lu'] == 0 and data['possible_clicks']['count'] == 0 and signal['correlation'] == 1,
       peak_dbfs=signal['peak_dbfs'], rms_dbfs=signal['rms_dbfs'], **meter)
    integer = folder / '24 bit.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-threads', '1', '-i', wav, '-ar', '44100',
                    '-c:a', 'pcm_s24le', integer], check=True)
    pcm24 = check(integer, '--duration', '4', '--rate', '44100')
    ok('integer-native-rate', pcm24['timeline']['samples'] == 176400
       and abs(pcm24['signal']['peak_dbfs'] + 20) < .05 and pcm24['possible_clicks']['count'] == 0,
       frames=pcm24['timeline']['samples'], peak_dbfs=pcm24['signal']['peak_dbfs'])
    data = check(wav, '--duration', '4.1', '--quiet', '1:1.5', code=1)
    ok('wrong-duration-and-quiet', len(data['failures']) == 2, failures=data['failures'])
    mismatch = check(wav, '--rate', '44100', code=1)
    ok('wrong-rate', mismatch['timeline']['sample_rate'] == SR and len(mismatch['failures']) == 1,
       measured=SR, expected=mismatch['timeline']['target_rate'])
    check(wav, '--range', '2:4.1', code=2)
    check(wav, '--cuts', '-2', code=2)
    check(wav, '--cuts', 'nan', code=2)
    check(wav, '--range', '2', code=2)
    ok('invalid-intervals', True, rejected=4)
    mp4 = folder / 'delay.mp4'
    video(wav, mp4, 4, r'asetpts=PTS+if(gte(T\,2)\,0.1/TB\,0)')
    data = check(mp4, '--duration', '4', code=1)
    gaps = data['timeline']['pts_discontinuities']
    ok('pts-gap', gaps['count'] == 1 and gaps['items'][0]['gap_samples'] == 4800
       and data['timeline']['av_end_ms'] == 100, **gaps['items'][0])
    no_audio = folder / 'silent-movie.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-threads', '1', '-i', mp4,
                    '-map', '0:v:0', '-c:v', 'copy', no_audio], check=True)
    check(no_audio, code=2)
    ok('reject-no-audio', True, channels=0)
    # The sample peak is lower than full scale at every sample, while the reconstruction exceeds it.
    high = 1.08 * np.sin(2 * np.pi * 12000 * t + np.pi/4)
    high *= np.minimum(1, np.minimum(t, 4 - t) * 20)
    write_wav(wav, np.column_stack([high, high]))
    data = check(wav, code=1)
    ok('intersample', data['signal']['peak_dbfs'] < -2 and .4 < data['ebu_r128']['true_peak_dbtp'] < .9
       and data['possible_clicks']['count'] == 0, sample_dbfs=data['signal']['peak_dbfs'],
       true_peak_dbtp=data['ebu_r128']['true_peak_dbtp'])
    data = check(wav, '--max-tp', '1')
    ok('user-limit', not data['failures'], max_tp_dbtp=data['max_tp_dbtp'])
    # A 440 Hz bed, single-sample spike, 200 ms hole, missing right channel, gain change, clipped plateau.
    mono = .08 * np.cos(2 * np.pi * 440 * t)
    mixed = np.column_stack([mono, -.5 * mono])
    mixed[SR//2, 0] = .81
    mixed[SR:SR*12//10] = 0
    mixed[SR*15//10:SR*17//10, 1] = 0
    mixed[2*SR:] *= 5
    mixed[3*SR:3*SR+9, 0] = 1.03
    write_wav(wav, mixed)
    data = check(wav, '--quiet', '1:1.2', '--range', '0.1:0.4', '--cuts', '1,1.2,2', code=1)
    times = [item['at_s'] for item in data['possible_clicks']['items']]
    ok('single-sample-spike', .5 in times, candidates_s=times)
    ok('silence', data['silence']['items'][0]['duration_s'] == .2
       and data['ranges'][1]['quiet_fraction'] == 1 and data['digital_zero']['count'] == 1,
       **data['silence']['items'][0])
    ok('one-channel', data['right_only_silent']['items'][0]['duration_s'] == .2
       and abs(data['ranges'][0]['R_minus_L_db'] + 6.021) < .01,
       **data['right_only_silent']['items'][0], R_minus_L_db=data['ranges'][0]['R_minus_L_db'])
    ok('gain-step', abs(data['cuts'][2]['delta_db'] - 13.9794) < .01
       and any(abs(j['at_s'] - 2) <= .005 for j in data['jumps_50ms']['items']), **data['cuts'][2])
    ok('overload', data['signal']['left']['over_samples'] == 9 and data['near_rail_runs']['count'] == 1,
       **data['near_rail_runs']['items'][0])
    # A 28 ms interruption with nonzero residual. Confirm that lossy coding does not hide the event.
    notch = np.column_stack([mono, .8 * mono])
    notch[SR:SR+1344] *= .001
    write_wav(wav, notch)
    raw_gap = check(wav)
    video(wav, folder / 'notch.mp4', 4)
    lossy_gap = check(folder / 'notch.mp4')
    raw = raw_gap['brief_dropouts']['items']
    lossy = lossy_gap['brief_dropouts']['items']
    ok('short-residual-gap', len(raw) == len(lossy) == 1 and raw[0]['duration_s'] == .028
       and .994 < lossy[0]['start_s'] < 1.01 and .012 < lossy[0]['duration_s'] <= .03
       and raw_gap['digital_zero']['count'] == lossy_gap['digital_zero']['count'] == 0,
       raw=raw, aac=lossy)
    write_wav(wav, np.column_stack([mono, -mono]))
    anti = check(wav)['signal']
    ok('anti-phase', anti['correlation'] == -1 and anti['R_minus_L_db'] == 0,
       correlation=anti['correlation'], R_minus_L_db=anti['R_minus_L_db'])
    y = np.zeros((SR + 1440, 2))
    write_wav(wav, y)
    data = check(wav, '--quiet', '0:1.03', code=1)
    ok('silence-floor', data['ebu_r128']['true_peak_dbtp'] is None and data['ebu_r128']['integrated_lufs'] is None
       and data['quiet_fraction'] == 1 and data['signal']['correlation'] is None, **data['ebu_r128'])
    y[-1, 1] = 1
    write_wav(wav, y)
    data = check(wav)
    ok('last-sample', data['ebu_r128']['true_peak_dbtp'] == 0 and data['edges']['end']['boundary_dbfs'] == 0
       and data['timeline']['samples'] == len(y) and data['edges']['end']['hard_edge']
       and data['possible_clicks']['items'][0]['sample'] == len(y)-1, **data['ebu_r128'])
    write_wav(wav, mono)
    check(wav, code=2)
    ok('reject-mono', True, channels=1)
    if guide:
        options = ['--rate', '48000', '--duration', '6.5', '--cuts', '0.75,2.633333333', '--range', '2.653333333:2.753333333']
        wav_result = check(guide, *options, keep=QA / 'guide.json')
        aac = folder / 'guide.mp4'
        video(guide, aac, 6.5)
        aac_result = check(aac, *options, keep=QA / 'guide-aac.json')
        left = wav_result['ranges'][0]['R_minus_L_db']
        aac_left = aac_result['ranges'][0]['R_minus_L_db']
        ok('game-wav-to-aac', abs(left + 5.669) < .02 and abs(aac_left - left) < .2 and
           wav_result['possible_clicks']['count'] == aac_result['possible_clicks']['count'] == 0 and
           aac_result['timeline']['av_start_ms'] == aac_result['timeline']['av_end_ms'] == 0 and
           aac_result['timeline']['sample_rate'] == SR,
           WAV_R_minus_L=left, AAC_R_minus_L=aac_left, av_end_ms=aac_result['timeline']['av_end_ms'])
    return results


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--guide', type=Path, help='Optional 6.5 s left25.wav clip from the directional tests')
    args = parser.parse_args()
    QA.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(dir=QA) as directory:
        result = test(Path(directory), args.guide)
    (QA / 'selftest.json').write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + '\n')
    print(len(result), 'checks passed')
