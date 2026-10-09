import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SoundButton } from './components/SoundButton';
import { ManageSoundsModal } from './components/ManageSoundsModal';
import { Controls } from './components/Controls';
import { Visualizer } from './components/Visualizer';
import { DiscoverView } from './components/DiscoverView';
import { ProductsView } from './components/ProductsView';
import { SleepView } from './components/SleepView';
import { StoryView } from './components/StoryView';
import { SettingsModal } from './components/SettingsModal';
import { StatsView } from './components/StatsView';
import { ToolsView } from './components/ToolsView';
import { AcademyView } from './components/AcademyView';
import { WhyItWorksModal } from './components/WhyItWorksModal';
import { QuickInfoModal } from './components/QuickInfoModal';
import { SupportModal } from './components/SupportModal';
import { LegalModal } from './components/LegalModal';
import { Toast } from './components/Toast';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { StatusBar, Style } from '@capacitor/status-bar';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { App as CapacitorApp } from '@capacitor/app';
import { SplashScreen as NativeSplashScreen } from '@capacitor/splash-screen';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { SOUNDS } from './constants';
import { SoundType } from './types';
import { HelpCircle, SlidersHorizontal, ShieldAlert } from 'lucide-react';
import { LanguageProvider, useLanguage } from './services/LanguageContext';
import { useAudioEngine } from './services/hooks/useAudioEngine';
import { useTimer } from './services/hooks/useTimer';
import { useStatistics } from './services/hooks/useStatistics';
import { useSoundPreferences } from './services/hooks/useSoundPreferences';
import { QuickLogFAB } from './components/QuickLogFAB';
import { GoogleDriveService } from './services/GoogleDriveService';
import { NativeStorage } from './services/StorageService';
import { SplashScreen } from './components/SplashScreen';

const AppContent: React.FC = () => {
    const { t } = useLanguage();
    const [toastMessage, setToastMessage] = useState('');
    const [showToast, setShowToast] = useState(false);
    const [isAppReady, setIsAppReady] = useState(false);
    const [showSplash, setShowSplash] = useState(true);

    const handleSplashComplete = () => {
        setShowSplash(false);
        setIsAppReady(true);
    };

    const showNotification = (msg: string) => {
        setToastMessage(msg);
        setShowToast(true);
    };

    useEffect(() => {
        const onStorageError = () => showNotification('No se han podido guardar todos los datos. Mantén la app abierta y vuelve a intentarlo.');
        window.addEventListener('nanapp_storage_error', onStorageError);
        return () => window.removeEventListener('nanapp_storage_error', onStorageError);
    }, []);

    // Native Capacitor Setup
    useEffect(() => {
        const setupNative = async () => {
            if (Capacitor.isNativePlatform()) {
                try {
                    await NativeSplashScreen.hide();
                    await ScreenOrientation.lock({ orientation: 'portrait' });
                    await StatusBar.setStyle({ style: Style.Dark });
                    
                    const perm = await LocalNotifications.requestPermissions();
                    if (perm.display !== 'granted') {
                        showNotification(t('notification_permission_required'));
                    }
                } catch (err) {
                    console.error('Native setup error:', err);
                }
            }
        };
        setupNative();
    }, []);

    // Custom Hooks
    const audio = useAudioEngine(parseFloat(NativeStorage.getItem('dw_volume') || '0.4'));
    const timer = useTimer(parseInt(NativeStorage.getItem('dw_duration') || '40', 10));
    const { logSession } = useStatistics();
    const { activeSoundIds, toggleSoundVisibility, reorderSounds } = useSoundPreferences();



    const [activeTab, setActiveTab] = useState<'audio' | 'tools' | 'academy' | 'discover' | 'story' | 'stats'>(() => {
        return window.history.state?.tab || 'audio';
    });

    const handlePause = useCallback(() => {
        audio.pause();
        timer.stop();
    }, [audio.pause, timer.stop]);

    const handleStop = useCallback((longFade = false) => {
        audio.stop(longFade);
        timer.stop();
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
    }, [audio.stop, timer.stop]);

    const handleSoundSelect = useCallback((soundId: SoundType) => {
        if (audio.currentSound === soundId && audio.isPlaying) {
            handlePause();
        } else {
            audio.play(soundId);
            timer.start(true);
        }
    }, [audio.currentSound, audio.isPlaying, audio.play, timer.start, handlePause]);

    const handlePlay = useCallback(() => {
        if (audio.currentSound) {
            audio.play(audio.currentSound);
            timer.start(false);
        } else {
            handleSoundSelect(SOUNDS[0].id);
        }
    }, [audio.currentSound, audio.play, timer.start, handleSoundSelect]);

    const handleNextSound = useCallback(() => {
        if (!audio.currentSound) return;
        const currentIndex = SOUNDS.findIndex(s => s.id === audio.currentSound);
        const nextIndex = (currentIndex + 1) % SOUNDS.length;
        handleSoundSelect(SOUNDS[nextIndex].id);
    }, [audio.currentSound, handleSoundSelect]);

    const handlePrevSound = useCallback(() => {
        if (!audio.currentSound) return;
        const currentIndex = SOUNDS.findIndex(s => s.id === audio.currentSound);
        const prevIndex = (currentIndex - 1 + SOUNDS.length) % SOUNDS.length;
        handleSoundSelect(SOUNDS[prevIndex].id);
    }, [audio.currentSound, handleSoundSelect]);

    const [showSettings, setShowSettings] = useState(false);
    const [showManageSounds, setShowManageSounds] = useState(false);
    const [showWhyModal, setShowWhyModal] = useState(false);
    const [showSupportModal, setShowSupportModal] = useState(false);
    const [showLegalModal, setShowLegalModal] = useState(false);
    const [quickInfoType, setQuickInfoType] = useState<'colic' | 'arsenic' | null>(null);

    const [isPageVisible, setIsPageVisible] = useState(true);
    const [isOffline, setIsOffline] = useState(!navigator.onLine);
    const wakeLockRef = useRef<WakeLockSentinel | null>(null);

    useEffect(() => {
        const handlePopState = (event: PopStateEvent) => {
            const state = event.state || {};
            if (state.tab) setActiveTab(state.tab);
            else setActiveTab('audio');
            setShowSettings(state.modal === 'settings');
            setShowManageSounds(state.modal === 'manage');
            setShowWhyModal(state.modal === 'why');
            setShowSupportModal(state.modal === 'support');
            setShowLegalModal(state.modal === 'legal');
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
        setShowManageSounds(false);
        setShowWhyModal(false);
        setShowSupportModal(false);
        setShowLegalModal(false);
        setQuickInfoType(null);
        window.history.pushState({ tab, modal: undefined }, '');
    };

    const openModal = (modalName: string) => {
        if (modalName === 'settings') setShowSettings(true);
        if (modalName === 'manage') setShowManageSounds(true);
        if (modalName === 'why') setShowWhyModal(true);
        if (modalName === 'support') setShowSupportModal(true);
        if (modalName === 'legal') setShowLegalModal(true);
        if (modalName === 'info_colic') setQuickInfoType('colic');
        if (modalName === 'info_arsenic') setQuickInfoType('arsenic');
        window.history.pushState({ tab: activeTab, modal: modalName }, '');
    };

    const closeModal = () => window.history.back();

    // Manejar el botón de retroceso físico en Android
    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return;
        
        let sub: any;
        const initBackButton = async () => {
            sub = await CapacitorApp.addListener('backButton', () => {
                if (showSettings || showManageSounds || showWhyModal || showSupportModal || showLegalModal || quickInfoType !== null) {
                    closeModal();
                } else if (activeTab !== 'audio') {
                    navigateToTab('audio');
                } else {
                    CapacitorApp.minimizeApp();
                }
            });
        };
        initBackButton();
        
        return () => {
            if (sub) sub.remove();
        };
    }, [showSettings, showManageSounds, showWhyModal, showSupportModal, showLegalModal, quickInfoType, activeTab]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                e.preventDefault();
                if (audio.isPlaying) handlePause();
                else handlePlay();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [audio.isPlaying, audio.pause, audio.play, handlePlay, handlePause]);

    useEffect(() => {
        const handleVisibilityChange = () => setIsPageVisible(!document.hidden);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('online', () => setIsOffline(false));
        window.addEventListener('offline', () => setIsOffline(true));
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, []);

    const requestWakeLock = async () => {
        if ('wakeLock' in navigator) {
            try { wakeLockRef.current = await navigator.wakeLock.request('screen'); } catch (err) { }
        }
    };
    const releaseWakeLock = async () => {
        if (wakeLockRef.current) {
            try { await wakeLockRef.current.release(); wakeLockRef.current = null; } catch (err) { }
        }
    };
    useEffect(() => { if (audio.isPlaying) requestWakeLock(); else releaseWakeLock(); }, [audio.isPlaying]);

    useEffect(() => {
        if ('mediaSession' in navigator && audio.currentSound) {
            const soundLabel = t(audio.currentSound as any);
            if (audio.isPlaying) {
                navigator.mediaSession.playbackState = 'playing';
                navigator.mediaSession.metadata = new MediaMetadata({
                    title: soundLabel || 'Nanapp',
                    artist: 'Nanapp',
                    album: t('app_slogan'),
                    artwork: [
                        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
                        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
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

    const startTimeRef = useRef<number | null>(null);
    useEffect(() => {
        if (audio.isPlaying) {
            startTimeRef.current = Date.now();
        } else if (startTimeRef.current && audio.currentSound) {
            const durationSeconds = (Date.now() - startTimeRef.current) / 1000;
            logSession(durationSeconds, audio.currentSound);
            startTimeRef.current = null;
        }
    }, [audio.isPlaying, audio.currentSound, logSession]);

    useEffect(() => {
        if (timer.remaining === null && audio.isPlaying && timer.isActive) {
            handleStop(true);
        }
    }, [timer.remaining, audio.isPlaying, timer.isActive, handleStop]);



    const renderContent = () => {
        const playerControls = (
            <div className="w-full">
                <div className="shrink-0 h-6 flex items-center justify-center mb-1">
                    {audio.isPlaying && (
                        <div className="flex items-center gap-2">
                            {audio.isWarmthActive && <span className="w-1.5 h-1.5 rounded-full bg-orange-400" title="Warmth On"></span>}
                            <p className="text-orange-100/80 text-xs font-bold uppercase animate-pulse tracking-widest">
                                {t('playing')} · {audio.currentSound ? t(audio.currentSound as any) : ''}
                            </p>
                        </div>
                    )}
                    {!audio.isPlaying && audio.isPaused && (
                        <p className="text-orange-200/50 text-xs font-bold uppercase tracking-widest">{t('paused')}</p>
                    )}
                </div>
                <div className="shrink-0 px-2 pb-2" onClick={(e) => e.stopPropagation()}>
                    <Controls
                        isPlaying={audio.isPlaying}
                        isPaused={audio.isPaused}
                        onPlay={handlePlay}
                        onPause={handlePause}
                        onStop={() => handleStop(false)}
                        timerDuration={timer.duration}
                        timerRemaining={timer.remaining}
                        onAdjustTimer={(delta) => { timer.adjust(delta); showNotification(`${t('timer')}: ${Math.max(10, timer.duration + delta)}m`); }}
                        isTimerActive={timer.isActive}
                        onToggleTimerActive={timer.toggleActive}
                        hapticsEnabled={true}
                    />
                </div>
            </div>
        );

        if (activeTab === 'audio') {
            const count = activeSoundIds.length;
            // Since the maximum number of active sounds is 8, a 2-column layout (grid-cols-2)
            // is always optimal, resulting in 1 to 4 rows.
            const colsClass = 'grid-cols-2';
            let cardSize: 'lg' | 'md' | 'sm' = 'lg';
            
            if (count <= 4) {
                cardSize = 'lg';
            } else if (count <= 6) {
                cardSize = 'md';
            } else {
                cardSize = 'sm';
            }

            return (
                <div className="flex-1 flex flex-col min-h-0 justify-between">
                    <div className="shrink-0 flex items-center justify-between px-6 mb-1 mt-2">
                        <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider">{t('tab_sounds')}</h2>
                        <div className="flex items-center gap-2">
                            <button onClick={() => openModal('legal')} className="p-1.5 rounded-full bg-slate-800/60 text-amber-500/70 border border-slate-700"><ShieldAlert size={14} /></button>
                            <button onClick={() => openModal('manage')} className="p-1.5 rounded-full bg-slate-800/60 text-slate-400 border border-slate-700"><SlidersHorizontal size={14} /></button>
                            <button onClick={() => openModal('why')} className="p-1.5 rounded-full bg-slate-800/60 text-slate-400 border border-slate-700 flex items-center gap-1.5 pr-3">
                                <HelpCircle size={14} />
                                <span className="text-[10px] font-bold">{t('why_works')}</span>
                            </button>
                        </div>
                    </div>

                    <div className={`flex-grow min-h-0 grid ${colsClass} auto-rows-fr gap-2 mb-2 px-6`}>
                        {activeSoundIds.length === 0 ? (
                            <div className="col-span-2 flex flex-col items-center justify-center py-12 text-center bg-slate-900/25 border border-white/5 border-dashed rounded-3xl h-full">
                                <p className="text-slate-500 font-bold text-xs mb-2">{t('no_active_sounds')}</p>
                                <button 
                                    onClick={() => openModal('manage')} 
                                    className="text-[10px] font-black uppercase text-orange-400 hover:underline"
                                >
                                    {t('manage_sounds_btn')}
                                </button>
                            </div>
                        ) : (
                            activeSoundIds.map(id => {
                                const sound = SOUNDS.find(s => s.id === id);
                                if (!sound) return null;
                                return (
                                    <SoundButton 
                                        key={sound.id} 
                                        sound={sound} 
                                        isActive={audio.currentSound === sound.id} 
                                        onClick={() => handleSoundSelect(sound.id)}
                                        size={cardSize}
                                    />
                                );
                            })
                        )}
                    </div>
                    {playerControls}
                </div>
            );
        }
        if (activeTab === 'story') return <StoryView onBack={closeModal} />;
        if (activeTab === 'stats') return <StatsView onBack={() => navigateToTab('tools')} />;
        if (activeTab === 'tools') return <ToolsView onOpenSettings={() => openModal('settings')} />;
        if (activeTab === 'academy') return <AcademyView onOpenSettings={() => openModal('settings')} />;
        if (activeTab === 'discover') return <DiscoverView />;
        return null;
    };

    return (
        <div className="fixed inset-0 bg-slate-950 overflow-hidden flex flex-col items-center justify-center">
            {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
            
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: isAppReady && !showSplash ? 1 : 0 }}
                transition={{ duration: 0.8 }}
                className="relative h-full w-full md:max-w-2xl flex flex-col bg-slate-950 shadow-2xl overflow-hidden" 
            >
                <audio id="silent-audio" loop preload="auto" src="data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAA==" />

                <SettingsModal isOpen={showSettings} onClose={closeModal} isWarmthActive={audio.isWarmthActive} onToggleWarmth={audio.toggleWarmth} volume={audio.volume} onVolumeChange={audio.setVolume} isMuted={audio.isMuted} onToggleMute={audio.toggleMute} fadeDuration={audio.fadeDuration} onFadeChange={audio.changeFade} heartbeatLayer={audio.heartbeatLayer} onToggleHeartbeatLayer={audio.toggleHeartbeat} timerDuration={timer.duration} onTimerChange={timer.setDuration} onOpenLegal={() => openModal('legal')} onGoToStory={() => navigateToTab('story')} />
                <WhyItWorksModal isOpen={showWhyModal} onClose={closeModal} />
                <QuickInfoModal isOpen={quickInfoType !== null} type={quickInfoType} onClose={closeModal} />
                <SupportModal isOpen={showSupportModal} onClose={closeModal} onGoToProducts={() => navigateToTab('discover')} />
                <LegalModal isOpen={showLegalModal} onClose={closeModal} />
                <Toast message={toastMessage} isVisible={showToast} onHide={() => setShowToast(false)} />
                <ManageSoundsModal isOpen={showManageSounds} onClose={closeModal} activeSoundIds={activeSoundIds} onToggleSound={toggleSoundVisibility} onReorderSounds={reorderSounds} />
                <div className="print:hidden"><Header onOpenSettings={() => openModal('settings')} onOpenSupport={() => openModal('support')} onOpenStats={() => navigateToTab('stats')} onGoToStory={() => navigateToTab('story')} isOffline={isOffline} /></div>
                <main className={`flex-1 min-h-0 relative bg-slate-950 ${activeTab === 'audio' ? 'overflow-hidden flex flex-col' : 'overflow-y-auto scrollbar-hide'}`}>
                    <div className="absolute inset-0 pointer-events-none overflow-hidden print:hidden">{isPageVisible && <Visualizer isActive={audio.isPlaying} type="calm" />}</div>
                    <div className={`relative z-10 w-full max-w-lg mx-auto ${activeTab === 'audio' ? 'flex-1 flex flex-col min-h-0' : 'pb-12'}`}>{renderContent()}</div>
                </main>
                <div className="print:hidden"><BottomNav activeTab={activeTab === 'story' ? 'audio' : activeTab === 'stats' ? 'tools' : (activeTab as any)} setActiveTab={navigateToTab as any} /></div>
            </motion.div>
        </div>
    );
};

import { BabyProvider } from './services/BabyContext';
import { ErrorBoundary } from './components/ErrorBoundary';

const App: React.FC = () => {
    return (
        <ErrorBoundary fallbackTitle="Error de Aplicación">
            <LanguageProvider>
                <BabyProvider>
                    <AppContent />
                </BabyProvider>
            </LanguageProvider>
        </ErrorBoundary>
    );
}

export default App;
