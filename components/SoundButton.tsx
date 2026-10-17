import React from 'react';
import { Check, AudioLines } from 'lucide-react';
import { SoundOption } from '../types';
import { useLanguage } from '../services/LanguageContext';

interface SoundButtonProps {
    sound: SoundOption;
    isActive: boolean;
    isPlaying?: boolean;
    onClick: () => void;
}

export const SoundButton: React.FC<SoundButtonProps> = ({ sound, isActive, isPlaying = false, onClick }) => {
    const { t } = useLanguage();
    const Icon = sound.Icon;
    return <button type="button" aria-pressed={isActive} onClick={onClick}
        className={`sound-tile group flex items-center gap-3 w-full min-h-[82px] p-3 text-left rounded-2xl border transition-colors ${isActive ? 'border-orange-200/40 bg-orange-100/[0.08] text-orange-50' : 'border-white/[0.07] bg-slate-900/60 text-slate-300 hover:border-white/20 hover:bg-slate-800/60'}`}>
        <span className={`shrink-0 grid place-items-center w-10 h-10 rounded-xl ${isActive ? 'bg-orange-100/15 text-orange-200' : 'bg-slate-800/60 text-slate-400'}`}><Icon size={21} strokeWidth={1.6}/></span>
        <span className="min-w-0 flex-1"><span className="block text-[13px] leading-snug font-medium break-words">{t(sound.id as any)}</span>
            {isActive && <span className="flex items-center gap-1 mt-1 text-[10px] text-orange-200/75">{isPlaying ? <><AudioLines size={11}/>Sonando</> : <><Check size={11}/>Elegida</>}</span>}
        </span>
    </button>;
};
