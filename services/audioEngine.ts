import { Howl } from 'howler';
import { SoundType } from '../types';

export class AudioEngine {
  private activeHowl: Howl | null = null;
  private currentSound: SoundType | null = null;
  private currentVolume: number = 0.5;
  private isMuted: boolean = false;
  private fadeTime: number = 1.5;
  private isWarmthActive: boolean = false; // Warmth is kept in state but not actively filtering in HTML5 mode
  private heartbeatHowl: Howl | null = null;
  private isHeartbeatLayerActive: boolean = false;

  constructor() {}

  public init() {
    // Howler auto-initializes AudioContext on user interaction if needed,
    // but we use HTML5 Audio mostly, which doesn't strictly need a resumed AudioContext
  }

  public setVolume(val: number) {
    this.currentVolume = val;
    this.updateVolume();
  }

  private updateVolume() {
    const vol = this.isMuted ? 0 : this.currentVolume;
    if (this.activeHowl) {
        this.activeHowl.volume(vol);
    }
    if (this.heartbeatHowl) {
        this.heartbeatHowl.volume(vol * 0.8);
    }
  }

  public toggleMute(muted: boolean) {
    this.isMuted = muted;
    this.updateVolume();
  }

  public setWarmth(active: boolean) {
    this.isWarmthActive = active;
    // With static MP3s/WAVs and html5: true, Web Audio API filters are not easily applied without breaking mobile playback efficiency.
    // We bypass the warmth filter to prioritize CPU performance.
  }

  public setFadeTime(seconds: number) {
    this.fadeTime = Math.max(0.1, seconds);
  }

  public toggleHeartbeatLayer(active: boolean) {
    this.isHeartbeatLayerActive = active;
    if (active) {
      if (!this.heartbeatHowl) {
          this.heartbeatHowl = new Howl({
              src: ['/sounds/heartbeat.wav'],
              loop: true,
              volume: 0,
              html5: true, 
          });
      }
      if (!this.heartbeatHowl.playing()) {
          this.heartbeatHowl.play();
          this.heartbeatHowl.fade(0, (this.isMuted ? 0 : this.currentVolume) * 0.8, this.fadeTime * 1000);
      }
    } else {
      if (this.heartbeatHowl) {
          this.heartbeatHowl.fade(this.heartbeatHowl.volume(), 0, this.fadeTime * 1000);
          setTimeout(() => {
              if (this.heartbeatHowl) {
                  this.heartbeatHowl.stop();
                  this.heartbeatHowl.unload();
                  this.heartbeatHowl = null;
              }
          }, this.fadeTime * 1000);
      }
    }
  }

  public stopAll(fadeOut = true, longFade = false) {
    const duration = longFade ? 10000 : this.fadeTime * 1000;
    
    if (fadeOut && this.activeHowl) {
        const h = this.activeHowl;
        h.fade(h.volume(), 0, duration);
        setTimeout(() => {
            h.stop();
            h.unload();
        }, duration);
    } else if (this.activeHowl) {
        this.activeHowl.stop();
        this.activeHowl.unload();
    }
    
    if (fadeOut && this.heartbeatHowl) {
        const hb = this.heartbeatHowl;
        hb.fade(hb.volume(), 0, duration);
        setTimeout(() => {
            hb.stop();
            hb.unload();
        }, duration);
    } else if (this.heartbeatHowl) {
        this.heartbeatHowl.stop();
        this.heartbeatHowl.unload();
    }

    this.activeHowl = null;
    this.heartbeatHowl = null;
    
    if (!fadeOut) {
        this.currentSound = null;
    }
  }

  public play(sound: SoundType) {
    if (this.currentSound === sound && this.activeHowl?.playing()) return;
    
    if (this.activeHowl) {
        this.stopAll(true, false); // Stop current with crossfade
    }
    
    this.currentSound = sound;
    
    const filename = sound.toLowerCase() + '.wav';
    
    this.activeHowl = new Howl({
        src: [`/sounds/${filename}`],
        loop: true,
        volume: 0,
        html5: true, // Use HTML5 Audio node (much lower CPU overhead)
    });
    
    this.activeHowl.play();
    this.activeHowl.fade(0, this.isMuted ? 0 : this.currentVolume, this.fadeTime * 1000);
    
    if (this.isHeartbeatLayerActive && !this.heartbeatHowl) {
        this.toggleHeartbeatLayer(true);
    }
  }
}