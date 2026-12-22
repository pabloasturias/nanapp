import React from 'react';
import { Check, AudioLines, Pencil } from 'lucide-react';
import { SoundOption } from '../types';
import { useLanguage } from '../services/LanguageContext';

interface SoundButtonProps {
    sound: SoundOption;
    isActive: boolean;
    isPlaying?: boolean;
    label?: string;
    opensDialog?: boolean;
    onClick: () => void;
    onEdit?: () => void;
    subtitle?: string;
}

export const SoundButton: React.FC<SoundButtonProps> = ({ sound, isActive, isPlaying = false, label, opensDialog = false, onClick, onEdit, subtitle }) => {
    const { t } = useLanguage();
    const Icon = sound.Icon;
    if (onEdit) return <div className={`relative rounded-2xl border ${isActive ? 'border-orange-200/40 bg-orange-100/[0.08]' : 'border-white/[0.07] bg-slate-900/60'}`}>
        <button type="button" aria-pressed={isActive} aria-label={`${isPlaying ? 'Pausar' : 'Escuchar'} ${label || sound.label}: ${subtitle || ''}`} onClick={onClick} className="sound-tile w-full min-h-[88px] h-full p-3 text-left rounded-2xl text-slate-200 hover:bg-white/5">
            <Icon aria-hidden="true" size={21} className="text-orange-200 mb-2"/>
            <span className="block text-sm leading-snug font-medium break-words">{label || sound.label}</span>
            <span className="block text-[10px] text-orange-100/70 break-words">{isPlaying ? 'Sonando · toca para pausar' : subtitle}</span>
        </button>
        <button type="button" aria-label="Cambiar o grabar tu voz" aria-haspopup="dialog" onClick={onEdit} className="absolute top-0 right-0 w-12 h-12 grid place-items-center rounded-xl text-slate-400 hover:bg-white/10"><Pencil aria-hidden="true" size={15}/></button>
    </div>;
    return <button type="button" aria-pressed={opensDialog ? undefined : isActive} aria-haspopup={opensDialog ? 'dialog' : undefined} onClick={onClick}
        className={`sound-tile group flex items-center gap-3 w-full min-h-[88px] p-3 text-left rounded-2xl border transition-colors ${isActive ? 'border-orange-200/40 bg-orange-100/[0.08] text-orange-50' : 'border-white/[0.07] bg-slate-900/60 text-slate-300 hover:border-white/20 hover:bg-slate-800/60'}`}>
        <span className={`shrink-0 grid place-items-center w-10 h-10 rounded-xl ${isActive ? 'bg-orange-100/15 text-orange-200' : 'bg-slate-800/60 text-slate-400'}`}><Icon size={21} strokeWidth={1.6}/></span>
        <span className="min-w-0 flex-1"><span className="block text-sm leading-snug font-medium break-words">{label || t(sound.id as any)}</span>
            {isActive && <span className="flex items-center gap-1 mt-1 text-[10px] text-orange-200/75">{isPlaying ? <><AudioLines size={11}/>Sonando</> : <><Check size={11}/>Elegida</>}</span>}
        </span>
    </button>;
};
