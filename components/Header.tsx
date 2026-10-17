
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
        <header className="nana-header shrink-0 w-full flex items-center justify-between gap-2 px-4 pb-3 pt-[max(.75rem,env(safe-area-inset-top))] border-b border-white/[0.05]">
            <button
                onClick={onGoToStory}
                aria-label="La historia de Nanapp" className="flex items-center gap-2.5 group text-left min-w-0 rounded-xl"
            >
                <div className="relative group-hover:scale-105 transition-transform duration-300">
                    <div className="w-9 h-9 rounded-xl border border-amber-200/15 bg-[#12192b] flex items-center justify-center overflow-hidden">
                        <img src="/app_logo.png" alt="nanapp logo" className="w-full h-full object-cover transform scale-110" />
                    </div>
                </div>
                <div>
                    <h1 className="text-[22px] font-medium tracking-tight text-orange-50 leading-none mb-1 font-['Outfit']">
                        nanapp
                    </h1>
                    <div className="flex items-center gap-2">
                        <p className="nana-slogan text-[8px] text-orange-200/60 tracking-widest uppercase">{t('app_slogan')}</p>
                        {isOffline && <WifiOff size={10} className="text-red-400" />}
                    </div>
                </div>
            </button>

            <div className="flex items-center shrink-0 gap-0.5">
                <button onClick={onOpenStats} aria-label="Estadísticas" className="w-11 h-11 grid place-items-center rounded-full text-orange-100/70 hover:text-white transition-colors hover:bg-slate-800">
                    <BarChart2 size={18} />
                </button>
                <button onClick={onOpenSupport} aria-label="Apoyar Nanapp" className="w-11 h-11 grid place-items-center rounded-full text-orange-100/70 hover:text-white transition-colors hover:bg-slate-800">
                    <Heart size={18} />
                </button>
                <button onClick={onOpenSettings} aria-label={t('settings_title')} className="w-11 h-11 grid place-items-center rounded-full text-orange-100/70 hover:text-white transition-colors hover:bg-slate-800">
                    <Settings size={18} />
                </button>
            </div>
        </header>
    );
};
