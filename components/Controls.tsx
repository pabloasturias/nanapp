import { SAFETY_COPY } from '../services/safetyNotice';
import React from 'react';
import { Play, Pause, Square, Plus, Minus, Clock, Volume2, VolumeX } from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import type { SoundOption } from '../types';
import { useLanguage } from '../services/LanguageContext';

interface ControlsProps {
    sound: SoundOption;
    voiceName?:string;
    firstListen?:boolean;
    onOpenSafety: () => void;
    isPlaying: boolean; isPaused: boolean;
    onPlay: () => void; onPause: () => void; onStop: () => void;
    timerDuration: number; timerRemaining: number | null;
    onAdjustTimer: (delta: number) => void;
    isTimerActive: boolean; onToggleTimerActive: () => void;
    onPresetTimer:(minutes:number)=>void;
    volume: number; isMuted: boolean;
    onVolumeChange: (value: number) => void; onToggleMute: () => void;
}

export const Controls: React.FC<ControlsProps> = props => {
    const { t } = useLanguage();
    const Icon = props.sound.Icon;
    const counting = props.isTimerActive && props.timerRemaining !== null && (props.isPlaying || props.isPaused);
    const seconds = Math.max(0, Math.ceil(props.timerRemaining ?? 0));
    const time = counting ? `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}` : `${props.timerDuration} min`;
    const action = props.isPlaying ? 'Pausar nana' : props.isPaused ? 'Continuar nana' : 'Escuchar nana';
    const haptic = () => { void Haptics.impact({style:ImpactStyle.Light}).catch(()=>{}); };
    return <section aria-label="Reproductor de nanas" className="nana-player rounded-[26px] border border-orange-100/15 bg-gradient-to-br from-[#202a3c] via-[#171f30] to-[#121a29] p-3 shadow-[0_12px_36px_-20px_rgba(0,0,0,0.7)]">
        <div className="nana-heading flex items-center gap-3 mb-2">
            <div aria-hidden="true" className="nana-emblem shrink-0 w-14 h-14 rounded-full grid place-items-center bg-orange-100/[0.08] text-orange-200 border border-orange-200/20"><Icon size={26} strokeWidth={1.4}/></div>
            <div className="min-w-0 flex-1"><p className="text-[10px] tracking-[0.16em] uppercase text-orange-100/65 mb-1">{props.isPlaying ? 'Vuestro momento de calma' : props.isPaused ? 'A vuestro ritmo' : 'Un ratito juntos'}</p>
                <h2 className="text-[23px] leading-tight font-medium text-orange-50 break-words">{props.voiceName || t(props.sound.id as any)}</h2>
                <p className="nana-description text-xs text-slate-400 mt-1">{props.isPlaying ? 'Sonando' : props.isPaused ? 'En pausa · continúa cuando quieras' : props.firstListen ? 'Pulsa Escuchar nana. El perfil y los registros pueden esperar.' : props.sound.description}</p>
            </div>
        </div>
        <div className="nana-actions flex items-stretch gap-2 mb-2">
            <button type="button" aria-label={action} onClick={()=>{haptic();props.isPlaying ? props.onPause() : props.onPlay();}}
                className="min-h-12 flex-1 rounded-2xl bg-[#f4dfbf] text-slate-950 flex items-center justify-center gap-3 text-sm font-semibold transition-colors hover:bg-orange-100 active:bg-orange-200">
                {props.isPlaying ? <Pause size={20} fill="currentColor"/> : <Play size={20} fill="currentColor"/>}{action}
            </button>
            <button type="button" aria-label="Finalizar nana" disabled={!props.isPlaying && !props.isPaused} onClick={()=>{haptic();props.onStop();}}
                className="w-12 min-h-12 shrink-0 grid place-items-center rounded-2xl border border-white/10 text-slate-300 hover:bg-white/5 disabled:opacity-25"><Square size={17}/></button>
        </div>
        <div className="nana-timer-row relative flex flex-wrap items-center gap-1 rounded-2xl bg-slate-950/30 border border-white/5 p-1">
            <details className="shrink-0 nana-timer-presets">
                <summary aria-label="Elegir duración" title="Elegir duración" className="w-12 h-12 list-none grid place-items-center cursor-pointer rounded-xl text-orange-100/70 hover:bg-white/5"><Clock aria-hidden="true" size={17}/></summary>
                <div className="absolute top-full left-0 right-0 z-30 mt-2 p-3 rounded-2xl border border-slate-600 bg-[#172134] shadow-xl">
                    <p className="text-xs text-slate-300 mb-2">Apagado automático</p>
                    <div className="grid grid-cols-4 gap-2">{[15,30,45,60].map(minutes=><button key={minutes} type="button" onClick={event=>{props.onPresetTimer(minutes);event.currentTarget.closest('details')?.removeAttribute('open');}} className="min-h-11 rounded-xl border border-slate-600 text-xs text-orange-50">{minutes} min</button>)}</div>
                    <p className="text-xs text-slate-400 mt-2">{props.isPaused?'El tiempo está detenido durante la pausa.':props.isPlaying?'El contador muestra lo que queda.':'La cuenta empieza al escuchar.'}</p>
                </div>
            </details>
            <span className="text-[11px] text-slate-400 flex-1 leading-tight">{props.isTimerActive ? 'Apagado' : 'Duración'}</span>
            <button type="button" aria-label="Reducir temporizador cinco minutos" disabled={!props.isTimerActive || props.timerDuration<=10} onClick={()=>props.onAdjustTimer(-5)} className="w-12 h-12 shrink-0 grid place-items-center rounded-xl text-slate-300 hover:bg-white/5 disabled:opacity-25"><Minus size={15}/></button>
            <button type="button" aria-label={props.isTimerActive ? 'Desactivar temporizador' : 'Activar temporizador'} aria-pressed={props.isTimerActive} onClick={props.onToggleTimerActive} className="min-h-12 min-w-16 px-1 text-sm tabular-nums text-orange-100 font-medium rounded-xl hover:bg-white/5">{props.isTimerActive ? time : 'Sin límite'}</button>
            <button type="button" aria-label="Ampliar temporizador cinco minutos" disabled={!props.isTimerActive} onClick={()=>props.onAdjustTimer(5)} className="w-12 h-12 shrink-0 grid place-items-center rounded-xl text-slate-300 hover:bg-white/5 disabled:opacity-25"><Plus size={15}/></button>
        </div>
        <div className="nana-volume-row flex items-center gap-2 mt-2">
            <button type="button" aria-label={props.isMuted ? 'Activar sonido' : 'Silenciar sonido'} aria-pressed={props.isMuted} onClick={props.onToggleMute} className="grid place-items-center w-10 h-9 shrink-0 rounded-xl text-slate-400 hover:bg-white/5">{props.isMuted || props.volume===0 ? <VolumeX size={17}/> : <Volume2 size={17}/>}</button>
            <input aria-label="Volumen de la nana" aria-valuetext={props.isMuted ? 'Silenciado' : `${Math.round(props.volume*100)} %`} type="range" min="0" max="1" step="0.01" value={props.volume} onChange={event=>{props.onVolumeChange(Number(event.target.value));if(props.isMuted)props.onToggleMute();}} className="nana-volume flex-1 min-w-0"/>
            <span className="text-[11px] tabular-nums text-slate-400 w-9 text-right">{props.isMuted ? '—' : `${Math.round(props.volume*100)} %`}</span>
        </div>
        <button type="button" onClick={props.onOpenSafety} className="w-full text-left text-[11px] leading-relaxed text-orange-100/80 mt-1 py-1">{SAFETY_COPY.short}. <span className="underline underline-offset-2">Cuidados</span></button>
    </section>;
};
