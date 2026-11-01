import { ProfileNeeded } from './ToolEmptyState';
import { sameRecord } from '../../services/toolLogs';
import { useRecordActions } from '../../services/hooks/useRecordActions';
import { parseRecordDate,localInputDate } from '../../services/recordDates';
import React, { useState, useEffect, useMemo } from 'react';
import { Syringe, Check, Calendar, ChevronRight, Plus, FlaskConical } from 'lucide-react';
import { useBabyToolData as useToolData } from '../../services/hooks/useBabyToolData';
import { VaccineLog } from './types';
import { useBaby } from '../../services/BabyContext';
import { useLanguage } from '../../services/LanguageContext';

const COMMON_VACCINES = ['Hexavalente','Neumococo','Rotavirus','Meningococo B','Meningococo ACWY','Triple vírica','Varicela','Gripe','VPH'].map((label,index)=>({id:String(index),label,desc:'Nombre orientativo para completar el registro'}));

export const VaccinesDashboard:React.FC=()=>{
    const {logs}=useToolData<VaccineLog>('vaccines');
    return <span>{logs.length?`${logs.length} administraciones anotadas`:'Su cartilla, con las fechas que anotes'}</span>;
};

export const VaccinesFull: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useLanguage();
    const {save,saving,error:recordError,logs,removeLog}=useRecordActions<VaccineLog>('vaccines');
    const [editing,setEditing]=useState<VaccineLog|null>(null);
    const { activeBaby, babies, setActiveBabyId } = useBaby();

    const [viewBabyId, setViewBabyId] = useState<string | null>(activeBaby?.id || null);
    const [vaccineName, setVaccineName] = useState('');
    const [doseNumber,setDoseNumber]=useState(''),[batch,setBatch]=useState(''),[center,setCenter]=useState('');
    const [reactionNote, setReactionNote] = useState('');
    const [date, setDate] = useState(() => {
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        return now.toISOString().slice(0, 16);
    });

    useEffect(() => {
        if (activeBaby) setViewBabyId(activeBaby.id);
    }, [activeBaby]);

    const currentBaby = activeBaby || babies[0];

    const babyLogs = useMemo(() => {
        if (!currentBaby) return [];
        return logs.filter(l => !l.babyId || l.babyId === currentBaby.id);
    }, [logs, currentBaby]);

    const [saveError,setSaveError]=useState('');
    const handleAdd = async () => {
        if (!vaccineName.trim() || !date || !currentBaby) return;

        const timestamp=parseRecordDate(date);
        if(timestamp===null||timestamp<currentBaby.birthDate){setSaveError('Elige una fecha entre su nacimiento y ahora.');return;}
        if(doseNumber&&(!Number.isInteger(Number(doseNumber))||Number(doseNumber)<1)){setSaveError('El número de dosis debe ser entero y positivo, o puedes dejarlo sin indicar.');return;}
        setSaveError('');
        if(!await save({
            timestamp,
            vaccineName: vaccineName.trim(),doseNumber:doseNumber?Number(doseNumber):undefined,batch:batch.trim(),center:center.trim(),
            note: reactionNote.trim() || undefined,
            babyId: currentBaby.id
        },editing))return;
        setEditing(null);

        setVaccineName('');setDoseNumber('');setBatch('');setCenter('');
        setReactionNote('');
        // Reset date to now? Or keep? Reset is safer to avoid accidental duplicates
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        setDate(now.toISOString().slice(0, 16));

        if (navigator.vibrate) navigator.vibrate(50);
    };

    const sortedLogs = [...babyLogs].sort((a, b) => b.timestamp - a.timestamp);

    if(!currentBaby)return <ProfileNeeded/>;
    return (
        <div className="flex flex-col h-full bg-slate-950 relative">
            {(saveError||recordError)&&<p role="alert" className="p-4 text-sm text-red-200">{saveError||recordError}</p>}

            {/* Sticky Header: Baby Selector */}
            <div className="bg-slate-900/95 backdrop-blur-md border-b border-white/5 pb-2 sticky top-0 z-30 shadow-md">
                <div className="px-4 pt-4 pb-2 flex justify-between items-center">
                    <h3 className="font-bold text-lg text-white">Vacunas</h3>
                </div>
                <div className="px-4 py-2 overflow-x-auto no-scrollbar">
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase mr-1">{t('baby_label')}</span>
                        {babies.map(baby => (
                            <button
                                key={baby.id}
                                onClick={() => {
                                    setViewBabyId(baby.id);
                                    setActiveBabyId(baby.id);
                                }}
                                className={`relative pl-1.5 pr-3.5 py-1.5 rounded-full border transition-all flex items-center gap-2 ${viewBabyId === baby.id
                                    ? 'bg-purple-600 border-purple-500 text-white shadow-md'
                                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                                    }`}
                            >
                                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold ${baby.gender === 'girl' ? 'bg-pink-100/20 text-pink-100' : 'bg-blue-100/20 text-blue-100'}`}>
                                    {baby.name[0].toUpperCase()}
                                </div>
                                <span className="text-xs font-bold">{baby.name}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">

                {/* Registration Card */}
                <div className="bg-slate-900 border border-white/5 rounded-2xl p-4 space-y-4 shadow-lg shadow-purple-900/10">
                    <h4 className="text-xs font-bold text-purple-400 uppercase tracking-widest">Registrar Dosis</h4>

                    <div className="space-y-3">
                        <div>
                            <label className="text-[10px] uppercase text-slate-500 font-bold mb-1 block">Nombre de la vacuna</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={vaccineName}
                                    onChange={(e) => setVaccineName(e.target.value)}
                                    placeholder="Ej: Bexsero, Gripe..."
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-purple-500 outline-none transition-colors placeholder-slate-600"
                                />
                                <Syringe size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500" />
                            </div>
                        </div>

                        <div>
                            <label className="text-[10px] uppercase text-slate-500 font-bold mb-1 block">{t('vaccine_administration_date')}</label>
                            <input
                                aria-label="Fecha y hora de la vacuna" max={localInputDate(Date.now(),true)} type="datetime-local"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-purple-500 outline-none transition-colors"
                            />
                        </div>
                        <div className="space-y-3"><label className="block text-sm text-slate-300">Número de dosis según cartilla, si consta<input aria-label="Número de dosis" type="number" min="1" step="1" value={doseNumber} onChange={e=>setDoseNumber(e.target.value)} className="app-input mt-2"/></label><label className="block text-sm text-slate-300">Lote, si consta<input aria-label="Lote de vacuna" maxLength={150} value={batch} onChange={e=>setBatch(e.target.value)} className="app-input mt-2"/></label><label className="block text-sm text-slate-300">Centro, si quieres anotarlo<input aria-label="Centro de vacunación" maxLength={200} value={center} onChange={e=>setCenter(e.target.value)} className="app-input mt-2"/></label></div><div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">{t('tool_vaccine_reactions')}</label>
                            <textarea
                                value={reactionNote}
                                onChange={e => setReactionNote(e.target.value)}
                                placeholder={t('tool_vaccine_reaction_placeholder')}
                                className="w-full bg-slate-900 border border-white/5 rounded-2xl p-4 text-sm text-slate-300 outline-none focus:border-rose-500/50 transition-colors resize-none h-24"
                            />
                        </div>

                        <button
                            aria-label="Guardar vacuna" disabled={saving || !vaccineName.trim() || !date} onClick={()=>void handleAdd()}
                            className="w-full py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-lg shadow-purple-900/50 mt-2"
                        >
                            {editing?'Guardar cambios':'Guardar vacuna'}
                        </button>
                    </div>
                </div>

                <p className="text-sm text-slate-400">Este espacio conserva vacunas administradas. Para saber cuáles corresponden y cuándo, consulta su cartilla y a su profesional de salud.</p>
                {/* Name shortcuts */}
                <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Nombres para completar el registro</h3>
                    <div className="grid grid-cols-1 gap-2">
                        {COMMON_VACCINES.map((v) => {

                            return (
                                <button
                                    key={v.id}
                                    onClick={() => setVaccineName(v.label)}
                                    className="w-full text-left p-3 rounded-xl border border-white/5 bg-slate-800/40 hover:bg-slate-700/80 transition-all flex items-center justify-between group"
                                >
                                    <div>
                                        <p className="font-bold text-slate-300 group-hover:text-purple-300 transition-colors">{v.label}</p>
                                        <p className="text-[10px] text-slate-500">{v.desc}</p>
                                    </div>
                                    <div className="p-1.5 rounded-lg bg-slate-800 text-slate-500 group-hover:bg-purple-500 group-hover:text-white transition-colors">
                                        <Plus size={16} />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* History */}
                {sortedLogs.length > 0 && (
                    <div className="pt-4 border-t border-white/5">
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 px-1">Historial ({sortedLogs.length})</h3>
                        <div className="space-y-2">
                            {sortedLogs.map((log) => (
                                <div key={log.timestamp} className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl flex items-center justify-between group">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-purple-500/20 text-purple-300 p-2 rounded-full">
                                            <Check size={14} strokeWidth={3} />
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-200">{log.vaccineName}</p>
                                            <p className="text-xs text-slate-500">
                                                {new Date(log.timestamp).toLocaleDateString()}
                                            </p>
                                            {(log.doseNumber||log.batch||log.center)&&<p className="text-xs text-slate-400 mt-2">{[log.doseNumber?'Dosis '+log.doseNumber:undefined,log.batch?'Lote '+log.batch:undefined,log.center].filter(Boolean).join(' · ')}</p>}{log.note && (
                                                <div className="mt-2 p-2 bg-slate-950/50 rounded-lg border border-white/5">
                                                    <p className="text-[10px] text-slate-400">
                                                        <span className="font-bold text-rose-400 uppercase tracking-tighter mr-1">{t('tool_vaccine_reaction_label')}</span>
                                                        {log.note}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <button type="button" aria-label={`Editar vacuna ${log.vaccineName}`} onClick={e=>{e.currentTarget.closest('.overflow-y-auto')?.scrollTo({top:0,behavior:'smooth'});setEditing(log);setVaccineName(log.vaccineName);setDoseNumber(log.doseNumber?.toString()??'');setBatch(log.batch??'');setCenter(log.center??'');setReactionNote(log.note??'');setDate(localInputDate(log.timestamp,true));}} className="p-3 text-orange-100 text-xs">Editar</button>
                                    <button
                                        aria-label={`Retirar vacuna ${log.vaccineName}`} onClick={() => {
                                            removeLog(record=>sameRecord(record,log));
                                        }}
                                        className="p-2 text-slate-600 hover:text-rose-500 opacity-100 transition-all"
                                    >
                                        <Plus size={16} className="rotate-45" /> {/* Close icon lookalike or generic remove */}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
