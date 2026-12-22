import { Howl } from 'howler';
import { SoundType } from '../types';

/** Preview engine only. Android playback remains in the foreground media service. */
export class AudioEngine {
  private activeHowl: Howl | null = null;
  private pendingHowl: Howl | null = null;
  private currentSound: SoundType | null = null;
  private currentSource: string | undefined;
  private currentVolume = 0.5;
  private isMuted = false;
  private fadeTime = 1.5;
  private revision = 0;
  private heartbeatHowl: Howl | null = null;
  private heartbeatEnabled = false;
  private retiring = new Map<Howl, { timer: ReturnType<typeof setTimeout>; deadline: number }>();

  constructor(private onError?: (sound: SoundType, fallback: SoundType | null) => void,private onStarted?:(sound:SoundType,source?:string)=>void) {}
  public init() {}
  public setWarmth(_active: boolean) {}

  private get volume() { return this.isMuted ? 0 : this.currentVolume; }

  public setVolume(value: number) {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(1, value));
    if (next === this.currentVolume) return;
    this.currentVolume = next;
    this.updateVolume();
  }

  public toggleMute(muted: boolean) { this.isMuted = muted; this.updateVolume(); }

  private updateVolume() {
    if (this.activeHowl?.playing()) this.activeHowl.fade(this.activeHowl.volume(), this.volume, 120);
    if (this.heartbeatHowl?.playing()) this.heartbeatHowl.fade(this.heartbeatHowl.volume(), this.volume * .22, 120);
    // Lowering volume or muting also reaches tails that are still fading out.
    for (const [howl, state] of this.retiring) if (howl.volume() > this.volume) {
      howl.volume(this.volume);
      howl.fade(this.volume, 0, Math.max(1, state.deadline - Date.now()));
    }
  }

  public setFadeTime(seconds: number) {
    if (Number.isFinite(seconds)) this.fadeTime = Math.max(.1, Math.min(5, seconds));
  }

  private release(howl: Howl) {
    const retired = this.retiring.get(howl);
    if (retired) clearTimeout(retired.timer);
    this.retiring.delete(howl);
    howl.off(); howl.stop(); howl.unload();
  }

  private retire(howl: Howl, milliseconds: number) {
    const previous = this.retiring.get(howl);
    if (previous && previous.deadline <= Date.now() + milliseconds) return;
    if (previous) clearTimeout(previous.timer);
    howl.fade(howl.volume(), 0, milliseconds);
    this.retiring.set(howl, { deadline: Date.now() + milliseconds, timer: setTimeout(() => this.release(howl), milliseconds) });
  }

  private cancelPending() {
    if (this.pendingHowl) this.release(this.pendingHowl);
    this.pendingHowl = null;
  }

  public toggleHeartbeatLayer(enabled: boolean) {
    this.heartbeatEnabled = enabled;
    if (!enabled) {
      if (this.heartbeatHowl) this.retire(this.heartbeatHowl, this.fadeTime * 1000);
      this.heartbeatHowl = null;
      return;
    }
    if (!this.activeHowl?.playing() || this.currentSound === SoundType.HEARTBEAT || this.heartbeatHowl) return;
    const layer = new Howl({ src: ['/sounds/heartbeat.wav'], loop: true, volume: 0, html5: false });
    this.heartbeatHowl = layer;
    layer.once('play', () => { if (this.heartbeatHowl === layer) layer.fade(0, this.volume * .22, this.fadeTime * 1000); });
    const failed = () => { if (this.heartbeatHowl === layer) this.heartbeatHowl = null; this.release(layer); };
    layer.once('loaderror', failed); layer.once('playerror', failed);
    layer.play();
  }

  public pause() {
    ++this.revision; this.cancelPending();
    this.activeHowl?.pause(); this.heartbeatHowl?.pause();
    for (const howl of [...this.retiring.keys()]) this.release(howl);
  }

  public stopAll(fadeOut = true, longFade = false) {
    ++this.revision; this.cancelPending();
    const milliseconds = longFade ? 10000 : this.fadeTime * 1000;
    for (const howl of [this.activeHowl, this.heartbeatHowl]) if (howl) {
      if (fadeOut && howl.playing()) this.retire(howl, milliseconds); else this.release(howl);
    }
    this.activeHowl = null; this.heartbeatHowl = null; this.currentSound = null;
    if (!fadeOut) for (const howl of [...this.retiring.keys()]) this.release(howl);
  }

  public play(sound: SoundType, source?:string) {
    const revision = ++this.revision;
    this.cancelPending();
    if (this.currentSound === sound && this.currentSource === source && this.activeHowl) {
      if (this.activeHowl.playing()) return;
      const resumed = this.activeHowl;
      resumed.volume(0);
      resumed.once('play', () => { if (revision === this.revision) {resumed.fade(0, this.volume, this.fadeTime * 1000);this.onStarted?.(sound,source);} });
      resumed.once('playerror', () => { if (revision === this.revision) this.onError?.(sound, null); });
      resumed.play();
      if (this.heartbeatHowl) { this.heartbeatHowl.volume(0); this.heartbeatHowl.play(); this.heartbeatHowl.fade(0, this.volume * .22, this.fadeTime * 1000); }
      else if (this.heartbeatEnabled) this.toggleHeartbeatLayer(true);
      return;
    }
    const next = new Howl({ src: [source ?? `/sounds/${sound.toLowerCase()}.wav`], loop: true, volume: 0, html5: false });
    this.pendingHowl = next;
    const fail = () => {
      if (revision !== this.revision || this.pendingHowl !== next) return;
      this.pendingHowl = null; this.release(next);
      this.onError?.(sound, this.activeHowl?.playing() ? this.currentSound : null);
    };
    next.once('loaderror', fail); next.once('playerror', fail);
    next.once('play', () => {
      if (revision !== this.revision || this.pendingHowl !== next) { this.release(next); return; }
      const previous = this.activeHowl;
      this.pendingHowl = null; this.activeHowl = next; this.currentSound = sound; this.currentSource = source;
      this.onStarted?.(sound,source);
      // Wait for the incoming track to start before releasing the outgoing one.
      if (previous) this.retire(previous, this.fadeTime * 1000);
      for (const howl of this.retiring.keys()) this.retire(howl, this.fadeTime * 1000);
      next.fade(0, this.volume, this.fadeTime * 1000);
      if (sound === SoundType.HEARTBEAT && this.heartbeatHowl) { this.retire(this.heartbeatHowl, this.fadeTime * 1000); this.heartbeatHowl = null; }
      else if (this.heartbeatEnabled) this.toggleHeartbeatLayer(true);
    });
    next.play();
  }
}
