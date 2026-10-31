"""Prepare Nanapp's original synthetic sound library, without building the app.

NumPy only. All synthesis is deterministic and periodic over exactly 24 seconds;
rhythmic tails wrap into the beginning instead of being cut or crossfaded mid-beat.
No source recordings, downloads, or runtime synthesis. Baseline is retained in Git.
"""
import argparse
import json
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path
import numpy as np
from audio_quality import file_metrics, interpolated_peak, k_level

ROOT = Path(__file__).resolve().parents[1]
RATE, SECONDS = 32000, 24
COUNT = RATE * SECONDS
TIME = np.arange(COUNT) / RATE
FREQ = np.fft.rfftfreq(COUNT, 1 / RATE)
BASELINE = '4d208fe'
MASTER_GAIN_DB = 8
MASTER_GAIN = 10 ** (MASTER_GAIN_DB / 20)
PEAK_CEILING = .32 * MASTER_GAIN
NAMES = ['white_noise', 'waves', 'brown_noise', 'heartbeat', 'shush', 'rain', 'ocean',
         'hair_dryer', 'forest', 'fan', 'train', 'cat_purr', 'stream', 'lullaby', 'fireplace', 'night_crickets']


def noise(rng, color=0, low=35, high=8000):
    source = np.fft.rfft(rng.normal(size=COUNT))
    shape = np.maximum(FREQ, 1) ** (-color / 2)
    shape *= (FREQ ** 4 / (FREQ ** 4 + low ** 4)) ** .5
    shape *= np.exp(-.5 * (FREQ / high) ** 6)
    shape[0] = 0
    audio = np.fft.irfft(source * shape, n=COUNT)
    return audio / np.std(audio)


def add_event(audio, at, event):
    index = (int(round(at * RATE)) + np.arange(len(event))) % COUNT
    audio[index] += event


def breath(phase, attack=.23):
    """One smooth breath: silence, gentle attack, longer exhalation, short rest."""
    p = np.mod(phase, 1)
    rise = np.sin(np.pi / 2 * np.clip(p / attack, 0, 1)) ** 2
    fall = np.cos(np.pi / 2 * np.clip((p - attack) / (.9 - attack), 0, 1)) ** 2
    return rise * fall


def synthesize(name):
    rng = np.random.default_rng(20261023 + sum(name.encode()))
    if name == 'white_noise': return noise(rng, 0, 28, 10500)
    if name == 'waves': return noise(rng, 1, 40, 8000)
    if name == 'brown_noise': return noise(rng, 2, 48, 4500)
    if name == 'fan':
        air = .8 * noise(rng, 0, 130, 1700) + .3 * noise(rng, 1, 60, 800)
        motor = .06 * np.sin(2 * np.pi * 100 * TIME) + .025 * np.sin(2 * np.pi * 200 * TIME)
        return air * (.96 + .04 * np.sin(2 * np.pi * TIME / 6)) + motor
    if name == 'hair_dryer':
        return .8 * noise(rng, 0, 250, 6300) + .35 * noise(rng, 1, 100, 1700)
    if name == 'ocean':
        swell = .72 + .19 * np.cos(2 * np.pi * TIME / 8) + .09 * np.cos(2 * np.pi * TIME / 12 + .8)
        return swell * (.7 * noise(rng, 1, 70, 2300) + .3 * noise(rng, 0, 400, 4300))
    if name == 'shush':
        return (.75 * noise(rng, 1, 180, 4600) + .25 * noise(rng, 0, 600, 6500)) * (.07 + .93 * breath(TIME / 3))
    if name == 'cat_purr':
        flutter = .65 + .35 * np.sin(2 * np.pi * 28 * TIME)
        breathing = .85 + .15 * np.cos(2 * np.pi * TIME / 4.8)
        return breathing * flutter * (.85 * noise(rng, 1, 85, 1100) + .10 * np.sin(2 * np.pi * 140 * TIME) + .05 * np.sin(2 * np.pi * 280 * TIME))
    if name == 'heartbeat':
        audio = .025 * noise(rng, 1, 60, 900)
        for beat in np.arange(0, SECONDS, .8):
            for delay, amplitude, tone in [(0, 1, 95), (.22, .65, 135)]:
                t = np.arange(int(.32 * RATE)) / RATE
                envelope = (1 - np.exp(-t / .014)) ** 2 * np.exp(-t / .046)
                envelope *= np.cos(np.pi / 2 * t / .32) ** 2
                pulse = np.sin(2 * np.pi * tone * t) + .35 * np.sin(2 * np.pi * tone * 2 * t)
                add_event(audio, beat + delay, amplitude * envelope * pulse)
        return audio
    if name == 'lullaby':
        audio = np.zeros(COUNT)
        # An original simple phrase; soft partials and overlapping tails, no borrowed recording.
        notes = [60, 64, 67, 72, 69, 67, 65, 64, 62, 65, 67, 60]
        for i, note in enumerate(notes):
            t = np.arange(4 * RATE) / RATE
            frequency = 440 * 2 ** ((note - 69) / 12)
            attack = (1 - np.exp(-t / .025)) ** 2
            tail = np.cos(np.pi / 2 * t / 4) ** 2
            event = np.zeros_like(t)
            for partial, amplitude, decay in [(1, 1, 1.4), (2, .22, .9), (4, .035, .5)]:
                event += amplitude * np.sin(2 * np.pi * frequency * partial * t) * np.exp(-t / decay)
            add_event(audio, i * 2, event * attack * tail)
        return audio
    if name == 'train':
        audio = .65 * noise(rng, 1, 55, 1100)
        wheels = noise(rng, 0, 400, 3000)
        pulse = np.zeros(COUNT)
        t = np.arange(int(.12 * RATE)) / RATE
        tap = np.sin(np.pi * t / .12) ** 2 * np.exp(-t / .04)
        for at in np.arange(0, SECONDS, .8):
            add_event(pulse, at, tap)
            add_event(pulse, at + .34, tap * .65)
        return audio * (.94 + .06 * np.cos(2 * np.pi * TIME / 6)) + wheels * pulse * .8
    if name == 'night_crickets':
        audio = .12 * noise(rng, 1, 120, 2500)
        for at in np.arange(0, SECONDS, 1.5):
            for delay in [0, .13, .26]:
                t = np.arange(int(.09 * RATE)) / RATE
                envelope = np.sin(np.pi * t / .09) ** 2
                chirp = np.sin(2 * np.pi * (3450 + rng.uniform(-180, 180)) * t)
                chirp *= .6 + .4 * np.cos(2 * np.pi * 45 * t)
                add_event(audio, at + delay, .28 * envelope * chirp)
        return audio
    if name == 'forest':
        audio = .50 * noise(rng, 1, 120, 4400) * (.9 + .1 * np.cos(2 * np.pi * TIME / 12))
        for at in [1.4, 4.1, 8.3, 12.6, 15.0, 19.2, 22.8]:
            length = rng.uniform(.18, .35)
            t = np.arange(int(length * RATE)) / RATE
            phase = 2 * np.pi * (rng.uniform(1700, 2200) * t + 280 * t * t / length)
            add_event(audio, at, .13 * np.sin(phase) * np.sin(np.pi * t / length) ** 2)
        return audio
    if name == 'fireplace':
        audio = .6 * noise(rng, 1.5, 70, 1800)
        crackle = noise(rng, 0, 500, 5800)
        envelope = np.zeros(COUNT)
        for at in rng.uniform(0, SECONDS, 100):
            length = rng.uniform(.012, .065)
            t = np.arange(int(length * RATE)) / RATE
            event = np.sin(np.pi * t / length) ** 2 * np.exp(-t / (length / 4))
            add_event(envelope, at, rng.uniform(.15, .5) * event)
        return audio + crackle * envelope
    if name == 'rain':
        audio = .55 * noise(rng, 1, 140, 3800) + .45 * noise(rng, 0, 700, 7600)
        drops = noise(rng, 0, 1400, 8500)
        envelope = np.zeros(COUNT)
        for at in rng.uniform(0, SECONDS, 340):
            length = rng.uniform(.015, .055)
            t = np.arange(int(length * RATE)) / RATE
            add_event(envelope, at, .25 * np.sin(np.pi * t / length) ** 2)
        return audio * (.96 + .04 * np.sin(2 * np.pi * TIME / 8)) + drops * envelope
    if name == 'stream':
        audio = .65 * noise(rng, 0, 450, 5700) + .35 * noise(rng, 1, 140, 2300)
        bubbles = noise(rng, 0, 300, 1900)
        envelope = np.zeros(COUNT)
        for at in rng.uniform(0, SECONDS, 150):
            length = rng.uniform(.04, .16)
            t = np.arange(int(length * RATE)) / RATE
            add_event(envelope, at, .4 * np.sin(np.pi * t / length) ** 2)
        return audio + bubbles * envelope
    raise ValueError(name)


def master(audio, name):
    audio -= np.mean(audio)
    target = (-32 if name == 'night_crickets' else -28 if name in ['heartbeat', 'lullaby'] else -26) + MASTER_GAIN_DB
    # Attenuation plus spectral weighting, not automatic playback volume changes.
    gain = min(10 ** ((target - k_level(audio, RATE)) / 20),
               10 ** ((-24 + MASTER_GAIN_DB) / 20) / np.sqrt(np.mean(audio ** 2)),
               PEAK_CEILING / max(interpolated_peak(audio), 1e-12))
    audio *= gain
    # TPDF dither below one PCM16 step. Fixed seed keeps masters reproducible.
    rng = np.random.default_rng(700 + sum(name.encode()))
    dither = (rng.random(COUNT) - rng.random(COUNT)) / 32768
    return np.round((audio + dither) * 32768).astype('<i2')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'public/sounds')
    parser.add_argument('--report', type=Path, default=ROOT / 'scratch/audio-review-2026-10-31.json')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    report = {'version': 3, 'baseline_commit': BASELINE, 'origin': 'Original deterministic synthesis; no recordings or downloads',
              'meter': 'Continuous-loop K-weighted estimate, not certified/gated LUFS',
              'targets': {'main_k_db': -18, 'heartbeat_and_music_k_db': -20, 'crickets_k_db': -24,
                          'rms_ceiling_dbfs': -16, 'interpolated_peak_ceiling': PEAK_CEILING,
                          'master_gain_db': MASTER_GAIN_DB, 'playback_curve': 'services/volumeCurve.ts'},
              'aliases': {'pink_noise.wav': 'waves.wav'}, 'tracks': []}
    # Prepare and validate everything before replacing any catalogue file.
    with tempfile.TemporaryDirectory(prefix='nanapp-audio-') as temporary:
        staged = Path(temporary)
        for name in NAMES:
            pcm = master(synthesize(name), name)
            output = staged / f'{name}.wav'
            with wave.open(str(output), 'wb') as writer:
                writer.setnchannels(1); writer.setsampwidth(2); writer.setframerate(RATE); writer.writeframes(pcm.tobytes())
            after = file_metrics(output)
            if after['interpolated_peak_4x'] > PEAK_CEILING + .001 or abs(after['dc']) > .00001 or after['join_step_in_typical_steps'] > 5:
                raise ValueError(f'Invalid master: {name}: {after}')
            baseline = staged / 'baseline.wav'
            previous = subprocess.run(['git', 'show', f'{BASELINE}:public/sounds/{name}.wav'], cwd=ROOT, check=True, capture_output=True)
            baseline.write_bytes(previous.stdout)
            report['tracks'].append({'file': name + '.wav', 'before': file_metrics(baseline), 'after': after})
            print(name, 'K estimate:', after['k_weighted_db_estimate'], 'RMS:', after['rms_dbfs'], 'join:', after['join_step_in_typical_steps'])
        # Preserve the historical pink-noise asset alias without changing saved SoundType IDs.
        shutil.copyfile(staged / 'waves.wav', staged / 'pink_noise.wav')
        for output in staged.glob('*.wav'):
            if output.name != 'baseline.wav': shutil.copyfile(output, args.output / output.name)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(f'{len(NAMES)} sounds + compatibility alias prepared. No app compiled.')


if __name__ == '__main__': main()
