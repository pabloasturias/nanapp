import { selectedVoice,voiceDataUrl,VOICE_LIBRARY_KEY,type VoiceRecording } from '../voiceLibrary';
import { NativeVoice } from '../voiceRecorder';
import { hasSafetyAcknowledgment,hasCheckedSafetyNotice } from '../safetyNotice';
import { playbackVolume,volumePosition } from '../volumeCurve';
import { createConfirmedOutput } from '../confirmedOutput';
import { useState,useEffect,useRef,useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { NativeStorage } from '../StorageService';
import { AudioEngine } from '../audioEngine';
import { SoundType } from '../../types';
import { useLanguage } from '../LanguageContext';
import { NativeAudio,NativePlaybackState,syncNativeHistory } from '../nativeAudio';

const android = () => Capacitor.getPlatform() === 'android';
const toast = (message: string) => window.dispatchEvent(new CustomEvent('nanapp_toast', { detail: {message} }));

export const useAudioEngine = (initialVolume = 0.5, babyId?: string, soundQueue: readonly string[] = []) => {
    const { t } = useLanguage();
    const engineRef = useRef<AudioEngine | null>(null);
    const request = useRef(0);
    const chosenVoice = useRef<VoiceRecording|null>(null),playingVoice=useRef<VoiceRecording|null>(null);
    const [voiceName,setVoiceName]=useState('');
    const [isPlaying, setIsPlaying] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [currentSound, setCurrentSound] = useState<SoundType | null>(null);
    const [nativeState, setNativeState] = useState<NativePlaybackState | null>(null);
    const [volume, setConfirmedVolume] = useState(Number.isFinite(initialVolume) ? Math.max(0,Math.min(1,initialVolume)) : 0.4);
    const [isMuted, setConfirmedMuted] = useState(false);
    const [fadeDuration, setFadeDuration] = useState(() => Number(NativeStorage.getItem('dw_fade') ?? '1.5') || 1.5);
    const [heartbeatLayer, setHeartbeatLayer] = useState(false);
    const [volumePending,setVolumePending]=useState(false),[volumeError,setVolumeError]=useState('');
    const output=useRef<ReturnType<typeof createConfirmedOutput>|null>(null);
    if(!output.current)output.current=createConfirmedOutput({volume,muted:false},level=>{
        if(android())return NativeAudio.setVolume({volume:level.muted?0:playbackVolume(level.volume)});
        engineRef.current?.setVolume(level.muted?0:playbackVolume(level.volume));
    },level=>{setConfirmedVolume(level.volume);setConfirmedMuted(level.muted);if(!NativeStorage.isErasing())NativeStorage.setItem('dw_volume',String(level.volume));},setVolumePending,message=>{setVolumeError(message);if(message)toast(message);});
    const setVolume=useCallback((value:number)=>output.current!.request({...output.current!.desired(),volume:value}),[]);
    const toggleMute=useCallback(()=>output.current!.request({...output.current!.desired(),muted:!output.current!.desired().muted}),[]);


    const play = useCallback((sound: SoundType, timerSeconds: number | null = null, chosenVolume?:number,voice?:VoiceRecording) => {
        if (NativeStorage.isErasing()) return false;
        if (!hasSafetyAcknowledgment()) { toast('Lee primero las indicaciones de uso y supervisión.'); return false; }
        if(sound===SoundType.PARENT_VOICE){try{const clip=voice??chosenVoice.current??selectedVoice(NativeStorage.getItem(VOICE_LIBRARY_KEY));if(!clip)throw new Error('Graba o elige una voz antes de escucharla.');chosenVoice.current=clip;setVoiceName(clip.name);}catch(error){toast(error instanceof Error?error.message:'No se pudo leer tu voz.');return false;}}
        if(sound!==SoundType.PARENT_VOICE)chosenVoice.current=null;
        const revision = ++request.current;
        const nextVolume=chosenVolume===undefined?volume:Math.max(0,Math.min(1,chosenVolume));
        if(chosenVolume!==undefined)setVolume(nextVolume);
        setCurrentSound(sound); setIsPlaying(true); setIsPaused(false);
        if (!android()) {engineRef.current?.setVolume(isMuted?0:playbackVolume(nextVolume));engineRef.current?.play(sound,sound===SoundType.PARENT_VOICE&&chosenVoice.current?voiceDataUrl(chosenVoice.current):undefined); return true; }
        const begin=async()=>{
            const clip=sound===SoundType.PARENT_VOICE?chosenVoice.current:null;
            if(clip){const state=await NativeAudio.getState();if(revision!==request.current)return;if(state.sound!==SoundType.PARENT_VOICE||state.voiceId!==clip.id){await NativeAudio.stopService();if(revision!==request.current)return;await NativeVoice.preparePlayback(clip);}}
            if(revision!==request.current||NativeStorage.isErasing()||!hasSafetyAcknowledgment())return;
            await NativeAudio.startService({label:clip?.name??`Nanapp: ${t(sound as any)}`,soundFile:`${sound.toLowerCase()}.wav`,volume:isMuted?0:playbackVolume(nextVolume),babyId,timerSeconds,queue:soundQueue,voiceId:clip?.id});
        };
        void begin().catch(()=>{if(revision!==request.current)return;setIsPlaying(false);setIsPaused(true);toast('No se pudo iniciar la nana. Vuelve a intentarlo.');});
        return true;
    }, [t, volume, isMuted, babyId, soundQueue.join('|')]);
    const pause = useCallback(() => {
        ++request.current;
        setIsPlaying(false); setIsPaused(true);
        if (android()) void NativeAudio.pauseService().catch(() => toast('No se pudo confirmar la pausa. Vuelve a intentarlo.'));
        else engineRef.current?.pause();
    }, []);
    const stop = useCallback((longFade = false,immediate=false) => {
        ++request.current;
        chosenVoice.current=null;playingVoice.current=null;
        setIsPlaying(false); setIsPaused(false); setCurrentSound(null);setVoiceName('');
        if (android()) void NativeAudio.stopService().catch(() => toast('No se pudo confirmar la parada. Vuelve a intentarlo.'));
        else engineRef.current?.stopAll(!immediate,longFade);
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
                if(fallback===SoundType.PARENT_VOICE&&playingVoice.current){chosenVoice.current=playingVoice.current;setVoiceName(playingVoice.current.name);}
                setCurrentSound(fallback);setIsPlaying(fallback!==null);setIsPaused(false);
                toast('No se pudo abrir esa nana. Prueba con otra.');
            },(sound,source)=>{const voice=chosenVoice.current;if(sound===SoundType.PARENT_VOICE&&voice&&source===voiceDataUrl(voice)){playingVoice.current=voice;setVoiceName(voice.name);}}); engineRef.current = engine;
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
            if(state.voiceName)setVoiceName(state.voiceName);
            setNativeState({...state});
            if(state.sound&&Number.isFinite(state.volume)&&!output.current!.pending()){
                const previous=output.current!.confirmed(),muted=previous.muted&&state.volume===0;
                output.current!.sync({volume:muted?previous.volume:volumePosition(state.volume!),muted});
            }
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
    useEffect(() => {if(currentSound)NativeStorage.setItem('dw_sound',currentSound);},[currentSound]);
    const changeFade = useCallback((seconds:number) => {
        setFadeDuration(seconds);engineRef.current?.setFadeTime(seconds);NativeStorage.setItem('dw_fade',String(seconds));
    },[]);
    const toggleHeartbeat = useCallback(()=>setHeartbeatLayer(previous=>{engineRef.current?.toggleHeartbeatLayer(!previous);return !previous;}),[]);
    return {engine:engineRef.current,currentSound,voiceName,isPlaying,isPaused,nativeState,volume,isMuted,fadeDuration,heartbeatLayer,
        play,pause,stop,setVolume,toggleMute,volumePending,volumeError,changeFade,toggleHeartbeat,setSleepTimer};
};
