"""BEYOND THE RENDER | A continuous 42-second arrangement of Before the Downbeat.

Run in the project root with Python, NumPy and SciPy.
    python3 src/makingmix.py path/to/making.wav
    from makingmix import main
    main('path/to/making.wav', root='.')

Seven original 48 kHz stereo stems are the only sources. The requested output
path is the only file written. Times are on the 24 fps breakdown timeline.
"""
from pathlib import Path
import argparse, wave
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR=48000
FPS=24
N=SR*42
SNAP=31.75           # one-based video frame 763
REST=SNAP+1/FPS
RETURN=34.50         # one-based video frame 829
BITE=29.25+(42-40-16/24)
PICTURE=42-BITE      # the close-up's source offset
NAMES=('01_Ensemble','02_Theme','03_Pulse','04_Wings','05_Weather','06_Matter','07_Release')
def n(t):return round(t*SR)
def curve(t,a,b):
    v=np.clip((t-a)/(b-a),0.,1.)
    return v*v*(3-2*v)
def db(x):return np.power(10.,np.asarray(x)*.05)

def compose(root):
    result=np.zeros((N,2),dtype=np.float64)
    for name in NAMES:
        sr,data=wavfile.read(Path(root)/'score'/'stems'/(name+'.wav'))
        if sr!=SR or data.shape!=(60*SR,2) or data.dtype!=np.int32:
            raise ValueError(f'{name} must be stereo PCM24 at 48 kHz for 60 seconds')
        src=data.astype(np.float64)/2147483648.
        layer=np.zeros_like(result)
        def part(a,b,offset,fade_in=0.,fade_out=0.,level=None):
            # Equal-power overlap, eased at both ends. The source runs at its native rate.
            i,j=n(a),n(b)
            k=i+n(offset)
            assert 0<=k<k+(j-i)<=len(src) and 0<=i<j<=N
            t=np.arange(i,j)/SR
            gain=np.ones(j-i)
            if fade_in: gain*=np.sin(curve(t,a,a+fade_in)*np.pi*.5)
            if fade_out:gain*=np.cos(curve(t,b-fade_out,b)*np.pi*.5)
            if level is not None:
                ts,ds=zip(*level)
                gain*=db(np.interp(t,ts,ds))
            layer[i:j]+=src[k:k+j-i]*gain[:,None]

        # Removing six 96 bpm quarter notes keeps both sides of the splice on
        # the same grid. D and A ring over the cut while C arrives on beat 21.
        # Keep the original attacks at 16.25 (peel), 20.25 (wire), 23.75 (ash)
        # and 26.25 (skeleton). The film itself has an 8-frame offset on the
        # skeleton shot. Do not apply that offset to the underlying music.
        if name=='01_Ensemble':
            part(0,12.72,0,fade_out=2.02)
            part(10.70,29.73,3.75,fade_in=2.02,fade_out=1.04,
                 level=[(10.70,-8),(11.60,-5.6),(12.26,-1.3),(12.52,0)])
            # Retain the same D–F pedal as the face enters. A shortened
            # tremolo arc ends at the original snap without a picture-cut gap.
            part(28.69,SNAP,12.75,fade_in=1.04,level=[(28.7,-4),(29.65,-2),(30.57,-1.7),(31.17,0)])
        elif name=='02_Theme':
            part(0,13.46,0,fade_out=1.29)
            part(12.17,29.91,3.75,fade_in=.32,fade_out=.77)
            part(29.14,31.63,PICTURE,fade_in=.41,fade_out=.61)
        elif name=='03_Pulse':
            part(0,12.46,0,fade_out=1.22)
            part(11.24,29.37,3.75,fade_in=1.22,fade_out=.79,
                 level=[(25.97,0),(26.23,-1.75),(26.67,0)])
            part(28.58,SNAP,12.75,fade_in=.79,level=[(28.58,-4),(29.61,-2),(30.59,-1.2),(31.18,0)])
        elif name=='04_Wings':
            # The model rotates during 2.75–8.75. The following lighting wipe
            # reuses the shot that began at 5.75 in the film. Follow the actual
            # wing poses here instead of continuing the flight audio blindly.
            part(0,8.77,0,fade_out=.32,level=[(2.64,0),(3.10,-1.4),(7.9,-1.4),(8.5,0)])
            part(8.45,12.35,-3,fade_in=.32,fade_out=.40)
            part(11.95,26.42,3.75,fade_in=.40,fade_out=.25)
            part(26.17,29.42,3.75+8/24,fade_in=.25,fade_out=.42)
            part(29.,31.66,PICTURE,fade_in=.42,fade_out=.39)
        elif name=='05_Weather':
            # Rain and air change perspective as we move to the unlit model.
            part(0,8.77,0,fade_out=.58,level=[(2.52,0),(3.22,-4.3),(7.97,-4.3),(8.77,-2.1)])
            part(8.19,12.50,-3,fade_in=.58,fade_out=.86,level=[(8.19,-4.8),(9.38,-4.4),(10.71,-1.25),(12.38,-2)])
            part(11.64,29.65,3.75,fade_in=.86,fade_out=1.02)
            part(28.63,SNAP,12.75,fade_in=1.02)
        elif name=='06_Matter':
            # Let the assembly clicks run through the 26.25 cut with no fade.
            # The eye and beak are taken straight from frames 977–1036. Keep
            # the beak contact at 30.583333, then splice the last tension rise.
            # Echo the quiet articulation clicks under the first rig wipe.
            # The later mechanism sounds familiar when it becomes visible again.
            part(6.02,7.58,24.04,fade_in=.25,fade_out=.38,
                 level=[(6.02,-11),(6.75,-6.8),(7.58,-12)])
            part(0,12.30,0,fade_out=1.40,level=[(8.1,0),(9.3,-2),(10.55,-2),(12.30,0)])
            part(10.90,29.57,3.75,fade_in=1.40,fade_out=.83,
                 level=[(23.55,0),(24.6,-1.2),(25.88,-2.2),(26.48,0)])
            part(28.74,31.25,PICTURE,fade_in=.83,fade_out=.52)
            part(30.73,REST,12.75,fade_in=.52)
        # After 65 completely silent frames, let the chord bloom from the
        # latch. Rhythm and shimmering cage fragments keep their transients.
        attack={'01_Ensemble':.125,'02_Theme':.023,'03_Pulse':.011,
                '04_Wings':.076,'05_Weather':.085,'06_Matter':.02,'07_Release':.062}
        part(RETURN,42.,18.,fade_in=attack[name])
        result+=layer
    result[n(REST):n(RETURN)]=0.
    return result

def protect(audio):
    # Stereo-linked local headroom on overlaps. No constant gain applied.
    over=resample_poly(audio.astype('float32'),4,1,axis=0)
    peaks=np.max(np.abs(over.reshape(-1,4,2)),axis=(1,2))
    guard=maximum_filter1d(peaks,n(.032)+1)
    correction=np.minimum(1.,db(-1.89)/np.maximum(1.e-7,guard))
    smoothed=uniform_filter1d(uniform_filter1d(correction,n(.012)+1),n(.014)+1)
    return audio*smoothed[:,None]

def main(output, root='.'):
    dest=Path(output)
    if dest.suffix.lower()!='.wav':raise ValueError('A .wav destination is required')
    if dest.resolve() in [(Path(root)/'score'/'stems'/(k+'.wav')).resolve() for k in NAMES]:
        raise ValueError('Choose a separate output from the instrument stems')
    mix=protect(compose(root))
    assert np.isfinite(mix).all() and np.max(np.abs(mix))<1
    assert not np.any(mix[n(REST):n(RETURN)]) and n(RETURN)-n(REST)==65*2000
    assert abs(mix[n(SNAP):n(REST)]).max()>.2
    pcm=np.rint(mix*(1<<23)).astype('<i4',order='C')
    dest.parent.mkdir(parents=True,exist_ok=True)
    with wave.open(str(dest),'wb') as f:
        f.setnchannels(2);f.setsampwidth(3);f.setframerate(SR)
        f.writeframes(pcm.view('u1').reshape(-1,4)[:,:3].tobytes())
    return dest

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('output',type=Path)
    ap.add_argument('--root',type=Path,default=Path('.'))
    args=ap.parse_args()
    print(main(args.output,args.root))
