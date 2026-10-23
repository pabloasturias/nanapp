import { RecordDialog } from '../RecordDialog';
import { sameRecord } from '../../services/toolLogs';
import { useRecordActions } from '../../services/hooks/useRecordActions';
import { localInputDate,parseRecordDate } from '../../services/recordDates';
import { NativeStorage } from '../../services/StorageService';
import React, { useState, useMemo } from 'react';
import { Pill, Check, Clock, History, Plus, Trash2, TrendingUp, Bell, BellOff, Edit2, X, Calculator, AlertTriangle } from 'lucide-react';
import { useBabyToolData as useToolData } from '../../services/hooks/useBabyToolData';
import { MedsLog, GrowthLog } from './types';
import { useBaby } from '../../services/BabyContext';
import { LastDaysChart } from './visualizations/LastDaysChart';
import { TimelineChart } from './visualizations/TimelineChart';
import { useLanguage } from '../../services/LanguageContext';
import { useTreatments } from '../../services/hooks/useTreatments';
import { Treatment } from '../../services/treatments';


export const MedsDashboard: React.FC = () => {
  const { t } = useLanguage();
    const { logs } = useToolData<MedsLog>('meds');
    const { activeBaby } = useBaby();
    const { treatments } = useTreatments();

    const { latest, nextDose } = useMemo(() => {
        const babyLogs = !activeBaby ? logs : logs.filter(l => !l.babyId || l.babyId === activeBaby.id);
        const l = babyLogs.length > 0 ? babyLogs[0] : null;


        // Find next scheduled dose
        
        let next: { name: string; time: number } | null = null;
        treatments.forEach(t => {
            if (t.frequency && t.frequency.endsWith('h')) {
                const hours = parseInt(t.frequency);
                const last = babyLogs.find(log => log.medName === t.name);
                if (last) {
                    const due = last.timestamp + (hours * 3600000);
                    if (!next || due < next.time) {
                        next = { name: t.name, time: due };
                    }
                }
            }
        });

        return { latest: l, nextDose: next };
    }, [logs, activeBaby, treatments]);

    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
                <div className="text-[10px] text-slate-400">
                    {latest ? 'Última anotación' : 'Sin registros'}
                </div>
                {nextDose && nextDose.time > Date.now() && (
                    <div className="text-[9px] font-black text-blue-400 bg-blue-500/10 px-1.5 rounded flex items-center gap-1">
                        <Clock size={8} /> {Math.ceil((nextDose.time - Date.now()) / 3600000)}h
                    </div>
                )}
            </div>
            {latest && (
                <span className="text-[10px] opacity-70 truncate">
                    {latest.medName}: {new Date(latest.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                </span>
            )}
        </div>
    );
};



const COLORS = [
    'text-pink-400 bg-pink-500/10 border-pink-500/20',
    'text-blue-400 bg-blue-500/10 border-blue-500/20',
    'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    'text-amber-400 bg-amber-500/10 border-amber-500/20',
    'text-purple-400 bg-purple-500/10 border-purple-500/20',
];

export const MedsFull: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useLanguage();
    const {save,saving,error,setError,reset,logs,removeLog}=useRecordActions<MedsLog>('meds');
    const [pendingTreatment,setPendingTreatment]=useState<Treatment|null>(null);
    const [doseDate,setDoseDate]=useState(()=>localInputDate(Date.now(),true));
    const { activeBaby } = useBaby();

    // Treatments Configuration State
    const { treatments, setTreatments } = useTreatments();
    const [showConfig, setShowConfig] = useState(false);

    // New Treatment Form
    const [newName, setNewName] = useState('');
    const [newDose, setNewDose] = useState('');


    // Filter logs for active baby
    const babyLogs = useMemo(() => {
        if (!activeBaby) return logs;
        return logs.filter(l => !l.babyId || l.babyId === activeBaby.id);
    }, [logs, activeBaby]);

    // Add Log
    const handleTake=(treatment:Treatment)=>{reset();setPendingTreatment(treatment);setDoseDate(localInputDate(Date.now(),true));};
    const confirmTake=async()=>{
        if(!pendingTreatment)return;const timestamp=parseRecordDate(doseDate);
        if(timestamp===null){setError('Elige una fecha y hora válidas, que no estén en el futuro.');return;}
        if(await save({timestamp,medName:pendingTreatment.name,dose:pendingTreatment.dose,babyId:activeBaby?.id}))setPendingTreatment(null);
    };

    const [newFrequency, setNewFrequency] = useState('');
    const handleAddTreatment = () => {
        if (!newName.trim()) return;
        const newTreatment: Treatment = {
            id: Date.now().toString(),
            name: newName.trim(),
            dose: newDose.trim(),
            frequency: newFrequency.trim(),
            notify: false,
            color: COLORS[treatments.length % COLORS.length]
        };
        setTreatments(current => [...current, newTreatment]);
        setNewName('');
        setNewDose('');setNewFrequency('');
        setShowConfig(false);
    };

    const handleDeleteTreatment = (id: string) => {
        setTreatments(prev => prev.filter(t => t.id !== id));
    };

    // Visualization Data
    const timelineEvents = useMemo(() => {
        return babyLogs.map(log => {
            // Try to match color from treatment
            const treatment = treatments.find(t => t.name === log.medName);
            const colorClass = treatment ? treatment.color.split(' ')[1].replace('/10', '/50') : 'bg-slate-500';

            return {
                timestamp: log.timestamp,
                type: 'event' as const,
                label: log.medName,
                color: colorClass
            };
        });
    }, [babyLogs, treatments]);

    return (
        <div className="flex flex-col h-full bg-slate-900">

            {/* Header / Config Toggle */}
            <div className="p-4 flex justify-between items-center border-b border-white/5">
                <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Tratamientos Activos</h2>
                <button
                    onClick={() => setShowConfig(!showConfig)}
                    className={`p-2 rounded-full transition-colors ${showConfig ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-500'}`}
                >
                    {showConfig ? <X size={18} /> : <Edit2 size={18} />}
                </button>
            </div>

            {/* Config Panel */}
            {showConfig && (
                <div className="p-4 bg-slate-800/80 border-b border-white/5 animate-in slide-in-from-top-2 space-y-4">
                    <div className="space-y-3">
                        <input
                            value={newName}
                            onChange={e => setNewName(e.target.value)}
                            placeholder="Nombre del tratamiento indicado"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none"
                        />
                        <div className="flex gap-2">
                            <input
                                value={newDose}
                                onChange={e => setNewDose(e.target.value)}
                                placeholder="Dosis indicada por tu profesional"
                                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none"
                            />
                            <select 
                                value={newFrequency}
                                onChange={e => setNewFrequency(e.target.value)}
                                className="bg-slate-900 border border-slate-700 rounded-lg p-3 text-white outline-none"
                            >
                                <option value="">Sin horario</option>
                                <option value="4h">Cada 4h</option>
                                <option value="6h">Cada 6h</option>
                                <option value="8h">Cada 8h</option>
                                <option value="12h">Cada 12h</option>
                                <option value="24h">Cada 24h</option>
                            </select>
                        </div>
                    </div>
                    
                    <div className="flex items-center justify-between">
                        <p className="text-xs text-slate-400">Registro manual, sin avisos automáticos.</p>
                        <button
                            onClick={handleAddTreatment}
                            disabled={!newName}
                            className="bg-blue-600 text-white px-6 py-2 rounded-xl font-bold text-sm disabled:opacity-50 shadow-lg shadow-blue-900/40"
                        >
                            Añadir
                        </button>
                    </div>

                    <p className="text-xs text-slate-400">Anota únicamente las indicaciones de tu profesional sanitario. Nanapp no calcula dosis ni recomienda tratamientos.</p>
                </div>
            )}

            {/* Treatments List */}
            <div className="p-4 grid grid-cols-1 gap-3 shrink-0">
                {treatments.map(t => {
                    const lastLog = babyLogs.find(l => l.medName === t.name); // Logs are usually sorted new to old? Check useToolData. Defaults to append.
                    // Actually useToolData append adds to end. So last log is at end? 
                    // Wait, useToolData 'logs' usually aren't sorted by default unless the tool does it. 
                    // Let's assume we find the latest by sorting or finding.
                    const lastTaken = babyLogs.filter(l => l.medName === t.name).sort((a, b) => b.timestamp - a.timestamp)[0];
                    const isTakenToday = lastTaken && new Date(lastTaken.timestamp).toDateString() === new Date().toDateString();

                    return (
                        <div key={t.id} className={`flex items-center justify-between p-4 rounded-xl border ${t.color}`}>
                            <div className="flex items-center gap-4">
                                <div>
                                    <h3 className="font-bold text-base">{t.name}</h3>
                                    <p className="text-xs opacity-70 flex items-center gap-1">
                                        {t.dose}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <button
                                    aria-label={`Anotar toma de ${t.name}`} onClick={() => handleTake(t)}
                                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors active:scale-95"
                                >
                                    <Plus size={20} />
                                </button>
                                <div className="text-right">
                                    {isTakenToday ? (
                                        <span className="text-[10px] font-bold opacity-60 flex items-center justify-end gap-1">
                                            <Check size={10} /> Hoy
                                        </span>
                                    ) : (
                                        <span className="text-[10px] font-bold opacity-70">Sin registro hoy</span>
                                    )}
                                    {lastTaken && (
                                        <p className="text-[10px] opacity-50">
                                            Hace {Math.floor((Date.now() - lastTaken.timestamp) / 3600000)}h
                                        </p>
                                    )}
                                </div>

                                {showConfig && (
                                    <button
                                        aria-label={`Retirar tratamiento ${t.name}`} onClick={() => handleDeleteTreatment(t.id)}
                                        className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
                {treatments.length === 0 && !showConfig && (
                    <div className="text-center py-8 text-slate-500 text-sm">
                        <p>No hay tratamientos configurados.</p>
                        <button onClick={() => setShowConfig(true)} className="text-blue-400 underline mt-1">Configurar ahora</button>
                    </div>
                )}
            </div>

            {/* Visualization */}
            <div className="flex-1 overflow-hidden flex flex-col pt-4 border-t border-white/5 bg-slate-900/50">
                <h3 className="px-4 text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                    <TrendingUp size={12} />
                    {t('meds_evolution_48h')}
                </h3>
                <div className="flex-1 px-4 min-h-[100px]">
                    <TimelineChart events={timelineEvents} />
                </div>

                {/* Raw History List */}
                <div className="flex-1 overflow-y-auto px-4 pb-6 mt-4">
                    <div className="space-y-2">
                        {[...babyLogs].sort((a, b) => b.timestamp - a.timestamp).map((l, i) => (
                            <div key={i} className="flex justify-between items-center text-xs text-slate-400 py-2 border-b border-white/5">
                                <span>{l.medName}<span className="block text-slate-400 mt-1">{l.dose}</span></span>
                                <span>{new Date(l.timestamp).toLocaleString()}</span>
                                <button type="button" aria-label={`Retirar toma de ${l.medName}`} onClick={()=>removeLog(record=>sameRecord(record,l))} className="p-3 text-slate-400"><Trash2 size={16}/></button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {pendingTreatment&&<RecordDialog title="Confirmar toma anotada" onClose={()=>!saving&&setPendingTreatment(null)} onSave={()=>void confirmTake()} saving={saving} saveLabel="Confirmar registro"><p className="text-lg text-orange-50">{pendingTreatment.name}</p><p className="text-sm text-slate-300">Dosis que tienes anotada: {pendingTreatment.dose||'sin especificar'}</p><label className="block text-sm text-slate-300">Cuándo se tomó<input aria-label="Fecha y hora de la toma de medicamento" type="datetime-local" max={localInputDate(Date.now(),true)} value={doseDate} onChange={event=>setDoseDate(event.target.value)} className="app-input mt-2"/></label><p className="text-xs text-slate-400">Este registro conserva la pauta que tú has escrito. No calcula ni modifica dosis.</p>{error&&<p role="alert" className="text-sm text-red-200">{error}</p>}</RecordDialog>}
        </div>
    );
};
