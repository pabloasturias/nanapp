"""Offline asset preparation. Originals are retained locally; no runtime DSP or downloads.
Requires NumPy and Git. Run from the repository root. Originals come from the fixed
pre-polish commit, so running in another checkout never processes an already polished loop.
"""
from pathlib import Path
import hashlib, json, subprocess, wave
import numpy as np

root=Path(__file__).resolve().parents[1]
source=root/'tmp/audio-originals'; source.mkdir(parents=True,exist_ok=True)
destination=root/'public/sounds'; report=[]

def synthetic(name, count, rate):
    rng=np.random.default_rng(1268+sum(name.encode()))
    t=np.arange(count)/rate
    frequency=np.fft.rfftfreq(count,1/rate)
    spectrum=np.fft.rfft(rng.normal(size=count))
    def noise(low,high):
        shape=np.exp(-(frequency/high)**4)*(1-np.exp(-(frequency/max(low,1))**4));shape[0]=0
        value=np.fft.irfft(spectrum*shape,n=count)
        return value/max(np.std(value),1e-8)
    if name=='fan.wav': return .09*(noise(40,650)+.24*np.sin(2*np.pi*100*t))*(.9+.1*np.cos(2*np.pi*.2*t))
    if name=='hair_dryer.wav': return .09*(noise(450,7000)+.15*np.sin(2*np.pi*180*t))
    if name=='train.wav':
        phase=np.mod(t,.4)
        clicks=np.exp(-((phase-.1)/.014)**2)+.7*np.exp(-((phase-.21)/.014)**2)
        return .06*noise(25,480)+.11*clicks*noise(700,5000)
    if name=='ocean.wav': return .11*noise(80,2100)*(.28+.72*(.5-.5*np.cos(2*np.pi*.1*t)))
    if name=='stream.wav':
        value=.055*noise(700,6500)
        for center,pitch in zip(rng.uniform(0,10,45),rng.uniform(380,1600,45)):
            distance=(t-center+5)%10-5
            value+=.025*np.sin(2*np.pi*pitch*distance)*np.exp(-(distance/.045)**2)
        return value
    if name=='night_crickets.wav':
        pulses=np.maximum(0,np.sin(2*np.pi*3*t))**5
        return .09*np.sin(2*np.pi*4700*t)*pulses*(.6+.4*np.cos(2*np.pi*.2*t))+.006*noise(100,2400)
    return None

for path in sorted(destination.glob('*.wav')):
    original=source/path.name
    if not original.exists():
        result=subprocess.run(['git','show',f'15fcbaf5aeef25d85f410376e36c9c92764122d0:public/sounds/{path.name}'],cwd=root,check=True,capture_output=True)
        original.write_bytes(result.stdout)
    with wave.open(str(original),'rb') as reader:
        parameters=reader.getparams()
        if parameters.sampwidth!=2 or parameters.nchannels!=1: raise ValueError(f'Unsupported PCM: {path.name}')
        audio=np.frombuffer(reader.readframes(reader.getnframes()),dtype='<i2').astype(np.float64)/32768
    old_rms=float(np.sqrt(np.mean(audio**2)))
    replacement=synthetic(path.name,len(audio),parameters.framerate)
    if replacement is not None:audio=replacement
    # Overlap the tail and head; join at the middle of the overlap so the wrap is
    # between consecutive samples, rather than a discontinuity across the whole file.
    overlap=int(parameters.framerate*.12)
    phase=np.linspace(0,np.pi/2,overlap)
    blend=audio[-overlap:]*np.cos(phase)+audio[:overlap]*np.sin(phase)
    half=overlap//2
    audio=np.concatenate([blend[half:],audio[overlap:-overlap],blend[:half]])
    audio-=np.mean(audio)
    rms=float(np.sqrt(np.mean(audio**2)))
    target=10**((-28 if path.name=='night_crickets.wav' else -24)/20)
    gain=min(1,target/max(rms,1e-9),.7/max(float(np.max(np.abs(audio))),1e-9))
    audio*=gain
    pcm=np.round(np.clip(audio,-1,32767/32768)*32768).astype('<i2')
    with wave.open(str(path),'wb') as writer:
        writer.setnchannels(1);writer.setsampwidth(2);writer.setframerate(parameters.framerate);writer.writeframes(pcm.tobytes())
    report.append({'file':path.name,'original_sha256':hashlib.sha256(original.read_bytes()).hexdigest(),'prepared_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'original_rms_dbfs':round(20*np.log10(max(old_rms,1e-9)),2),'prepared_rms_dbfs':round(20*np.log10(max(np.sqrt(np.mean(audio**2)),1e-9)),2),'gain_db':round(20*np.log10(gain),2),'synthetic_variant':replacement is not None,'seconds':len(audio)/parameters.framerate,'peak':float(np.max(np.abs(audio)))})
(root/'scratch/audio-quality-2026-10-17.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(f'Prepared {len(report)} WAV assets. Original sources retained in tmp/audio-originals. No APK generated.')
