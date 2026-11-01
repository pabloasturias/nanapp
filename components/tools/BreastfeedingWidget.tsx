import { sameRecord } from '../../services/toolLogs';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, Square, History, Clock, Zap, Timer, Trash2, CheckCircle2, RefreshCw } from 'lucide-react';
import { useBabyToolData as useToolData } from '../../services/hooks/useBabyToolData';
import { BreastfeedingLog } from './types';
import { useLanguage } from '../../services/LanguageContext';
import { useRecordActions } from '../../services/hooks/useRecordActions';
import { useActivityTimer } from '../../services/hooks/useActivityTimer';
import { TimelineChart } from './visualizations/TimelineChart';
import { useBaby } from '../../services/BabyContext';

// --- Dashboard Component (Small Card content) ---
export const BreastfeedingDashboard: React.FC = () => {
  const { t } = useLanguage();
    const { logs } = useToolData<BreastfeedingLog>('breastfeeding');
    const { activeBaby } = useBaby();

    const latest = useMemo(() => {
        if (!logs.length) return null;
        if (!activeBaby) return logs[0];
        return logs.find(l => l.babyId === activeBaby.id) || logs.find(l => !l.babyId);
    }, [logs, activeBaby]);

    if (!latest) return <span className="opacity-60">Sin registros</span>;

    const timeSince = (timestamp: number) => {
        const diff = Date.now() - timestamp;
        const mins = Math.floor(diff / 60000);
        const hours = Math.floor(mins / 60);
        if (hours > 0) return `${hours}h ${mins % 60}m`;
        return `${mins} min`;
    };

    const nextSide = latest.side;
    const nextSideLabel = nextSide === 'L' ? t('tool_bf_left') : t('tool_bf_right');
    const sideColor = nextSide === 'L' ? 'text-pink-300' : 'text-purple-300';

    return (
        <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shadow-inner ${latest.side === 'L' ? 'bg-pink-500/20 text-pink-400' : 'bg-purple-500/20 text-purple-400'}`}>
                {latest.side === 'L' ? 'IZQ' : 'DER'}
            </div>
            <div className="flex flex-col">
                <div className="flex items-center gap-1 font-bold text-slate-300 mb-0.5 leading-none">
                    <span className="text-[9px] opacity-70 uppercase tracking-tighter">Última toma: </span>
                    <span className={`text-[11px] ${sideColor}`}>{nextSideLabel}</span>
                </div>
                <span className="text-[10px] opacity-40 italic">
                    {t('tool_bf_last')} {timeSince(latest.timestamp)}
                </span>
            </div>
        </div>
    );
};

// --- Full View Component (Modal Content) ---
export const BreastfeedingFull: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useLanguage();
    const { save, saving,error,setError,logs,removeLog } = useRecordActions<BreastfeedingLog>('breastfeeding');
    const { activeBaby } = useBaby();

    const timer=useActivityTimer(`nanapp_activity_breastfeeding_${activeBaby?.id??'unassigned'}`,'L');
    const [isTimerMode,setIsTimerMode]=useState(timer.state.firstAt!==null);
    const isActive=timer.state.firstAt!==null,isPaused=timer.state.startedAt===null;
    const [isManualEntry,setIsManualEntry]=useState<'L'|'R'|null>(null);
    const [manualMinutes,setManualMinutes]=useState(15);
    const side=(timer.state.mode==='R'?'R':'L') as 'L'|'R';
    const setSide=(value:'L'|'R')=>timer.setMode(value);
    const duration=timer.seconds;

    // Filter Logs for active Baby
    const babyLogs = useMemo(() => {
        if (!activeBaby) return logs;
        return logs.filter(l => !l.babyId || l.babyId === activeBaby.id);
    }, [logs, activeBaby]);

    const latestLog=babyLogs[0]??null;
    const handleStartTimer=(selectedSide:'L'|'R')=>{setSide(selectedSide);setIsTimerMode(true);timer.start();};
    const handleSaveManual=async()=>{
        if(!isManualEntry)return;
        if(await save({side:isManualEntry,durationSeconds:manualMinutes*60,manual:true,timestamp:Date.now()-manualMinutes*60000})){setIsManualEntry(null);}
    };
    const handleQuickLog=async(selectedSide:'L'|'R',mins:number)=>{
        if(await save({side:selectedSide,durationSeconds:mins*60,manual:true,timestamp:Date.now()-mins*60000}))onClose();
    };
    const handlePause=()=>timer.pause();
    const handleStop=async()=>{
        const seconds=timer.readSeconds();
        if(seconds<=0){setError('El cronómetro todavía no ha contado un segundo.');return;}
        if(await save({side,durationSeconds:seconds,manual:false,timestamp:timer.state.firstAt??Date.now()})){timer.reset();setIsTimerMode(false);}
    };
    const handleQuickSwitch=async()=>{
        const seconds=timer.readSeconds();
        if(seconds>0&&!await save({side,durationSeconds:seconds,manual:false,timestamp:timer.state.firstAt??Date.now()}))return;
        const next=side==='L'?'R':'L';timer.reset(next);timer.start();setIsTimerMode(true);
    };

    const handleDelete=(entry:BreastfeedingLog)=>removeLog(record=>sameRecord(record,entry));

    const formatTime = (secs: number) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    // Calculate logs for today manually
    const history = useMemo(() => {
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const endOfDay = new Date(now.getFullYear(),now.getMonth(),now.getDate()+1).getTime();
        return babyLogs.filter(l => l.timestamp >= startOfDay && l.timestamp < endOfDay);
    }, [babyLogs]);

    return (
        <div className="flex flex-col h-full bg-slate-950 overflow-y-auto">
            <div className="p-4 rounded-2xl border border-white/10 mx-4 text-sm text-slate-300">Los minutos anotados no miden la leche que recibe. Si hay dolor o dudas sobre las tomas, pide ayuda a su equipo de salud.</div>{error&&<p role="alert" className="p-4 text-sm text-red-200">{error}</p>}
            {isActive&&<p className="px-4 pt-3 text-xs text-slate-400">El cronómetro se conserva si sales de esta herramienta.</p>}
            {!isActive&&!isManualEntry&&<p className="p-5 text-center text-sm text-slate-300">{latestLog?`Última toma anotada: ${latestLog.side==='L'?'izquierda':'derecha'}. Elige el lado que quieras registrar.`:'Elige el lado para iniciar el cronómetro o anotar una toma anterior.'}</p>}

            {/* Main Controls Area */}
            <div className="flex-none min-h-[35vh] flex flex-col items-center justify-center p-4">
                
                {/* Timer Mode Overlay */}
                {isActive ? (
                    <div className="w-full flex flex-col items-center animate-[fade-in_0.3s]">
                        <div className={`px-4 py-1 rounded-full text-xs font-bold uppercase mb-6 border ${side === 'L' ? 'bg-pink-500/20 border-pink-500 text-pink-200' : 'bg-purple-500/20 border-purple-500 text-purple-200'}`}>
                            {side === 'L' ? t('tool_bf_left') : t('tool_bf_right')}
                        </div>
                        
                        {/* Circular Animated Progress Ring */}
                        <div className="relative w-56 h-56 flex flex-col items-center justify-center mb-6">
                            <svg className="absolute inset-0 w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="44" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="5" fill="transparent" />
                                <circle cx="50" cy="50" r="44" stroke={side === 'L' ? '#ec4899' : '#a855f7'} strokeWidth="5" fill="transparent"
                                        strokeDasharray="276.4" strokeDashoffset={0}
                                        strokeLinecap="round"
                                        className="transition-all duration-1000" />
                            </svg>
                            <div className="relative z-10 flex flex-col items-center">
                                <div className="text-5xl font-mono font-black text-white drop-shadow-md tracking-tight">
                                    {formatTime(duration)}
                                </div>
                                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-1">{isPaused?'En pausa':'Cronómetro en marcha'}</span>
                            </div>
                        </div>

                        <div className="flex flex-col items-center gap-1 opacity-70 mb-2">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Iniciada a las</span>
                            <span className="text-sm font-bold text-slate-300">
                                {new Date(timer.state.firstAt??Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                        <div className="flex items-center gap-6 mt-8">
                            <button aria-label="Guardar toma y terminar cronómetro" disabled={saving} onClick={()=>void handleStop()} className="w-16 h-16 bg-slate-800 text-slate-400 rounded-full border border-white/10 flex items-center justify-center hover:text-red-400 hover:border-red-500/50 transition-all">
                                <Square size={24} fill="currentColor" />
                            </button>
                            
                            {!isPaused ? (
                                <button aria-label="Pausar cronómetro de lactancia" onClick={handlePause} className="w-24 h-24 bg-amber-500/20 text-amber-500 rounded-full border border-amber-500/50 flex items-center justify-center hover:bg-amber-500/30 transition-all shadow-lg">
                                    <Pause size={36} fill="currentColor" />
                                </button>
                            ) : (
                                <button aria-label="Reanudar cronómetro de lactancia" onClick={() => handleStartTimer(side)} className="w-24 h-24 bg-emerald-500 text-white rounded-full shadow-xl shadow-emerald-500/30 flex items-center justify-center hover:scale-105 active:scale-95 transition-all">
                                    <Play size={36} fill="currentColor" className="ml-1" />
                                </button>
                            )}

                            <button aria-label="Guardar y cambiar de pecho" disabled={saving} onClick={()=>void handleQuickSwitch()} className="w-16 h-16 bg-blue-500/20 text-blue-400 rounded-full border border-blue-500/30 flex flex-col items-center justify-center hover:bg-blue-500/30 transition-all group">
                                <RefreshCw size={20} className="group-hover:rotate-180 transition-transform duration-500" />
                                <span className="text-[8px] font-bold mt-1 uppercase">{t('tool_bf_switch')}</span>
                            </button>
                        </div>
                    </div>
                ) : isManualEntry ? (
                    // Manual Entry Mode
                    <div className="w-full flex flex-col items-center animate-[fade-in_0.2s]">
                        <h3 className="text-xl font-bold text-white mb-6 font-['Outfit']">
                            {t('tool_bf_manual_add')} ({isManualEntry === 'L' ? t('tool_bf_left') : t('tool_bf_right')})
                        </h3>
                        <div className="text-5xl font-bold text-white mb-8 flex items-baseline gap-2">
                            {manualMinutes} <span className="text-xl text-slate-400">{t('unit_min')}</span>
                        </div>
                        <div className="flex gap-4 w-full max-w-xs mb-8">
                            {[5, 10, 15, 20].map(val => (
                                <button 
                                    key={val} 
                                    onClick={() => setManualMinutes(val)}
                                    className={`flex-1 py-3 rounded-xl font-bold transition-colors ${manualMinutes === val ? 'bg-orange-500 text-white' : 'bg-slate-800 text-slate-400 border border-white/5'}`}
                                >
                                    {val}m
                                </button>
                            ))}
                        </div>
                        <div className="flex gap-4 w-full max-w-xs">
                            <button onClick={() => setIsManualEntry(null)} className="flex-1 py-4 bg-slate-800 text-slate-300 rounded-2xl font-bold hover:bg-slate-700">Cancelar</button>
                            <button disabled={saving} onClick={()=>void handleSaveManual()} className="flex-1 py-4 bg-emerald-500 text-white rounded-2xl font-bold shadow-lg shadow-emerald-500/20 hover:bg-emerald-400">Guardar</button>
                        </div>
                    </div>
                ) : (                     // Selection Mode
                    <div className="w-full grid grid-cols-2 gap-6 max-w-sm">

                        {/* LEFT Side Control */}
                        <div className="flex flex-col gap-2.5">
                            <div className="text-center text-sm font-black text-pink-400 uppercase tracking-widest">{t('tool_bf_left')}</div>
                            <button
                                aria-label="Iniciar cronómetro izquierdo" onClick={() => handleStartTimer('L')}
                                className="h-32 rounded-[2.5rem] bg-gradient-to-br from-pink-500 to-rose-600 text-white flex flex-col items-center justify-center gap-2 shadow-lg shadow-pink-500/20 hover:from-pink-400 hover:to-rose-500 active:scale-95 transition-all border border-pink-400/30"
                            >
                                <Play size={36} fill="currentColor" className="ml-1" />
                                <span className="text-xs font-black uppercase tracking-wider">{t('tool_bf_timer')}</span>
                            </button>
                            
                            {/* Quick Track Row */}
                            <div className="flex gap-1.5 mt-1.5">
                                <button onClick={() => handleQuickLog('L', 10)} className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 border border-white/5 text-[10px] font-black text-pink-300 rounded-xl transition-all">+10m</button>
                                <button onClick={() => handleQuickLog('L', 15)} className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 border border-white/5 text-[10px] font-black text-pink-300 rounded-xl transition-all">+15m</button>
                            </div>
                            
                            <button
                                onClick={() => setIsManualEntry('L')}
                                className="h-10 rounded-xl border border-white/5 bg-slate-900 text-slate-400 flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
                            >
                                <Zap size={12} />
                                <span className="text-[10px] font-bold uppercase">Manual</span>
                            </button>
                        </div>

                        {/* RIGHT Side Control */}
                        <div className="flex flex-col gap-2.5">
                            <div className="text-center text-sm font-black text-purple-400 uppercase tracking-widest">{t('tool_bf_right')}</div>
                            <button
                                aria-label="Iniciar cronómetro derecho" onClick={() => handleStartTimer('R')}
                                className="h-32 rounded-[2.5rem] bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex flex-col items-center justify-center gap-2 shadow-lg shadow-purple-500/20 hover:from-purple-400 hover:to-indigo-500 active:scale-95 transition-all border border-purple-400/30"
                            >
                                <Play size={36} fill="currentColor" className="ml-1" />
                                <span className="text-xs font-black uppercase tracking-wider">{t('tool_bf_timer')}</span>
                            </button>
                            
                            {/* Quick Track Row */}
                            <div className="flex gap-1.5 mt-1.5">
                                <button onClick={() => handleQuickLog('R', 10)} className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 border border-white/5 text-[10px] font-black text-purple-300 rounded-xl transition-all">+10m</button>
                                <button onClick={() => handleQuickLog('R', 15)} className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 border border-white/5 text-[10px] font-black text-purple-300 rounded-xl transition-all">+15m</button>
                            </div>
                            
                            <button
                                onClick={() => setIsManualEntry('R')}
                                className="h-10 rounded-xl border border-white/5 bg-slate-900 text-slate-400 flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
                            >
                                <Zap size={12} />
                                <span className="text-[10px] font-bold uppercase">Manual</span>
                            </button>
                    </div>
                </div>
            )}
            </div>

            {/* Visualizer & History */}
            <div className="bg-slate-900/50 rounded-t-[2.5rem] border-t border-white/5 p-6 flex-1 flex flex-col min-h-0">
                <div className="shrink-0 mb-8">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                        Resumen 24h
                    </h3>
                    <TimelineChart events={
                        babyLogs.map(l => ({
                            timestamp: l.timestamp,
                            durationSeconds: l.durationSeconds,
                            color: l.side === 'L' ? 'bg-pink-500' : 'bg-purple-500',
                            label: l.side
                        }))
                    } />
                </div>

                <div className="flex-1">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <History size={12} />
                        Hoy
                    </h3>

                    <div className="space-y-3 pb-8">
                        {history.length === 0 ? (
                             <div className="flex flex-col items-center justify-center py-8 bg-slate-900/30 rounded-3xl border border-white/5 border-dashed">
                                 <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mb-3">
                                     <CheckCircle2 size={24} className="text-slate-500" />
                                 </div>
                                 <p className="text-slate-400 font-bold">Sin tomas hoy</p>
                             </div>
                        ) : (
                            history.map((log, i) => (
                                <div key={i} className="group flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shadow-inner ${log.side === 'L' ? 'bg-pink-500/20 text-pink-400' : 'bg-purple-500/20 text-purple-400'}`}>
                                            {log.side === 'L' ? 'I' : 'D'}
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-slate-200 flex items-center gap-2">
                                                {log.side === 'L' ? t('tool_bf_left') : t('tool_bf_right')}
                                                {log.manual && <span className="px-1.5 py-0.5 rounded-md bg-slate-800 text-[8px] text-slate-400 uppercase tracking-wide">Manual</span>}
                                            </p>
                                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                                <Clock size={10} />
                                                {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <p className="text-sm font-bold text-slate-300">
                                                {formatTime(log.durationSeconds)}
                                            </p>
                                        </div>
                                        <button 
                                            aria-label="Retirar toma de lactancia" onClick={() => handleDelete(log)}
                                            className="p-2 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-colors"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
