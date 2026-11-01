import { readingSize } from './components/ReadingSettings';
import { YourDataModal } from './components/YourDataModal';
import { BackupReminder } from './components/BackupReminder';
import React, { useState, useEffect, useCallback } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { SoundButton } from './components/SoundButton';
import { ManageSoundsModal } from './components/ManageSoundsModal';
import { Controls } from './components/Controls';
import { Visualizer } from './components/Visualizer';
import { DiscoverView } from './components/DiscoverView';
import { StoryView } from './components/StoryView';
import { SettingsModal } from './components/SettingsModal';
import { StatsView } from './components/StatsView';
import { ToolsView } from './components/ToolsView';
import { AcademyView } from './components/AcademyView';
import { WhyItWorksModal } from './components/WhyItWorksModal';
import { QuickInfoModal } from './components/QuickInfoModal';
import { SupportModal } from './components/SupportModal';
import { SafetyNoticeModal } from './components/SafetyNoticeModal';
import { acknowledgeSafetyNotice, loadSafetyAcknowledgment } from './services/safetyNotice';
import { LegalModal } from './components/LegalModal';
import { Toast } from './components/Toast';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { StatusBar, Style } from '@capacitor/status-bar';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { App as CapacitorApp } from '@capacitor/app';
import { SplashScreen as NativeSplashScreen } from '@capacitor/splash-screen';
import { Capacitor } from '@capacitor/core';
import { SOUNDS } from './constants';
import { SoundType } from './types';
import { HelpCircle, SlidersHorizontal, ShieldCheck, Heart } from 'lucide-react';
import { LanguageProvider, useLanguage } from './services/LanguageContext';
import { useAudioEngine } from './services/hooks/useAudioEngine';
import { useTimer } from './services/hooks/useTimer';
import { useStatistics } from './services/hooks/useStatistics';
import { useSoundPreferences } from './services/hooks/useSoundPreferences';
import { NativeStorage } from './services/StorageService';
import { preferredSound, adjacentSound } from './services/playbackChoice';
import { CompactPlayer } from './components/CompactPlayer';
import { PlaybackContext } from './services/PlaybackContext';
import { presetKey, readListeningPreset } from './services/listeningPreset';
import { useBaby } from './services/BabyContext';
import { KeepsakeModal } from './components/KeepsakeModal';

const AppContent: React.FC = () => {
    const { t } = useLanguage();
    const { activeBaby, babies, setActiveBabyId } = useBaby();
    const [toastMessage, setToastMessage] = useState('');
    const [showToast, setShowToast] = useState(false);

    const showNotification = (msg: string) => {
        setToastMessage(msg);
        setShowToast(true);
    };

    useEffect(() => {
        const onStorageError = () => showNotification('No se han podido guardar todos los datos. Mantén la app abierta y vuelve a intentarlo.');
        const onToast = (event: Event) => showNotification((event as CustomEvent<{message: string}>).detail.message);
        window.addEventListener('nanapp_storage_error', onStorageError);
        window.addEventListener('nanapp_toast', onToast);
        return () => {
            window.removeEventListener('nanapp_storage_error', onStorageError);
            window.removeEventListener('nanapp_toast', onToast);
        };
    }, []);

    useEffect(()=>{const apply=()=>{document.documentElement.dataset.textSize=readingSize(NativeStorage.getItem('nanapp_text_size'));};apply();window.addEventListener('nanapp_reading_changed',apply);return()=>window.removeEventListener('nanapp_reading_changed',apply);},[]);

    // Native Capacitor Setup
    useEffect(() => {
        const setupNative = async () => {
            if (Capacitor.isNativePlatform()) {
                try {
                    await NativeSplashScreen.hide();
                    await ScreenOrientation.lock({ orientation: 'portrait' });
                    await StatusBar.setStyle({ style: Style.Dark });

                } catch (err) {
                    console.error('Native setup error:', err);
                }
            }
        };
        setupNative();
    }, []);

    const [safetyStatus, setSafetyStatus] = useState<'checking' | 'needed' | 'ready'>('checking');
    const safetyReady = safetyStatus === 'ready';
    useEffect(() => { let mounted = true; void loadSafetyAcknowledgment().then(ok => { if (mounted) setSafetyStatus(ok ? 'ready' : 'needed'); }); return () => { mounted = false; }; }, []);

    // Custom Hooks
    const { activeSoundIds, toggleSoundVisibility, reorderSounds, preferencesUnavailable } = useSoundPreferences();
    const audio = useAudioEngine(parseFloat(NativeStorage.getItem('dw_volume') || '0.2'), activeBaby?.id, activeSoundIds);
    const timer = useTimer(parseInt(NativeStorage.getItem('dw_duration') || '15', 10));
    const { logSession } = useStatistics();
    const [presetRevision,refreshPreset]=useState(0);
    let listeningPreset:ReturnType<typeof readListeningPreset>=null;
    try{listeningPreset=activeBaby?readListeningPreset(NativeStorage.getItem(presetKey(activeBaby.id))):null;}catch{}
    const selectedSound = SOUNDS.find(sound => sound.id === (audio.currentSound ?? listeningPreset?.sound ?? preferredSound(NativeStorage.getItem('dw_sound'),activeSoundIds))) ?? SOUNDS[0];
    useEffect(()=>{if(audio.currentSound||Capacitor.getPlatform()==='android'&&!audio.nativeState)return;if(listeningPreset){audio.setVolume(listeningPreset.volume);timer.applyPreset(listeningPreset.minutes,false);}},[activeBaby?.id,presetRevision,audio.currentSound,audio.nativeState!==null]);



    const [activeTab, setActiveTab] = useState<'audio' | 'tools' | 'academy' | 'discover' | 'story' | 'stats'>(() => {
        return window.history.state?.tab || 'audio';
    });

    const handlePause = useCallback(() => {
        audio.pause();
        timer.stop();
    }, [audio.pause, timer.stop]);

    useEffect(() => {
        if (safetyStatus === 'needed' && audio.isPlaying) handlePause();
    }, [safetyStatus, audio.isPlaying, handlePause]);

    const handleStop = useCallback((longFade = false) => {
        audio.stop(longFade);
        timer.stop();
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
    }, [audio.stop, timer.stop]);

    const handleSoundSelect = useCallback((soundId: SoundType) => {
        if (!safetyReady || NativeStorage.isErasing()) return;
        if (audio.currentSound === soundId && audio.isPlaying) {
            handlePause();
        } else if (audio.currentSound === soundId && audio.isPaused) {
            audio.play(soundId, timer.isActive ? timer.remaining ?? timer.duration * 60 : null);
            timer.start(false);
        } else {
            audio.play(soundId, timer.isActive ? timer.duration * 60 : null);
            timer.start(true);
        }
    }, [safetyReady, audio.currentSound, audio.isPlaying, audio.isPaused, audio.play, timer.start, timer.isActive, timer.remaining, timer.duration, handlePause]);

    const handlePlay = useCallback(() => {
        if (!safetyReady || NativeStorage.isErasing()) return;
        if (audio.currentSound) {
            audio.play(audio.currentSound, timer.isActive ? timer.remaining ?? timer.duration * 60 : null);
            timer.start(false);
        } else {
            // The profile preset prepares the controls; honor any adjustments made since.
            handleSoundSelect(selectedSound.id);
        }
    }, [safetyReady, audio.currentSound, audio.play, timer.start, timer.isActive, timer.remaining, timer.duration, handleSoundSelect,selectedSound.id]);

    const handleNextSound = useCallback(() => {
        if (!audio.currentSound) return;
        const next=adjacentSound(audio.currentSound,activeSoundIds,1);
        if(next!==audio.currentSound)handleSoundSelect(next);
    }, [audio.currentSound, handleSoundSelect,activeSoundIds]);

    const handlePrevSound = useCallback(() => {
        if (!audio.currentSound) return;
        const previous=adjacentSound(audio.currentSound,activeSoundIds,-1);
        if(previous!==audio.currentSound)handleSoundSelect(previous);
    }, [audio.currentSound, handleSoundSelect,activeSoundIds]);

    const [showData, setShowData] = useState(()=>window.history.state?.modal === 'data');
    const [showSettings, setShowSettings] = useState(false);
    const [showManageSounds, setShowManageSounds] = useState(false);
    const [showWhyModal, setShowWhyModal] = useState(false);
    const [showSupportModal, setShowSupportModal] = useState(false);
    const [showLegalModal, setShowLegalModal] = useState(false);
    const [showKeepsake, setShowKeepsake] = useState(false);
    const [quickInfoType, setQuickInfoType] = useState<'colic' | 'arsenic' | null>(null);

    const [isPageVisible, setIsPageVisible] = useState(true);
    const [isOffline, setIsOffline] = useState(!navigator.onLine);

    useEffect(() => {
        const handlePopState = (event: PopStateEvent) => {
            const state = event.state || {};
            if (state.tab) setActiveTab(state.tab);
            else setActiveTab('audio');
            setShowSettings(state.modal === 'settings');
            setShowData(state.modal === 'data');
            setShowManageSounds(state.modal === 'manage');
            setShowWhyModal(state.modal === 'why');
            setShowSupportModal(state.modal === 'support');
            setShowLegalModal(state.modal === 'legal');
            setShowKeepsake(state.modal === 'keepsake');
            if (state.modal === 'info_colic') setQuickInfoType('colic');
            else if (state.modal === 'info_arsenic') setQuickInfoType('arsenic');
            else setQuickInfoType(null);
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const navigateToTab = (tab: typeof activeTab) => {
        if (tab === activeTab) return;
        setActiveTab(tab);
        setShowSettings(false);
        setShowData(false);
        setShowManageSounds(false);
        setShowWhyModal(false);
        setShowSupportModal(false);
        setShowLegalModal(false);
        setShowKeepsake(false);
        setQuickInfoType(null);
        window.history.pushState({ tab, modal: undefined }, '');
    };

    useEffect(()=>{const openAudio=()=>navigateToTab('audio');window.addEventListener('nanapp_open_audio',openAudio);return()=>window.removeEventListener('nanapp_open_audio',openAudio);},[activeTab]);

    const openModal = (modalName: string) => {
        if (modalName === 'settings') setShowSettings(true);
        if (modalName === 'data') setShowData(true);
        if (modalName === 'manage') setShowManageSounds(true);
        if (modalName === 'why') setShowWhyModal(true);
        if (modalName === 'support') setShowSupportModal(true);
        if (modalName === 'legal') setShowLegalModal(true);
        if (modalName === 'keepsake') setShowKeepsake(true);
        if (modalName === 'info_colic') setQuickInfoType('colic');
        if (modalName === 'info_arsenic') setQuickInfoType('arsenic');
        window.history.pushState({ tab: activeTab, modal: modalName }, '');
    };

    const closeModal = () => window.history.back();

    // Manejar el botón de retroceso físico en Android
    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return;

        let sub: {remove:()=>Promise<void>} | undefined;
        let disposed = false;
        const initBackButton = async () => {
            const listener = await CapacitorApp.addListener('backButton', () => {
                if (NativeStorage.isErasing()) return;
                if (!safetyReady) { void CapacitorApp.minimizeApp(); return; }
                if (showData || showSettings || showManageSounds || showWhyModal || showSupportModal || showLegalModal || showKeepsake || quickInfoType !== null || window.history.state?.toolId || window.history.state?.guideId || window.history.state?.productId) {
                    closeModal();
                } else if (activeTab !== 'audio') {
                    navigateToTab('audio');
                } else {
                    CapacitorApp.minimizeApp();
                }
            });
            if (disposed) { void listener.remove(); return; }
            sub = listener;
        };
        void initBackButton().catch(() => showNotification('No se pudo conectar el botón de volver. Cierra y vuelve a abrir Nanapp.'));

        return () => {
            disposed = true;
            void sub?.remove();
        };
    }, [safetyReady, showData, showSettings, showManageSounds, showWhyModal, showSupportModal, showLegalModal, showKeepsake, quickInfoType, activeTab]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                if (!safetyReady || (e.target as HTMLElement)?.closest('[role="dialog"]')) return;
                if ((e.target as HTMLElement)?.closest('input, textarea, select, button, [contenteditable="true"]')) return;
                e.preventDefault();
                if (audio.isPlaying) handlePause();
                else handlePlay();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [safetyReady, audio.isPlaying, audio.pause, audio.play, handlePlay, handlePause]);

    useEffect(() => {
        const handleVisibilityChange = () => setIsPageVisible(!document.hidden);
        const handleOnline = () => setIsOffline(false);
        const handleOffline = () => setIsOffline(true);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);


    useEffect(() => {
        if (Capacitor.getPlatform() !== 'android' && 'mediaSession' in navigator && audio.currentSound) {
            const soundLabel = t(audio.currentSound as any);
            if (audio.isPlaying) {
                navigator.mediaSession.playbackState = 'playing';
                navigator.mediaSession.metadata = new MediaMetadata({
                    title: soundLabel || 'Nanapp',
                    artist: 'Nanapp',
                    album: t('app_slogan'),
                    artwork: [
                        { src: '/media-artwork-flat-v3.png', sizes: '1254x1254', type: 'image/png' },
                    ]
                });
                const silentAudio = document.getElementById('silent-audio') as HTMLAudioElement;
                if (silentAudio) silentAudio.play().catch(() => {});
                navigator.mediaSession.setActionHandler('play', handlePlay);
                navigator.mediaSession.setActionHandler('pause', handlePause);
                navigator.mediaSession.setActionHandler('stop', () => handleStop(false));
                navigator.mediaSession.setActionHandler('previoustrack', handlePrevSound);
                navigator.mediaSession.setActionHandler('nexttrack', handleNextSound);
            } else if (audio.isPaused) {
                navigator.mediaSession.playbackState = 'paused';
            } else {
                navigator.mediaSession.playbackState = 'none';
                const silentAudio = document.getElementById('silent-audio') as HTMLAudioElement;
                if (silentAudio) silentAudio.pause();
            }
        }
    }, [audio.isPlaying, audio.isPaused, audio.currentSound, t, handlePlay, handlePause, handleStop, handlePrevSound, handleNextSound]);

    useEffect(() => {
        if (Capacitor.getPlatform() === 'android' || !audio.isPlaying || !audio.currentSound) return;
        const startedAt = Date.now();
        const sound = audio.currentSound;
        const babyId = activeBaby?.id;
        return () => { logSession((Date.now() - startedAt) / 1000, sound, babyId, startedAt); };
    }, [audio.isPlaying, audio.currentSound, activeBaby?.id, logSession]);

    useEffect(() => {
        if (Capacitor.getPlatform() === 'android') return;
        if (audio.isPlaying) timer.start(false);
        else timer.stop();
    }, [audio.isPlaying]);

    useEffect(() => {
        if (audio.nativeState?.sound) timer.syncNative(audio.nativeState.remaining,audio.nativeState.playing);
        else if (audio.nativeState) timer.stop();
    },[audio.nativeState]);

    useEffect(() => {
        if (Capacitor.getPlatform() !== 'android' && timer.remaining === null && audio.isPlaying && timer.isActive) {
            handleStop(true);
        }
    }, [timer.remaining, audio.isPlaying, timer.isActive, handleStop]);

    useEffect(() => {
        if (Capacitor.getPlatform() !== 'android' || !audio.currentSound) return;
        // Only send timer changes; Android keeps the deadline while the UI is suspended.
        void audio.setSleepTimer(timer.isActive ? timer.remaining : null)
            .catch(() => showNotification('No se pudo ajustar el apagado automático. Vuelve a intentarlo.'));
    }, [timer.revision]);



    const renderContent = () => {
        if (activeTab === 'audio') {
            return <div className="nana-screen flex-1 flex flex-col min-h-0 px-4 sm:px-6">
                <div className="nana-context shrink-0 flex items-center gap-3 py-3">
                    {babies.length ? <label className="flex-1 min-w-0 flex items-center gap-2 text-xs text-slate-400">Nanas de
                        <select aria-label="Bebé para estas nanas" value={activeBaby?.id ?? ''} onChange={event=>setActiveBabyId(event.target.value)} className="bg-transparent text-orange-50 text-sm py-2 min-w-0 max-w-[170px] rounded-lg">
                            {babies.map(baby=><option key={baby.id} value={baby.id} className="bg-slate-900">{baby.name}</option>)}
                        </select>
                    </label> : <button type="button" onClick={()=>openModal('settings')} className="flex-1 text-left py-2 text-xs text-slate-400">Personaliza sus nanas · Crear perfil</button>}
                    <button type="button" onClick={()=>openModal('keepsake')} className="flex items-center gap-1.5 text-xs py-2 text-orange-100/80"><Heart size={14}/>Su recuerdo</button>
                </div>
                <div className="shrink-0">
                    <Controls sound={selectedSound} isPlaying={audio.isPlaying} isPaused={audio.isPaused} onPlay={handlePlay} onPause={handlePause} onStop={()=>handleStop(false)}
                        timerDuration={timer.duration} timerRemaining={timer.remaining} onAdjustTimer={delta=>timer.adjust(delta)} isTimerActive={timer.isActive} onToggleTimerActive={()=>timer.toggleActive(audio.isPlaying)} onPresetTimer={minutes=>timer.applyPreset(minutes,audio.isPlaying)}
                        volume={audio.volume} isMuted={audio.isMuted} onVolumeChange={audio.setVolume} onToggleMute={audio.toggleMute} onOpenSafety={()=>openModal('legal')}/>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto mt-4 pb-4 nana-library">
                    {activeBaby&&<button type="button" className="w-full text-left text-xs text-orange-100/80 rounded-xl border border-orange-100/15 p-3 mb-3" onClick={()=>{NativeStorage.setItem(presetKey(activeBaby.id),JSON.stringify({sound:selectedSound.id,volume:audio.volume,minutes:timer.isActive?timer.duration:null}));refreshPreset(value=>value+1);showNotification(`Nana personal guardada para ${activeBaby.name}.`);}}>{listeningPreset?'Actualizar su nana personal':'Guardar esta combinación para '+activeBaby.name}</button>}
                    {preferencesUnavailable && <p role="alert" className="text-xs text-amber-200 mb-3">No se pueden leer tus nanas elegidas. Se muestran las iniciales; tus preferencias guardadas se conservan.</p>}
                    <div className="flex items-center justify-between gap-2 mb-3">
                        <div><h3 className="text-sm font-medium text-slate-200">Tus nanas</h3><p className="text-[11px] text-slate-500 mt-0.5">Elige un sonido para escuchar</p></div>
                        <button type="button" aria-label="Elegir y ordenar nanas" onClick={()=>openModal('manage')} className="flex items-center gap-2 min-h-11 px-3 rounded-xl border border-white/10 text-xs text-slate-300 hover:bg-white/5"><SlidersHorizontal size={15}/>Personalizar</button>
                    </div>
                    {activeSoundIds.length ? <div className="grid grid-cols-2 gap-2.5">
                        {activeSoundIds.map(id=>{const sound=SOUNDS.find(sound=>sound.id===id);return sound ? <SoundButton key={id} sound={sound} isActive={selectedSound.id===id} isPlaying={audio.isPlaying && audio.currentSound===id} onClick={()=>handleSoundSelect(sound.id)}/> : null;})}
                    </div> : <button type="button" onClick={()=>openModal('manage')} className="w-full p-6 rounded-2xl border border-dashed border-white/15 text-sm text-orange-100">Elegir mis nanas</button>}
                    <div className="flex items-center justify-center flex-wrap gap-x-5 gap-y-1 pt-4">
                        <button type="button" aria-label="Información de uso" onClick={()=>openModal('legal')} className="flex items-center gap-1.5 text-[11px] text-slate-400 py-3"><ShieldCheck size={13}/>Uso y cuidados</button>
                        <button type="button" onClick={()=>openModal('why')} className="flex items-center gap-1.5 text-[11px] text-slate-400 py-3"><HelpCircle size={13}/>{t('why_works')}</button>
                    </div>
                </div>
            </div>;
        }
        if (activeTab === 'story') return <StoryView onBack={closeModal} />;
        if (activeTab === 'stats') return <StatsView onBack={() => navigateToTab('audio')} onOpenKeepsake={() => openModal('keepsake')} />;
        if (activeTab === 'tools') return <ToolsView onOpenSettings={() => openModal('settings')} />;
        if (activeTab === 'academy') return <AcademyView onOpenSettings={() => openModal('settings')} />;
        if (activeTab === 'discover') return <DiscoverView />;
        return null;
    };

    return (
        <PlaybackContext.Provider value={audio.currentSound&&(audio.isPlaying||audio.isPaused)?{name:t(audio.currentSound as any),playing:audio.isPlaying,onToggle:audio.isPlaying?handlePause:handlePlay,onStop:()=>handleStop(false)}:null}><div className="fixed inset-0 bg-slate-950 overflow-hidden flex flex-col items-center justify-center">

            {safetyStatus === 'needed' && <SafetyNoticeModal firstUse onAcknowledge={async()=>{ await acknowledgeSafetyNotice(); setSafetyStatus('ready'); }}/> }
            {safetyStatus === 'checking' && <div role="status" className="fixed inset-0 z-[250] bg-slate-950 flex items-center justify-center text-orange-100">Preparando Nanapp…</div>}
            <motion.div
                inert={!safetyReady||showData||showLegalModal}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
                style={{'--nanapp-player-space': activeTab!=='audio' && audio.currentSound && (audio.isPlaying || audio.isPaused) ? '76px' : '0px'} as React.CSSProperties}
                className="readable-surface relative h-full w-full md:max-w-2xl flex flex-col bg-slate-950 shadow-2xl overflow-hidden"
            >
                <audio id="silent-audio" loop preload="auto" src="data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAA==" />

                <SettingsModal isOpen={showSettings} onClose={closeModal} isWarmthActive={audio.isWarmthActive} onToggleWarmth={audio.toggleWarmth} volume={audio.volume} onVolumeChange={audio.setVolume} isMuted={audio.isMuted} onToggleMute={audio.toggleMute} fadeDuration={audio.fadeDuration} onFadeChange={audio.changeFade} heartbeatLayer={audio.heartbeatLayer} onToggleHeartbeatLayer={audio.toggleHeartbeat} timerDuration={timer.duration} onTimerChange={timer.setDuration} onOpenLegal={() => openModal('legal')} onOpenData={()=>openModal('data')} onGoToStory={() => navigateToTab('story')} />
                {showData && safetyReady && <YourDataModal onClose={()=>{if(!NativeStorage.isErasing())closeModal();}}/>}
                <WhyItWorksModal isOpen={showWhyModal} onClose={closeModal} />
                <QuickInfoModal isOpen={quickInfoType !== null} type={quickInfoType} onClose={closeModal} />
                <SupportModal isOpen={showSupportModal} onClose={closeModal} onGoToProducts={() => navigateToTab('discover')} />
                <LegalModal isOpen={showLegalModal} onClose={closeModal} />
                <Toast message={toastMessage} isVisible={showToast} onHide={() => setShowToast(false)} />
                <ManageSoundsModal isOpen={showManageSounds} onClose={closeModal} activeSoundIds={activeSoundIds} onToggleSound={toggleSoundVisibility} onReorderSounds={reorderSounds} />
                {showKeepsake && <KeepsakeModal onClose={closeModal} onCreateProfile={() => { setShowKeepsake(false); window.history.replaceState({tab:activeTab,modal:'settings'},''); setShowSettings(true); }} />}
                <div className="print:hidden"><Header onOpenSettings={() => openModal('settings')} onOpenSupport={() => openModal('support')} onOpenStats={() => navigateToTab('stats')} onGoToStory={() => navigateToTab('story')} isOffline={isOffline} /></div>
                <BackupReminder hidden={!safetyReady||audio.isPlaying||showData||showSettings||showManageSounds||showKeepsake||showLegalModal||showWhyModal||showSupportModal||quickInfoType!==null||!!window.history.state?.toolId||!!window.history.state?.guideId} onOpen={()=>openModal('data')}/>
                <main className={`safe-sides flex-1 min-h-0 relative bg-slate-950 ${activeTab === 'audio' ? 'overflow-hidden flex flex-col' : 'overflow-y-auto scrollbar-hide'}`}>
                    <div className="absolute inset-0 pointer-events-none overflow-hidden print:hidden">{isPageVisible && <Visualizer isActive={audio.isPlaying} type="calm" />}</div>
                    <div className={`relative z-10 w-full max-w-lg mx-auto ${activeTab === 'audio' ? 'flex-1 flex flex-col min-h-0' : 'pb-12'}`}>{renderContent()}</div>
                </main>
                {activeTab!=='audio' && audio.currentSound && (audio.isPlaying || audio.isPaused) && <CompactPlayer sound={audio.currentSound} playing={audio.isPlaying} remaining={timer.isActive?timer.remaining:null} onOpen={()=>navigateToTab('audio')} onToggle={audio.isPlaying?handlePause:handlePlay} onStop={()=>handleStop(false)}/>}
                <div className="print:hidden"><BottomNav activeTab={activeTab === 'story' ? 'audio' : activeTab === 'stats' ? 'tools' : (activeTab as any)} setActiveTab={navigateToTab as any} /></div>
            </motion.div>
        </div></PlaybackContext.Provider>
    );
};

import { BabyProvider } from './services/BabyContext';
import { ErrorBoundary } from './components/ErrorBoundary';

const App: React.FC = () => {
    return (
        <MotionConfig reducedMotion="user"><ErrorBoundary fallbackTitle="Error de Aplicación">
            <LanguageProvider>
                <BabyProvider>
                    <AppContent />
                </BabyProvider>
            </LanguageProvider>
        </ErrorBoundary></MotionConfig>
    );
}

export default App;
