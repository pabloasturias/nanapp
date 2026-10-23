"""Offline measurements for mono, periodic PCM; NumPy only.

K-weighted energy is a continuous-loop estimate, not a certified/gated LUFS meter.
Filter equations: https://github.com/csteinmetz1/pyloudnorm (DeMan stages).
"""
import hashlib
import wave
from pathlib import Path
import numpy as np


def read_pcm(path):
    with wave.open(str(path), 'rb') as reader:
        if reader.getnchannels() != 1 or reader.getsampwidth() != 2:
            raise ValueError(f'Expected mono PCM16: {path}')
        return np.frombuffer(reader.readframes(reader.getnframes()), dtype='<i2').astype(float) / 32768, reader.getframerate()


def k_response(count, rate):
    z = np.exp(-2j * np.pi * np.fft.rfftfreq(count, 1 / rate) / rate)
    # DeMan high shelf and RLB high pass, evaluated for a steady periodic signal.
    k = np.tan(np.pi * 1681.9744509555319 / rate)
    q = .7071752369554193
    vh = 10 ** (3.99984385397 / 20)
    vb = vh ** .499666774155
    den = 1 + k / q + k * k
    numerator = (vh + vb * k / q + k * k) + 2 * (k * k - vh) * z + (vh - vb * k / q + k * k) * z * z
    denominator = den + 2 * (k * k - 1) * z + (1 - k / q + k * k) * z * z
    shelf = numerator / denominator
    k = np.tan(np.pi * 38.13547087613982 / rate)
    q = .5003270373253953
    den = 1 + k / q + k * k
    highpass = (1 - 2 * z + z * z) / (1 + 2 * (k * k - 1) / den * z + (1 - k / q + k * k) / den * z * z)
    return shelf * highpass


def k_level(audio, rate):
    weighted = np.fft.irfft(np.fft.rfft(audio) * k_response(len(audio), rate), n=len(audio))
    return -.691 + 10 * np.log10(max(float(np.mean(weighted ** 2)), 1e-20))


def interpolated_peak(audio):
    # Fourfold periodic Fourier interpolation; all masters are bandlimited below Nyquist.
    return float(np.max(np.abs(np.fft.irfft(np.fft.rfft(audio), n=len(audio) * 4) * 4)))


def metrics(audio, rate):
    rms = float(np.sqrt(np.mean(audio ** 2)))
    size = min(16384, len(audio))
    frames = np.lib.stride_tricks.sliding_window_view(audio, size)[::size // 2]
    spectrum = np.mean(abs(np.fft.rfft(frames * np.hanning(size))) ** 2, axis=0)
    frequency = np.fft.rfftfreq(size, 1 / rate)
    band = (frequency >= 200) & (frequency <= 3000)
    slope = float(np.polyfit(np.log2(frequency[band]), 10 * np.log10(spectrum[band] + 1e-25), 1)[0])
    step = max(float(np.sqrt(np.mean(np.diff(audio) ** 2))), 1e-12)
    block = rate // 10
    envelope = np.sqrt(np.mean(audio[:len(audio) // block * block].reshape(-1, block) ** 2, axis=1))
    return {
        'seconds': round(len(audio) / rate, 4), 'rate_hz': rate,
        'rms_dbfs': round(20 * np.log10(max(rms, 1e-12)), 3),
        'k_weighted_db_estimate': round(k_level(audio, rate), 3),
        'sample_peak': round(float(max(abs(audio))), 6),
        'interpolated_peak_4x': round(interpolated_peak(audio), 6),
        'dc': round(float(np.mean(audio)), 8),
        'join_step_in_typical_steps': round(float(abs(audio[0] - audio[-1]) / step), 4),
        'spectral_slope_db_oct_200_3000': round(slope, 3),
        'energy_below_40hz_fraction': round(float(spectrum[frequency < 40].sum() / spectrum.sum()), 6),
        'energy_above_8000hz_fraction': round(float(spectrum[frequency >= 8000].sum() / spectrum.sum()), 6),
        'near_silent_100ms_blocks_fraction': round(float(np.mean(envelope < rms * .01)), 5),
        'crest_db': round(20 * np.log10(max(abs(audio)) / max(rms, 1e-12)), 3),
    }


def file_metrics(path):
    audio, rate = read_pcm(path)
    return {**metrics(audio, rate), 'sha256': hashlib.sha256(Path(path).read_bytes()).hexdigest()}
