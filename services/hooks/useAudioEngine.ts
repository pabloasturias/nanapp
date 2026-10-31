import { hasSafetyAcknowledgment, hasCheckedSafetyNotice } from '../safetyNotice';
import { playbackVolume } from '../volumeCurve';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { NativeStorage } from '../StorageService';
import { AudioEngine } from '../audioEngine';
import { SoundType } from '../../types';
import { useLanguage } from '../LanguageContext';
import { NativeAudio, NativePlaybackState, syncNativeHistory } from '../nativeAudio';

const android = () => Capacitor.getPlatform() === 'android';
const toast = (message: string) => window.dispatchEvent(new CustomEvent('nanapp_toast', { detail: {message} }));

export const useAudioEngine = (initialVolume = 0.5, babyId?: string, soundQueue: readonly string[] = []) => {
    const { t } = useLanguage();
    const engineRef = useRef<AudioEngine | null>(null);
    const request = useRef(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [currentSound, setCurrentSound] = useState<SoundType | null>(null);
    const [nativeState, setNativeState] = useState<NativePlaybackState | null>(null);
    const [volume, setVolume] = useState(Number.isFinite(initialVolume) ? Math.max(0,Math.min(1,initialVolume)) : 0.4);
    const [isMuted, setIsMuted] = useState(false);
    const [isWarmthActive, setIsWarmthActive] = useState(false);
    const [fadeDuration, setFadeDuration] = useState(() => Number(NativeStorage.getItem('dw_fade') ?? '1.5') || 1.5);
    const [heartbeatLayer, setHeartbeatLayer] = useState(false);

    const play = useCallback((sound: SoundType, timerSeconds: number | null = null, chosenVolume?:number) => {
        if (NativeStorage.isErasing()) return false;
        if (!hasSafetyAcknowledgment()) { toast('Lee primero las indicaciones de uso y supervisión.'); return false; }
        const revision = ++request.current;
        const nextVolume=chosenVolume===undefined?volume:Math.max(0,Math.min(1,chosenVolume));
        if(chosenVolume!==undefined)setVolume(nextVolume);
        setCurrentSound(sound); setIsPlaying(true); setIsPaused(false);
        if (!android()) {engineRef.current?.setVolume(isMuted?0:playbackVolume(nextVolume));engineRef.current?.play(sound); return; }
        void NativeAudio.startService({ label: `Nanapp: ${t(sound as any)}`, soundFile: `${sound.toLowerCase()}.wav`,
            volume: isMuted ? 0 : playbackVolume(nextVolume), babyId, timerSeconds, queue:soundQueue }).catch(() => {
                if (revision !== request.current) return;
                setIsPlaying(false); setIsPaused(true);
                toast('No se pudo iniciar la nana. Vuelve a intentarlo.');
            });
    }, [t, volume, isMuted, babyId, soundQueue.join('|')]);
    const pause = useCallback(() => {
        ++request.current;
        setIsPlaying(false); setIsPaused(true);
        if (android()) void NativeAudio.pauseService().catch(() => toast('No se pudo confirmar la pausa. Vuelve a intentarlo.'));
        else engineRef.current?.pause();
    }, []);
    const stop = useCallback((longFade = false) => {
        ++request.current;
        setIsPlaying(false); setIsPaused(false); setCurrentSound(null);
        if (android()) void NativeAudio.stopService().catch(() => toast('No se pudo confirmar la parada. Vuelve a intentarlo.'));
        else engineRef.current?.stopAll(true,longFade);
    }, []);
    const setSleepTimer = useCallback(async (seconds: number | null) => {
        if (android()) await NativeAudio.setTimer({seconds});
    }, []);
    useEffect(()=>{
        const handleStop=()=>stop();
        window.addEventListener('nanapp_stop_audio',handleStop);
        return()=>window.removeEventListener('nanapp_stop_audio',handleStop);
    },[stop]);

    useEffect(() => {
        if (!android()) {
            const engine = new AudioEngine((_sound,fallback)=>{
                setCurrentSound(fallback);setIsPlaying(fallback!==null);setIsPaused(false);
                toast('No se pudo abrir esa nana. Prueba con otra.');
            }); engineRef.current = engine;
            engine.setVolume(playbackVolume(volume)); engine.setFadeTime(fadeDuration);
            return () => {engine.stopAll(false);engineRef.current=null;};
        }
        let mounted = true;
        let listener: {remove(): Promise<void>} | undefined;
        const applyState = (state: NativePlaybackState) => {
            if (!mounted) return;
            if (state.playing && hasCheckedSafetyNotice() && !hasSafetyAcknowledgment()) { void NativeAudio.pauseService().catch(() => {}); setIsPlaying(false); setIsPaused(true); return; }
            setIsPlaying(state.playing); setIsPaused(state.paused);
            if (state.sound && Object.values(SoundType).includes(state.sound)) setCurrentSound(state.sound);
            else setCurrentSound(null);
            setNativeState({...state});
        };
        const refresh = () => {
            const revision = request.current;
            void NativeAudio.getState().then(state=>{if(revision===request.current)applyState(state);}).catch(() => {});
            void syncNativeHistory().catch(() => toast('No se ha podido actualizar el historial de nanas. Los registros pendientes se conservan.'));
        };
        void NativeAudio.addListener('notificationAction', state => {
            applyState(state);
            void syncNativeHistory().catch(() => {});
        }).then(handle => {if (mounted) listener=handle;else void handle.remove();}).catch(() => toast('No se pudieron conectar los controles de audio. Vuelve a abrir Nanapp.'));
        const onVisible = () => {if (!document.hidden) refresh();};
        document.addEventListener('visibilitychange',onVisible);
        const interval = setInterval(() => {if (!document.hidden) refresh();},15000);
        refresh();
        return () => {mounted=false;void listener?.remove();clearInterval(interval);document.removeEventListener('visibilitychange',onVisible);};
    }, []);

    useEffect(() => {
        if (android()) void NativeAudio.setQueue({sounds:[...soundQueue]}).catch(() => {});
    }, [soundQueue.join('|')]);
    useEffect(() => {
        if (android()) void NativeAudio.setBaby({babyId:babyId ?? null}).catch(() => toast('No se pudo cambiar el perfil de estas nanas.'));
    }, [babyId]);
    useEffect(() => {
        engineRef.current?.setVolume(isMuted ? 0 : playbackVolume(volume));
        if (android()) void NativeAudio.setVolume({volume:isMuted ? 0 : playbackVolume(volume)}).catch(() => {});
        NativeStorage.setItem('dw_volume',String(volume));
    }, [volume,isMuted]);
    useEffect(() => {if(currentSound)NativeStorage.setItem('dw_sound',currentSound);},[currentSound]);
    const changeFade = useCallback((seconds:number) => {
        setFadeDuration(seconds);engineRef.current?.setFadeTime(seconds);NativeStorage.setItem('dw_fade',String(seconds));
    },[]);
    const toggleWarmth = useCallback(()=>setIsWarmthActive(false),[]);
    const toggleHeartbeat = useCallback(()=>setHeartbeatLayer(previous=>{engineRef.current?.toggleHeartbeatLayer(!previous);return !previous;}),[]);
    const toggleMute = useCallback(()=>setIsMuted(previous=>!previous),[]);
    return {engine:engineRef.current,currentSound,isPlaying,isPaused,nativeState,volume,isMuted,isWarmthActive,fadeDuration,heartbeatLayer,
        play,pause,stop,setVolume,toggleMute,toggleWarmth,changeFade,toggleHeartbeat,setSleepTimer};
};
