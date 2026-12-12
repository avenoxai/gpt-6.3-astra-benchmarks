"""Read-only regression tests. No media or report is stored outside this directory."""
from pathlib import Path
import subprocess
import tempfile
import unittest

import numpy as np

from check import BATCH, RATE, analyse, check, scan

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]


def result(y, x=None):
    pieces = ((y[i:i+BATCH], x[i:i+BATCH] if x is not None else None)
              for i in range(0, len(y), BATCH))
    return analyse(scan(pieces))


def flags(r):
    return {(a['kind'], a['channel']) for a in r['review']}


def tone(n):
    t = np.arange(n)/RATE
    ramp = np.minimum(np.clip(t/.11, 0, 1), np.clip((t[-1]-t)/.19, 0, 1))
    y = ramp * (.15*np.sin(137*t*2*np.pi)+.03*np.sin(209*t*2*np.pi))
    return np.c_[y, .86*y]


class Regression(unittest.TestCase):
    def setUp(self):
        # 125 whole 60 Hz video frames, trailing partial 1 ms bin.
        self.x = tone(125*800)

    def test_static_gain_and_partial_end(self):
        x = self.x
        r = result(x*1.3, x)
        self.assertEqual(flags(r), set())
        self.assertAlmostEqual(r['reference']['gain_db'], 20*np.log10(1.3), places=3)
        self.assertEqual(flags(result(x*np.array([1,.009]))), set())

    def test_zero_crossing_followed_by_padded_silence(self):
        x = self.x
        y = x.copy()
        cut = 80_000+int(np.argmin(np.abs(x[80_000:80_800, 0])))
        y[cut:] = 0
        self.assertEqual(y[-1,1], 0)
        self.assertLess(max(abs(y[cut-1])), .005)
        self.assertIn(('abrupt_terminal_mute','L'), flags(result(y)))
        self.assertIn(('source_loss','R'), flags(result(y, x)))

    def test_left_only_truncation_and_zero_last_sample(self):
        y = self.x.copy()
        y[-5760:,0] = self.x[48000:53760,0]
        y[-1] = 0
        self.assertIn(('live_endpoint', 'L'), flags(result(y)))
        self.assertNotIn(('live_endpoint', 'R'), flags(result(y)))

    def test_short_phase_inversion_despite_high_global_correlation(self):
        x = self.x
        y = x.copy()
        y[53328:57168,1] *= -1
        self.assertGreater(np.corrcoef(y.T)[0,1], .89)
        self.assertIn(('mono_cancellation','LR'), flags(result(y)))
        self.assertIn(('inverted_polarity','R'), flags(result(y,x)))

    def test_minor_panned_dropout(self):
        x = self.x
        y = x.copy()
        y[30271:30655,0] = 0  # 8 ms
        self.assertIn(('source_loss','L'), flags(result(y,x)))
        self.assertNotIn(('source_loss','R'), flags(result(y,x)))

    def test_half_channel_balance(self):
        x = self.x
        self.assertIn(('balance_change','LR'), flags(result(x*np.array([1,.5]), x)))

    def test_small_impulse_at_chunk_seam_and_near_ends(self):
        for k in (48, BATCH-1, BATCH, len(self.x)-3):
            y = self.x.copy()
            y[k,1] += .018
            self.assertLess(abs(y[k,1]-y[k-1,1]),.035)
            hits = [v['sample'] for v in result(y)['review'] if v['kind']=='isolated_impulse']
            self.assertIn(k, hits)

    def test_tiny_aac_and_inverse_phase(self):
        n = 2*RATE
        x = tone(n)
        with tempfile.TemporaryDirectory(dir=HERE) as temp:
            wav, movie = Path(temp)/'clean.wav', Path(temp)/'clip.mp4'
            def encode(y, dest, options):
                subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2',
                                '-i','pipe:0','-threads','1',*options,str(dest)],
                               input=y.astype('<f4').tobytes(),check=True)
            encode(x,wav,['-c:a','pcm_f32le'])
            encode(x*1.4,movie,['-c:a','aac','-b:a','320k'])
            clean = check(movie,wav)
            self.assertEqual(clean['input']['samples'],n)
            self.assertEqual(flags(clean),set())
            y=x.copy()
            y[34_500:39_300,1]*=-1
            encode(y,movie,['-c:a','aac','-b:a','320k'])
            self.assertIn(('inverted_polarity','R'),flags(check(movie,wav)))

    @unittest.skipUnless((ROOT/'qa/r5/pair-b/score-full.wav').is_file(), 'R5 full source unavailable')
    def test_natural_clapper_and_raw_terminal_cut(self):
        original = ROOT/'qa/r5/pair-b/score-full.wav'
        r = check(original)
        self.assertEqual(flags(r), {('live_endpoint','L'),('live_endpoint','R')})
        for channel in ['L','R']:
            self.assertGreaterEqual(r['clicks'][channel]['sharp_attacks'], 1)
            self.assertEqual(r['clicks'][channel]['isolated'], 0)

    @unittest.skipUnless((ROOT/'qa/r5/pair-b/score.wav').is_file(), 'R5 QA file unavailable')
    def test_defects_added_to_real_comparison_in_memory(self):
        pcm = subprocess.check_output(['ffmpeg','-v','error','-threads','1','-hwaccel','none',
            '-i',str(ROOT/'qa/r5/pair-b/score.wav'),'-vn','-map','0:a:0','-f','f32le','pipe:1'])
        x = np.frombuffer(pcm,'<f4').astype(float).reshape(-1,2)
        self.assertEqual(flags(result(x)),set())
        y = x.copy()
        y[5*RATE:5*RATE+576,0] = 0
        y[8*RATE:8*RATE+4800,1] *= -1
        y[19*RATE+36_001,1] += .02
        y[-9600:] = 0
        f = flags(result(y,x))
        for event in [('source_loss','L'),('inverted_polarity','R'),
                      ('isolated_impulse','R'),('abrupt_terminal_mute','L')]:
            self.assertIn(event,f)
        self.assertTrue(any(t.get('sample') == 19*RATE+36_001 for t in result(y)['review']))


if __name__=='__main__':
    unittest.main(verbosity=2)
