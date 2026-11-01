import { GuideTip } from '../CareNotice';
import { useActivityTimer } from '../../services/hooks/useActivityTimer';
import { useRecordActions } from '../../services/hooks/useRecordActions';
import { useBaby } from '../../services/BabyContext';
import React, { useState, useMemo, useEffect } from 'react';
import { NativeStorage } from '../../services/StorageService';
import { sameRecord } from '../../services/toolLogs';
import { localInputDate,parseRecordDate } from '../../services/recordDates';
import { RecordDialog } from '../RecordDialog';
import { Droplets, Minus, Plus, Activity, Calendar, Play, StopCircle, Clock, Package, TrendingUp } from 'lucide-react';
import { useBabyToolData as useToolData } from '../../services/hooks/useBabyToolData';
import { PumpingLog } from './types';
import { useLanguage } from '../../services/LanguageContext';

export const PumpingDashboard: React.FC = () => {
  const { t } = useLanguage();
    const { logs } = useToolData<PumpingLog>('pumping');

    // Recent 24h total
    const total24h = useMemo(() => {
        const cutoff = Date.now() - 24 * 60 * 60 * 1000;
        return logs
            .filter(l => l.timestamp > cutoff)
            .reduce((acc, curr) => acc + (curr.amountMl || 0), 0);
    }, [logs]);

    // Cumulative recorded volume is not the amount currently stored.
    const stockTotal = useMemo(() => {
        return logs.reduce((acc, curr) => acc + (curr.amountMl || 0), 0);
    }, [logs]);

    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
                <span className="font-bold text-violet-200">
                    {total24h} ml
                </span>
                <div className="text-[9px] font-black text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-1 rounded">
                    <Package size={8} /> {stockTotal}
                </div>
            </div>
            <span className="text-[10px] opacity-70">
                Últimas 24 h / Total anotado
            </span>
        </div>
    );
};

export const PumpingFull: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useLanguage();
    const {save,saving,error,setError,reset,logs,removeLog}=useRecordActions<PumpingLog>('pumping');
    const {activeBaby}=useBaby();
    const amountKey=`nanapp_pumping_amount_${activeBaby?.id??'unassigned'}`;
    const [amount,setAmount]=useState(()=>{const saved=Number(NativeStorage.getItem(amountKey));return Number.isFinite(saved)&&saved>0?saved:0;});
    useEffect(()=>{NativeStorage.setItem(amountKey,String(amount));},[amountKey,amount]);
    const [editing,setEditing]=useState<PumpingLog|null>(null),[editAmount,setEditAmount]=useState(''),[editDate,setEditDate]=useState('');
    const timer=useActivityTimer(`nanapp_activity_pumping_${activeBaby?.id??'unassigned'}`,'double');
    const isTimerRunning=timer.state.startedAt!==null,seconds=timer.seconds;
    const side=(['left','right','double'].includes(timer.state.mode)?timer.state.mode:'double') as 'left'|'right'|'double';
    const setSide=(value:'left'|'right'|'double')=>timer.setMode(value);
    const setIsTimerRunning=(running:boolean)=>running?timer.start():timer.pause();

    const formatTime = (s: number) => {
        const m = Math.floor(s / 60);
        const sec = s % 60;
        return `${m}:${sec.toString().padStart(2, '0')}`;
    };

    const handleSave=async()=>{
        if(!Number.isFinite(amount)||amount<=0){setError('Introduce la cantidad extraída, mayor que cero.');return;}
        if(await save({timestamp:timer.state.firstAt??Date.now(),durationSeconds:timer.readSeconds(),amountMl:amount,side})){timer.reset();setAmount(0);onClose();}
    };
    const saveEdit=async()=>{
        if(!editing)return;const quantity=Number(editAmount),timestamp=parseRecordDate(editDate);
        if(!Number.isFinite(quantity)||quantity<=0||timestamp===null||activeBaby&&timestamp<activeBaby.birthDate){setError('Revisa la cantidad y la fecha de la extracción.');return;}
        if(await save({...editing,amountMl:quantity,timestamp},editing))setEditing(null);
    };

    // Stats Calculation
    const { stat24h, stat3d, stat7d, dailyChart } = useMemo(() => {
        const now = Date.now();
        const oneDay = 24 * 3600 * 1000;

        const sumAmounts = (filterFn: (l: PumpingLog) => boolean) =>
            logs.filter(filterFn).reduce((acc, l) => acc + l.amountMl, 0);

        const s24h = sumAmounts(l => l.timestamp > now - oneDay);
        const s3d = sumAmounts(l => l.timestamp > now - 3 * oneDay); // Total in last 3 days
        const s7d = sumAmounts(l => l.timestamp > now - 7 * oneDay); // Total in last 7 days

        // Last 10 days evolution
        const chart = [];
        for (let i = 9; i >= 0; i--) {
            const dayStart = new Date();
            dayStart.setDate(dayStart.getDate() - i);
            dayStart.setHours(0, 0, 0, 0);
            const dayEnd = new Date(dayStart);
            dayEnd.setHours(23, 59, 59, 999);

            const dayLogs = logs.filter(l => l.timestamp >= dayStart.getTime() && l.timestamp <= dayEnd.getTime());

            let left = 0;
            let right = 0;

            dayLogs.forEach(l => {
                const val = l.amountMl;
                if (l.side === 'left' || l.side === 'L') left += val;
                else if (l.side === 'right' || l.side === 'R') right += val;
                else {
                    left += val / 2;
                    right += val / 2;
                }
            });

            chart.push({
                date: dayStart.getDate(), // Day of month
                dayName: dayStart.toLocaleDateString([], { weekday: 'narrow' }),
                left,
                right,
                total: left + right
            });
        }

        return { stat24h: s24h, stat3d: s3d, stat7d: s7d, dailyChart: chart };
    }, [logs]);

    const maxChartVal = Math.max(...dailyChart.map(d => d.total), 100); // Scale

    return (
        <div className="flex flex-col h-full bg-slate-950 overflow-y-auto">
            {error&&<p role="alert" className="p-4 text-sm text-red-200">{error}</p>}


            {/* Timer Section */}
            <div className="p-6 pb-2 flex flex-col items-center border-b border-white/5">
                <div className="text-4xl font-mono font-light text-violet-200 mb-4">{formatTime(seconds)}</div>
                <button 
                    onClick={() => setIsTimerRunning(!isTimerRunning)}
                    className={`flex items-center gap-3 px-8 py-3 rounded-2xl font-bold uppercase tracking-widest text-xs transition-all ${isTimerRunning ? 'bg-red-500/20 text-red-400 border border-red-500/40' : 'bg-violet-600 text-white shadow-lg shadow-violet-900/40'}`}
                >
                    {isTimerRunning ? <StopCircle size={18} /> : <Play size={18} />}
                    {isTimerRunning ? 'Parar' : 'Iniciar cronómetro'}
                </button>
            </div>

            {/* Input Section */}
            <div className="p-6 pb-2 space-y-6">
                {/* Amount */}
                <div className="flex flex-col items-center">
                    <span className="text-[10px] font-black text-violet-400 uppercase tracking-widest mb-4">{t('tool_pumping_amount_collected')}</span>
                    <div className="flex items-center gap-6">
                        <button
                            aria-label="Reducir cantidad extraída" onClick={() => setAmount(a => Math.max(0, a - 10))}
                            className="w-12 h-12 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center hover:bg-slate-700 active:scale-95 transition-all"
                        >
                            <Minus size={20} />
                        </button>
                        <div className="text-center w-32">
                            <input aria-label="Cantidad extraída en mililitros" type="number" min="0" step="any" inputMode="decimal" value={amount} onChange={event=>setAmount(Number(event.target.value))} className="app-input text-center text-2xl"/>
                            <span className="text-base font-bold text-slate-500 ml-1">ml</span>
                        </div>
                        <button
                            aria-label="Aumentar cantidad extraída" onClick={() => setAmount(a => a + 10)}
                            className="w-12 h-12 rounded-full bg-violet-600 text-white flex items-center justify-center hover:bg-violet-500 shadow-lg shadow-violet-900/50 active:scale-95 transition-all"
                        >
                            <Plus size={20} />
                        </button>
                    </div>
                </div>

                {/* Breast Selection */}
                <div className="bg-slate-900 p-1.5 rounded-2xl flex relative">
                    {/* Sliding Background - Simplified with absolute positioning or just condtional styles */}
                    <button
                        onClick={() => setSide('left')}
                        className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${side === 'left' ? 'bg-pink-500 text-white shadow-lg' : 'text-slate-500 hover:text-pink-400'}`}
                    >
                        Izq
                    </button>
                    <button
                        onClick={() => setSide('double')}
                        className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${side === 'double' ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
                    >
                        Ambos
                    </button>
                    <button
                        onClick={() => setSide('right')}
                        className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${side === 'right' ? 'bg-purple-500 text-white shadow-lg' : 'text-slate-500 hover:text-purple-400'}`}
                    >
                        Der
                    </button>
                </div>

                <button
                    disabled={saving} onClick={()=>void handleSave()}
                    className="w-full py-4 rounded-xl font-bold text-lg bg-slate-200 text-slate-900 shadow-lg hover:bg-white transition-all active:scale-[0.98]"
                >
                    Guardar
                </button>
            </div>

            {/* Stats Cards */}
            <div className="px-6 py-4 grid grid-cols-2 gap-3">
                <div className="bg-slate-900 border border-white/5 p-3 rounded-xl flex items-center justify-between">
                    <span className="text-[10px] uppercase text-slate-500 font-bold">24h</span>
                    <span className="text-lg font-bold text-white">{stat24h}<span className="text-xs text-slate-500 ml-0.5">ml</span></span>
                </div>
                <div className="bg-slate-900 border border-white/5 p-3 rounded-xl flex items-center justify-between">
                    <span className="text-[10px] uppercase text-slate-500 font-bold">{t('period_7_days_label')}</span>
                    <span className="text-lg font-bold text-white">{stat7d}<span className="text-xs text-slate-500 ml-0.5">ml</span></span>
                </div>
                <div className="col-span-2 bg-slate-900 border border-white/5 p-4 rounded-xl space-y-2"><h3 className="text-sm text-slate-300">Lo que anotaste · últimos 7 días</h3>{(['left','right','double'] as const).map(value=><p key={value} className="text-sm text-slate-400">{value==='left'?'Izquierdo':value==='right'?'Derecho':'Ambos'}: {logs.filter(log=>log.side===value&&log.timestamp>=Date.now()-7*86400000).reduce((sum,log)=>sum+log.amountMl,0)} ml</p>)}<p className="text-xs text-slate-400">Los registros de ambos pechos se conservan juntos, sin estimar cuánto corresponde a cada uno.</p></div>
            </div>

            {/* Chart */}
            <div className="flex-1 px-6 pb-6 min-h-[200px]">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">{t('pumping_evolution_10_days')}</h3>
                <div className="h-40 flex items-end justify-between gap-2">
                    {dailyChart.map((d, i) => {
                        const heightPct = d.total > 0 ? (d.total / maxChartVal) * 100 : 0;
                        const leftShare = d.total > 0 ? (d.left / d.total) * 100 : 0;
                        const rightShare = d.total > 0 ? (d.right / d.total) * 100 : 0;

                        return (
                            <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                                {/* Tooltip */}
                                <div className="absolute bottom-full mb-2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10 border border-white/10">
                                    {Math.round(d.total)} ml
                                </div>

                                <div className="w-full bg-purple-400 rounded-t-sm" style={{height:`${Math.max(heightPct,2)}%`}} aria-hidden="true"/>
                                <span className={`text-[9px] font-bold ${i === 9 ? 'text-white' : 'text-slate-600'}`}>
                                    {d.dayName}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
            <div className="px-5 pb-4"><p className="text-xs text-slate-400 mb-3">El volumen extraído anotado no mide la producción total ni la leche que toma el bebé al pecho.</p><GuideTip id="milk_storage" title="Cómo conservar la leche extraída"/></div><section className="px-5 pb-6 space-y-3"><h3 className="text-lg text-orange-50">Extracciones anotadas</h3>{!logs.length?<p className="text-sm text-slate-400">Aquí verás cada extracción, su fecha y la duración que hayas cronometrado.</p>:logs.map(log=><div key={log.id??log.timestamp} className="p-4 rounded-2xl border border-white/10 bg-slate-900 text-sm"><p className="text-orange-50">{log.amountMl} ml · {log.side==='left'?'Izquierdo':log.side==='right'?'Derecho':'Ambos'}</p><p className="text-slate-400 mt-1">{new Date(log.timestamp).toLocaleString('es-ES')} · {log.durationSeconds?formatTime(log.durationSeconds):'Sin tiempo anotado'}</p><div className="flex gap-3 mt-2"><button type="button" className="app-button-secondary text-xs" onClick={()=>{reset();setEditing(log);setEditAmount(String(log.amountMl));setEditDate(localInputDate(log.timestamp,true));}}>Editar extracción</button><button type="button" className="app-button-secondary text-xs" onClick={()=>removeLog(record=>sameRecord(record,log))}>Retirar extracción</button></div></div>)}</section>
            {editing&&<RecordDialog title="Editar extracción" onClose={()=>!saving&&setEditing(null)} onSave={()=>void saveEdit()} saving={saving} saveLabel="Guardar cambios"><label className="block text-sm text-slate-300">Cantidad (ml)<input aria-label="Cantidad de la extracción guardada" type="number" min="0" step="any" value={editAmount} onChange={event=>setEditAmount(event.target.value)} className="app-input mt-2"/></label><label className="block text-sm text-slate-300">Fecha y hora<input aria-label="Fecha de la extracción guardada" type="datetime-local" max={localInputDate(Date.now(),true)} value={editDate} onChange={event=>setEditDate(event.target.value)} className="app-input mt-2"/></label>{error&&<p role="alert" className="text-sm text-red-200">{error}</p>}</RecordDialog>}

        </div>
    );
};
