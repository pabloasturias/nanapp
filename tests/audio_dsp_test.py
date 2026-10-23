"""Independent signal checks for the offline analyser, not a device listening test."""
import sys
import unittest
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from audio_quality import k_level, interpolated_peak, metrics


class AudioMeasurements(unittest.TestCase):
    def test_one_khz_calibration_and_sample_rate_consistency(self):
        levels = []
        for rate in [32000, 44100, 48000]:
            t = np.arange(rate * 2) / rate
            level = k_level(.1 * np.sin(2 * np.pi * 1000 * t), rate)
            self.assertAlmostEqual(level, -23.0, delta=.15)
            levels.append(level)
        self.assertLess(max(levels) - min(levels), .05)

    def test_interpolated_peak_detects_peaks_between_pcm_samples(self):
        rate = 32000
        t = np.arange(rate) / rate
        audio = .3 * np.sin(2 * np.pi * 8000 * t + np.pi / 4)
        self.assertLess(max(abs(audio)), .22)
        self.assertAlmostEqual(interpolated_peak(audio), .3, delta=.00001)

    def test_join_metric_distinguishes_a_periodic_tone_from_a_cut(self):
        rate = 32000
        t = np.arange(rate) / rate
        smooth = np.sin(2 * np.pi * 100 * t) * .1
        cut = np.sin(2 * np.pi * 100.25 * t) * .1
        self.assertLess(metrics(smooth, rate)['join_step_in_typical_steps'], 2)
        self.assertGreater(metrics(cut, rate)['join_step_in_typical_steps'], 20)


if __name__ == '__main__': unittest.main()
