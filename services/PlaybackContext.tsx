import React, { createContext, useContext } from 'react';
import { AudioLines, Pause, Play, Square } from 'lucide-react';
export const PlaybackContext=createContext<{name:string;playing:boolean;onToggle:()=>void;onStop:()=>void}|null>(null);
export const PlaybackShortcut:React.FC=()=>{
    const playback=useContext(PlaybackContext);
    if(!playback)return null;
    return <details className="relative shrink-0"><summary aria-label="Controles de la nana" className="list-none w-11 h-11 grid place-items-center rounded-xl cursor-pointer text-orange-100 border border-orange-100/20"><AudioLines size={20}/></summary>
        <div className="absolute top-full right-0 mt-2 z-[150] w-64 p-4 rounded-2xl bg-slate-900 border border-slate-600 shadow-2xl"><p className="text-sm text-orange-50 break-words">{playback.name}</p><p className="text-xs text-slate-400 mb-3">{playback.playing?'Sonando':'En pausa'}</p><div className="flex gap-2"><button type="button" aria-label={playback.playing?'Pausar nana':'Continuar nana'} onClick={playback.onToggle} className="app-button-primary flex-1 flex items-center justify-center gap-2">{playback.playing?<Pause size={17}/>:<Play size={17}/>} {playback.playing?'Pausar':'Continuar'}</button><button type="button" aria-label="Finalizar nana" onClick={playback.onStop} className="app-button-secondary"><Square size={16}/></button></div></div>
    </details>;
};
