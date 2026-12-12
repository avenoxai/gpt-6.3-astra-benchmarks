"""Local numeric fixtures. No browser, model, graphics context, files or source video."""
import unittest

import cv2 as cv
import numpy as np

from scan import Motion, rank


class TestMotion(unittest.TestCase):
    def setUp(self):
        self.motion = Motion(320, 180)
        # A textured surface passing the camera at 4px/frame
        values = np.random.RandomState(733).randint(0, 255, (180, 320), dtype=np.uint8)
        self.now = cv.GaussianBlur(values, (5, 5), 1.)
        self.left = np.roll(self.now, -4, axis=1)
        self.right = np.roll(self.now, 4, axis=1)

    def values(self, amount=0, side=12, holds=False, x=36, y=36, compensate=True):
        m = self.motion
        cur = self.now.copy()
        box = cur[y:y+side, x:x+side]
        box[:] = np.clip(box.astype(float) + amount, 0, 255)
        right = np.roll(cur, 4, axis=1) if holds else self.right
        a, b, c = map(m.state, (self.left, cur, right))
        if compensate:
            _, before = m.align(a, b)
            after, _ = m.align(b, c)
        else:
            before = (a[0], a[2], m.inside)
            after = (c[0], c[2], m.inside)
        return m.measure(b, before, after, True, self.left, right)

    def test_motion_removes_false_transients(self):
        raw = self.values(compensate=False)
        fixed = self.values()
        self.assertGreater(fixed['ok'], 0.8)
        for name in ('edge', 'pulse', 'step'):
            self.assertGreater(raw[name][0], 1)
            self.assertLess(fixed[name][0], raw[name][0] * 0.15)

    def test_bright_edge_appears_once(self):
        v = self.values(80, 5)
        self.assertGreater(v['edge'][0], 3)
        self.assertEqual(v['bank_edge'], v['edge'])
        self.assertLess(v['step'][0], 0.2)

    def test_dark_patch_appears_once(self):
        v = self.values(-30, 20)
        self.assertGreater(v['pulse'][0], 7)
        self.assertLess(v['edge'][0], 0.1)
        self.assertLess(v['step'][0], 0.1)

    def test_light_stays_on(self):
        v = self.values(50, 20, holds=True)
        self.assertGreater(v['step'][0], 12)
        self.assertLess(v['pulse'][0], 0.1)
        self.assertLess(v['edge'][0], 0.1)

    def test_very_bright_burst_can_break_tracking(self):
        v = self.values(115, 36)
        self.assertGreater(max(v['untracked'][0], v['pulse'][0]), 5)

    def test_ignore_central_ship_for_second_ranking(self):
        v = self.values(-30, 20, x=120, y=97)
        self.assertGreater(v['pulse'][0], 7)
        self.assertLess(v['bank_pulse'][0], 0.1)

    def test_no_duplicate_hotspot_within_third_second(self):
        rows = [{'i': i, 't': i/60, 'ok': 1, 'edge': [score, 10, 40, 16, 26]}
                for i, score in [(60, 5), (70, 6), (71, 9), (94, 4), (120, 0)]]
        self.assertEqual([r['i'] for r in rank(rows, 'edge', 60)], [71, 94])


if __name__ == '__main__':
    unittest.main(verbosity=2)
