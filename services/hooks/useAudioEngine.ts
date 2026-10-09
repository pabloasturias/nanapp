import { NativeStorage } from '../StorageService';
import { useState, useEffect, useRef, useCallback } from 'react';
import { AudioEngine } from '../audioEngine';
import { SoundType } from '../../types';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { SOUNDS } from '../../constants';
import { registerPlugin, Capacitor } from '@capacitor/core';
import { useLanguage } from '../LanguageContext';

// Definimos la interfaz para nuestro plugin nativo personalizado
interface NativeAudioServicePlugin {
  startService(options: { label: string, soundFile: string, volume: number }): Promise<void>;
  stopService(): Promise<void>;
  setVolume(options: { volume: number }): Promise<void>;
  addListener(eventName: 'notificationAction', listenerFunc: (data: { action: string }) => void): Promise<any>;
}

const NativeAudioService = registerPlugin<NativeAudioServicePlugin>('NativeAudioService');

export const useAudioEngine = (initialVolume: number = 0.5) => {
  const { t } = useLanguage();
  const engineRef = useRef<AudioEngine | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentSound, setCurrentSound] = useState<SoundType | null>(null);
  const currentSoundRef = useRef<SoundType | null>(null);
  const [volume, setVolume] = useState(initialVolume);
  const [isMuted, setIsMuted] = useState(false);
  const [isWarmthActive, setIsWarmthActive] = useState(false);
  const [fadeDuration, setFadeDuration] = useState(1.5);
  const [heartbeatLayer, setHeartbeatLayer] = useState(() =>
    (NativeStorage.getItem('dw_hb_layer') ?? NativeStorage.getItem('nanapp_hb_layer')) === 'true');

  // Sincronizar el ref con el estado para que el listener siempre tenga el valor actual
  useEffect(() => {
    currentSoundRef.current = currentSound;
  }, [currentSound]);

  const updateForegroundService = useCallback(async (active: boolean, soundLabel?: string, soundFile?: string) => {
    if (Capacitor.getPlatform() !== 'android') return;
    
    try {
      if (active) {
        await NativeAudioService.startService({
          label: soundLabel ? `Nanapp: ${soundLabel}` : 'Nanapp: Sonido activo',
          soundFile: soundFile || 'white_noise.wav',
          volume: isMuted ? 0 : volume
        });
      } else {
        await NativeAudioService.stopService();
      }
    } catch (e: any) {
      console.error('NativeAudioService error', e);
    }
  }, [volume, isMuted]);

  const play = useCallback((sound: SoundType) => {
    if (!engineRef.current) return;
    
    if (currentSoundRef.current === sound && isPaused) {
        setIsPaused(false);
    } 
    
    setCurrentSound(sound);
    setIsPlaying(true);
    setIsPaused(false);
    if (Capacitor.getPlatform() !== 'android') {
        engineRef.current.play(sound);
    }
    try { KeepAwake.keepAwake(); } catch(e){}

    const soundLabel = t(sound as any) || sound;
    const soundFile = sound.toLowerCase() + '.wav';
    updateForegroundService(true, soundLabel, soundFile);
  }, [t, updateForegroundService]);

  const pause = useCallback((fromNotification = false) => {
    if (Capacitor.getPlatform() !== 'android') {
        engineRef.current?.stopAll(true);
    }
    setIsPlaying(false);
    setIsPaused(true);
    try { KeepAwake.allowSleep(); } catch(e){}
    if (!fromNotification) {
      updateForegroundService(false);
    }
  }, [updateForegroundService]);

  const stop = useCallback((longFade = false, fromNotification = false) => {
    if (Capacitor.getPlatform() !== 'android') {
        engineRef.current?.stopAll(true, longFade);
    }
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentSound(null);
    try { KeepAwake.allowSleep(); } catch(e){}
    if (!fromNotification) {
      updateForegroundService(false);
    }
  }, [updateForegroundService]);

  useEffect(() => {
    engineRef.current = new AudioEngine();
    engineRef.current.setVolume(volume);

    // Escuchamos los botones de la notificación nativa una sola vez
    if (Capacitor.isNativePlatform()) {
        NativeAudioService.addListener('notificationAction', (data) => {
            console.log("Action from notification:", data.action);
            if (data.action.includes('ACTION_PAUSE')) {
                pause(true);
            } else if (data.action.includes('ACTION_PLAY')) {
                const soundToPlay = currentSoundRef.current || SoundType.WHITE_NOISE;
                play(soundToPlay);
            } else if (data.action.includes('ACTION_STOP')) {
                stop(false, true);
            }
        });
    }

    return () => {
      engineRef.current?.stopAll(false);
    };
  }, []); // Sin dependencias para que el motor sea persistente

  useEffect(() => {
    if (engineRef.current) {
        engineRef.current.setVolume(volume);
    }
    if (Capacitor.getPlatform() === 'android') {
        NativeAudioService.setVolume({ volume: isMuted ? 0 : volume }).catch(() => {});
    }
  }, [volume, isMuted]);

  // Persist settings
  useEffect(() => { NativeStorage.setItem('dw_volume', volume.toString()); }, [volume]);
  useEffect(() => { if (currentSound) NativeStorage.setItem('dw_sound', currentSound); }, [currentSound]);
  useEffect(() => { NativeStorage.setItem('dw_warmth', isWarmthActive.toString()); }, [isWarmthActive]);
  useEffect(() => { NativeStorage.setItem('dw_fade', fadeDuration.toString()); }, [fadeDuration]);
  useEffect(() => { NativeStorage.setItem('dw_hb_layer', heartbeatLayer.toString()); }, [heartbeatLayer]);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
        const newVal = !prev;
        engineRef.current?.toggleMute(newVal);
        return newVal;
    });
  }, []);

  const toggleWarmth = useCallback(() => {
    setIsWarmthActive(prev => {
        const newVal = !prev;
        engineRef.current?.setWarmth(newVal);
        return newVal;
    });
  }, []);

  const changeFade = useCallback((val: number) => {
    setFadeDuration(val);
    engineRef.current?.setFadeTime(val);
  }, []);
  
  const toggleHeartbeat = useCallback(() => {
      setHeartbeatLayer(prev => {
          const newVal = !prev;
          engineRef.current?.toggleHeartbeatLayer(newVal);
          return newVal;
      });
  }, []);

  // Initialize from storage
  useEffect(() => {
     const savedWarmth = NativeStorage.getItem('dw_warmth') === 'true';
     const savedFade = parseFloat(NativeStorage.getItem('dw_fade') || '1.5');
     const savedHb = (NativeStorage.getItem('dw_hb_layer') ?? NativeStorage.getItem('nanapp_hb_layer')) === 'true';
     
     setIsWarmthActive(savedWarmth);
     setFadeDuration(savedFade);
     setHeartbeatLayer(savedHb);
     
     engineRef.current?.setWarmth(savedWarmth);
     engineRef.current?.setFadeTime(savedFade);
     engineRef.current?.toggleHeartbeatLayer(savedHb);
  }, []);

  return {
    engine: engineRef.current,
    currentSound,
    isPlaying,
    isPaused,
    volume,
    isMuted,
    isWarmthActive,
    fadeDuration,
    heartbeatLayer,
    play,
    pause,
    stop,
    setVolume,
    toggleMute,
    toggleWarmth,
    changeFade,
    toggleHeartbeat
  };
};
