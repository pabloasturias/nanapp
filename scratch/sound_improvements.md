# Audio Engine Realism Improvements

Based on an analysis of `audioEngine.ts`, here are expert-level improvements to significantly enhance the realism and premium feel of the synthesized audio using the Web Audio API.

## 1. Upgrade from `StereoPannerNode` to `PannerNode` (HRTF)
The current implementation uses a `StereoPannerNode` with a rigid, linear sweep (-0.7 to 0.7 every 3 seconds). This creates a mechanical, "sea-sick" effect.
**Improvement**: Use `PannerNode` with `panningModel = 'HRTF'` for true 3D spatial audio. Instead of a linear sweep, use multiple independent slow-moving LFOs (or Perlin noise) to gently modulate the X and Z coordinates of the sound source, creating an immersive, wrapping soundstage.

## 2. Advanced Noise Generation & Layering
Single noise buffers are often too static.
**Improvement**: 
- **Stereo Noise**: Generate true stereo noise by using a 2-channel `AudioBuffer` where each channel has independently generated noise. This instantly widens the soundstage and prevents phase cancellation.
- **Brown Noise Algorithm**: Improve the leaky integrator for brown noise to prevent DC offset build-up.

## 3. Specific Sound Enhancements

### 🌊 Ocean (Waves)
**Current:** Simple pink noise with a single LFO modulating a lowpass filter.
**Improvement:** Use **Brown Noise** for a deeper body. Apply **Amplitude Modulation (AM)** alongside the filter modulation, using two LFOs running at slightly different rates (e.g., 0.12Hz and 0.08Hz) to create a complex, non-repeating wave cycle that mimics the ebb and flow of a real beach.

### 🌧️ Rain
**Current:** Pink noise base + random sine wave "drops". Sine waves sound like beeps/R2D2, not water drops.
**Improvement:** 
- **Base:** Layer Brown noise (distant thunder/rumble) with Pink noise (mid-range wash).
- **Drops:** Replace oscillators with short bursts of **High-pass filtered White Noise** with sharp exponential decay envelopes. This simulates the broad-spectrum "splat" of a raindrop much better than a sine wave.

### 🦗 Crickets (Night)
**Current:** Randomly triggered sine wave bursts at 4500Hz.
**Improvement:** Real crickets create sound via stridulation (rubbing wings). Create a base oscillator at ~4500Hz, but modulate its volume rapidly with a second oscillator (Amplitude Modulation at ~50Hz). Apply an envelope to this AM synth to create the classic "chirp-chirp" rhythm. Randomize the spatial panning of each chirp.

### 🔥 Fireplace
**Current:** Brown noise rumble + random sine wave crackles.
**Improvement:** Replace the sine wave crackles with **Impulse Responses**. Fill a very short buffer (e.g., 0.01s) with white noise and apply a sharp decay envelope. Trigger these at random intervals with random gain and high-pass filtering to simulate sharp wood crackles.

### 🚂 Train
**Current:** Hardcoded alternating brown noise pulses.
**Improvement:** 
- Add a subtle background rumble layer that is constant.
- Add a low-frequency oscillator (LFO) to modulate the cutoff frequency of the "chug", giving it a doppler-like whoosh.
- Introduce a slight swing/groove to the timing to make it feel mechanical but dynamic.

### 🤫 Shush
**Current:** Bandpass filtered pink noise fading in and out.
**Improvement:** Human breath has a complex spectrum. Layer bandpass-filtered pink noise with heavily low-pass filtered brown noise (for chest resonance). Use a smoother, non-linear envelope that mimics human lung capacity (quick attack, long breathy release).

## 4. Acoustic "Warmth" (Analog Emulation)
**Current:** A simple lowpass filter at 600Hz.
**Improvement:** To simulate high-end analog warmth (like a tube amplifier), layer a low-pass filter with a **Low-Shelf filter** boosting frequencies below 200Hz by 2-3 dB. Add extremely subtle saturation using a `WaveShaperNode` to introduce pleasing even-order harmonics.

## Code Example: Improved Stereo Noise Generation
```typescript
private createStereoNoiseBuffer(type: 'white' | 'pink' | 'brown'): AudioBuffer {
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 8; 
    // 2 Channels for true stereo
    const buffer = this.ctx.createBuffer(2, bufferSize, sampleRate);
    
    for (let channel = 0; channel < 2; channel++) {
        const output = buffer.getChannelData(channel);
        // ... apply noise generation algorithm (white/pink/brown) independently per channel
    }
    return buffer;
}
```
