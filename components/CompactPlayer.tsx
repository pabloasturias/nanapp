import React from 'react';
import { Pause, Play, Square, AudioLines } from 'lucide-react';
import { useLanguage } from '../services/LanguageContext';
import { SoundType } from '../types';

export const CompactPlayer: React.FC<{
    sound: SoundType; name?:string; playing: boolean; remaining: number | null;
    onOpen: () => void; onToggle: () => void; onStop: () => void;
}> = ({sound,name,playing,remaining,onOpen,onToggle,onStop}) => {
    const {t}=useLanguage();
    const seconds=Math.max(0,Math.ceil(remaining??0));
    return <section aria-label="Nana en curso" className="mx-4 mb-2 rounded-2xl border border-orange-100/15 bg-[#1a2435] flex items-center p-2 gap-1">
        <button type="button" aria-label={`Volver a los sonidos: ${(name || t(sound as any))}`} onClick={onOpen} className="flex-1 min-w-0 flex items-center gap-3 text-left p-2 rounded-xl">
            <AudioLines size={20} className="shrink-0 text-orange-200"/>
            <span className="min-w-0"><span className="block text-sm text-orange-50 truncate">{(name || t(sound as any))}</span><span className="block text-[11px] text-slate-400">{playing?'Sonando':'En pausa'} · {remaining===null?'Sin límite':`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`}</span></span>
        </button>
        <button type="button" aria-label={playing?'Pausar nana':'Continuar nana'} onClick={onToggle} className="w-11 h-11 shrink-0 grid place-items-center rounded-xl bg-orange-100 text-slate-950">{playing?<Pause size={19}/>:<Play size={19}/>}</button>
        <button type="button" aria-label="Finalizar nana" onClick={onStop} className="w-11 h-11 shrink-0 grid place-items-center rounded-xl text-slate-400 hover:bg-white/5"><Square size={16}/></button>
    </section>;
};
