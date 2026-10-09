
import React from 'react';
import { Settings, WifiOff, Baby, Heart, BarChart2 } from 'lucide-react';
import { useLanguage } from '../services/LanguageContext';

interface HeaderProps {
    onOpenSettings: () => void;
    onOpenSupport: () => void;
    onOpenStats: () => void;
    onGoToStory: () => void;
    isOffline: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSettings, onOpenSupport, onOpenStats, onGoToStory, isOffline }) => {
    const { t } = useLanguage();

    return (
        <header className="shrink-0 w-full flex items-center justify-between mb-0 p-4 pt-[max(1rem,env(safe-area-inset-top))] bg-slate-900/60 backdrop-blur-md border-b border-white/5 rounded-b-[2.5rem] shadow-lg">
            <button
                onClick={onGoToStory}
                className="flex items-center gap-3 group text-left"
            >
                <div className="relative group-hover:scale-105 transition-transform duration-300">
                    <div className="w-11 h-11 rounded-xl shadow-[0_0_15px_rgba(253,186,116,0.15)] border border-amber-200/20 bg-[#12192b] flex items-center justify-center overflow-hidden">
                        <img src="/app_logo.png" alt="nanapp logo" className="w-full h-full object-cover transform scale-110" />
                    </div>
                </div>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-orange-50 leading-none mb-1 font-['Outfit']">
                        nanapp
                    </h1>
                    <div className="flex items-center gap-2">
                        <p className="text-[10px] text-orange-200/70 font-medium tracking-widest uppercase opacity-90 group-hover:text-orange-100 transition-colors">{t('app_slogan')}</p>
                        {isOffline && <WifiOff size={10} className="text-red-400" />}
                    </div>
                </div>
            </button>

            <div className="flex items-center gap-2">
                <button onClick={onOpenStats} aria-label="Estadísticas" className="p-2 rounded-full bg-slate-950/50 text-orange-100/70 hover:text-white transition-colors border border-orange-100/5 hover:bg-slate-800">
                    <BarChart2 size={18} />
                </button>
                <button onClick={onOpenSupport} aria-label="Apoyar Nanapp" className="p-2 rounded-full bg-slate-950/50 text-orange-100/70 hover:text-white transition-colors border border-orange-100/5 hover:bg-slate-800">
                    <Heart size={18} />
                </button>
                <button onClick={onOpenSettings} aria-label={t('settings_title')} className="p-2 rounded-full bg-slate-950/50 text-orange-100/70 hover:text-white transition-colors border border-orange-100/5 hover:bg-slate-800">
                    <Settings size={18} />
                </button>
            </div>
        </header>
    );
};
