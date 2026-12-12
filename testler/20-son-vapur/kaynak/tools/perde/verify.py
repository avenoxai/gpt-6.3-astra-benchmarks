"""Local checks of image timing, two-tone horn, isolated engine interval and AAC transfer."""
import json
import tempfile
from pathlib import Path
import subprocess
import numpy as np

hz = 48000
first, second, port = (n * 800 for n in [34, 69, 125])
start, end = (round(s * hz) for s in [9.6, 10.72])
def command(*args):
    return subprocess.run(['ffmpeg','-v','error','-nostdin','-threads','1',*args],check=True,stdout=subprocess.PIPE).stdout

def read(path):
    return np.frombuffer(command('-i',path,'-map','0:a:0','-f','f32le','-'),'<f4').reshape(-1,2).astype(float)

def pitch(x,lo,hi):
    mono=x[round(lo*hz):round(hi*hz)].mean(axis=1)
    spectrum=abs(np.fft.rfft(mono*np.hanning(len(mono)), n=hz*8))
    return float(spectrum[:500*8].argmax()/8)

def motor_band(x):
    mono=x[start:end].mean(axis=1)
    rms=np.sqrt(2)*abs(np.fft.rfft(mono*np.hanning(len(mono))))/(len(mono)*np.sqrt(3/8))
    freq=np.fft.rfftfreq(len(mono),1/hz)
    return round(float(20*np.log10(np.linalg.norm(rms[(freq>=120)&(freq<=3500)]))),3)

def find(source,template,expected,rate):
    ref=template.mean(axis=1)[first:first+220]
    attack=np.diff(np.interp(np.arange(190)*rate,np.arange(220),ref))
    audio=np.diff(source[expected-880:expected+880+190].mean(axis=1))
    corr=np.correlate(audio,attack)
    norm=np.sqrt(np.maximum(np.correlate(audio**2,np.ones(len(attack)))*(attack@attack),1e-25))
    idx=int((corr/norm).argmax())
    return dict(error_samples=idx-880,correlation=round(float((corr/norm)[idx]),5))

results={}
for variant,path in [('a',Path('qa/perde')),('b',Path('qa/perde/b'))]:
    file=path/'perde.wav'
    subprocess.run(['python3','-B','tools/sonar/check.py',file,'--rate','48000','--duration','12',
        '--cuts','0.566666667,1.15,2.083333333,6.8,9.6,10.72',
        '--range','0:2.08333333','--range','2.08333333:5.45','--range','5.45:8.9',
        '--range','9.6:10.72','--range','10.72:12','--json',path/'result.json','--strict'],
        check=True,stdout=subprocess.PIPE)
    report=json.loads((path/'result.json').read_text())
    mix=read(file)
    handle=read(path/'perde-handle.wav')
    spoons=read(path/'spoons.wav')
    horn=read(path/'horn.wav')
    motor=read(path/'motor.wav')
    assert len(mix)==576000 and len(handle)==600000
    assert np.array_equal(mix[:574560],handle[:574560])
    assert np.array_equal(mix[start:end],motor[start:end])
    if variant=='b':
        assert np.all(mix[:first]==0) and np.any(mix[first:first+8])
    assert np.all(horn[:port]==0) and np.any(horn[port:port+8])
    assert not report['possible_clicks']['count'] and not report['brief_dropouts']['count']
    tones=[pitch(horn,2.29,3.12),pitch(horn,3.58,4.18)]
    assert abs(tones[0]-73.415)<1 and abs(tones[1]-110.1225)<1
    with tempfile.TemporaryDirectory(dir=path) as work:
        aac=Path(work)/'check.m4a'
        command('-i',file,'-c:a','aac','-b:a','192k',aac)
        coded=read(aac)
    tests={}
    for tag,clip in [('pcm',mix),('aac192',coded)]:
        tests[tag]=[find(clip,spoons,n,r) for n,r in [(first,1),(second,1.008/.994)]]
        for event in tests[tag]:
            assert abs(event['error_samples'])<=1
            assert event['correlation']>.7
    results[variant]=dict(sample_frames=len(mix),loudness=report['ebu_r128'],spoon_attacks=tests,
        first_nonzero=int(np.flatnonzero(abs(mix).max(axis=1)>0)[0]),horn_fundamentals_hz=tones,
        horn_first_nonzero=int(np.flatnonzero(abs(horn).max(axis=1)>0)[0]),
        motor_only=[start,end],samples_per_channel_motor_only=end-start,
        other_peak=float(np.max(abs(mix[start:end]-motor[start:end]))),
        motor_120_3500_dbfs=motor_band(motor),motor_rms_dbfs=report['ranges'][3]['rms_dbfs'])
    print(variant,results[variant])
Path('qa/perde/verification.json').write_text(json.dumps(results,indent=2)+'\n')
