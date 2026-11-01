import React, { useState, useMemo, useEffect } from 'react';
import { Ruler, Scale, History, Check, Plus, AlertCircle, User, Baby, ChevronDown, Activity, X, Settings, Trash2, Info } from 'lucide-react';
import { useToolData } from '../../services/hooks/useToolData';
import { useBaby, BabyProfile } from '../../services/BabyContext';
import { useLanguage } from '../../services/LanguageContext';
import { GrowthLog } from './types';
import { GrowthChart } from './visualizations/GrowthChart';
import { sameRecord } from '../../services/toolLogs';
import { localInputDate } from '../../services/recordDates';
import { growthCautions } from '../../services/pediatricCare';
import { parseGrowthEntry } from '../../services/growthEntry';
import { BabyProfileForm } from '../BabyProfileForm';
import { RecordDialog } from '../RecordDialog';
import { NativeStorage } from '../../services/StorageService';
import { parseLogs } from '../../services/toolLogs';

// --- Components ---

// 1. Dashboard Widget (Small Card)
export const GrowthDashboard: React.FC = () => {
  const { t } = useLanguage();
    const { activeBaby } = useBaby();
    const { logs } = useToolData<GrowthLog>('growth');

    const latest = useMemo(() => {
        if (!activeBaby) return null;
        return logs.find(l => l.babyId === activeBaby.id);
    }, [logs, activeBaby]);

    if (!activeBaby) {
        return (
            <div className="flex flex-col items-center justify-center h-full opacity-50">
                <span className="text-xs">Sin perfil</span>
            </div>
        );
    }

    if (!latest) {
        return (
            <div className="flex flex-col h-full justify-center">
                <span className="text-xs text-slate-400">Sin registros</span>
                <span className="text-[10px] text-slate-600">para {activeBaby.name}</span>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full justify-between py-1">
            <div className="flex items-end gap-2">
                {latest.weightKg && (
                    <div className="flex flex-col">
                        <span className="text-[10px] text-emerald-500 font-bold uppercase">Peso</span>
                        <span className="text-sm font-bold text-emerald-200 leading-none">{latest.weightKg}<span className="text-[10px]">kg</span></span>
                    </div>
                )}
            </div>
            <span className="text-[9px] text-slate-500 mt-1">
                {new Date(latest.timestamp).toLocaleDateString()}
            </span>
        </div>
    );
};

// 3. Main Full View
export const GrowthFull: React.FC<{ onClose: () => void; onOpenSettings: () => void }> = ({ onClose, onOpenSettings }) => {
    const { t } = useLanguage();
    const { addLog, logs, removeLog, updateLog } = useToolData<GrowthLog>('growth');
    const { babies, activeBaby, setActiveBabyId, addBaby, updateBaby } = useBaby();

    // View State
    const [viewBabyId, setViewBabyId] = useState<string | null>(activeBaby?.id || null);
    const [tab, setTab] = useState<'weight' | 'height' | 'head' | 'all'>('weight'); // Added 'all'
    const [showAdd, setShowAdd] = useState(false);

    // Form State
    const [formDate, setFormDate] = useState<string>(()=>localInputDate());
    const [editing,setEditing]=useState<GrowthLog|null>(null);
    const [error,setError]=useState('');
    const [formWeight, setFormWeight] = useState('');
    const [formHeight, setFormHeight] = useState('');
    const [formHead, setFormHead] = useState('');
    const [heightMethod,setHeightMethod]=useState<GrowthLog['heightMethod']>('unknown');
    const [cautions,setCautions]=useState<string[]>([]),[confirmed,setConfirmed]=useState(false);
    const [formBabyId, setFormBabyId] = useState<string>(activeBaby?.id || '');
    useEffect(()=>{setCautions([]);setConfirmed(false);},[formWeight,formHeight,formHead,formDate,formBabyId]);
    const [saving,setSaving]=useState(false);
    const [saved,setSaved]=useState('');
    const pendingId=React.useRef<string|null>(null);
    const draftKey=(id:string)=>`nanapp_growth_draft_${id}`;
    const closeForm=()=>{if(!saving){if(window.history.state?.form==='growth')window.history.back();else setShowAdd(false);}};
    const openForm=()=>{window.history.pushState({...window.history.state,form:'growth'},'');setShowAdd(true);};
    useEffect(()=>{const pop=(event:PopStateEvent)=>setShowAdd(event.state?.form==='growth');window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop);},[]);
    useEffect(()=>{if(showAdd&&!editing&&formBabyId)NativeStorage.setItem(draftKey(formBabyId),JSON.stringify({id:pendingId.current,date:formDate,weight:formWeight,height:formHeight,head:formHead,heightMethod}));},[showAdd,editing,formBabyId,formDate,formWeight,formHeight,formHead,heightMethod]);

    // Sync view with active (but allow independent viewing if we wanted)
    useEffect(() => {
        if (activeBaby) {setViewBabyId(activeBaby.id);setShowAdd(false);setEditing(null);}
    }, [activeBaby]);

    // Derived State
    const currentBaby = babies.find(b => b.id === viewBabyId) || babies[0];
    const filteredLogs = useMemo(() => {
        if (!currentBaby) return [];
        return logs.filter(l => l.babyId === currentBaby?.id).sort((a, b) => a.timestamp - b.timestamp);
    }, [logs, currentBaby]);

    // Handlers
    const handleSave = async () => {
        if(saving)return;
        const baby=babies.find(baby=>baby.id===formBabyId);
        if(!baby)return;
        setSaving(true);setError('');
        try {
            const entry={...parseGrowthEntry(formDate,formWeight,formHeight,formHead,baby.birthDate),heightMethod};
            const previous=logs.filter(log=>log.babyId===baby.id&&log.timestamp<entry.timestamp).sort((a,b)=>b.timestamp-a.timestamp)[0];
            const warnings=growthCautions(entry,previous);
            if(warnings.length&&!confirmed){setCautions(warnings);setError('Revisa las unidades y confirma las medidas si son correctas.');setSaving(false);return;}
            const id=editing?.id??pendingId.current??crypto.randomUUID();pendingId.current=id;
            const existing=editing??parseLogs<GrowthLog>(NativeStorage.getItem('dw_tool_data_growth')).find(log=>log.id===id);
            if(existing)updateLog(log=>sameRecord(log,existing),entry);else addLog({...entry,id,babyId:baby.id});
            await NativeStorage.flush();
            if(!editing)NativeStorage.removeItem(draftKey(baby.id));
            setSaved(editing?'Cambios guardados.':'Medidas guardadas.');
        } catch(error) {setError(error instanceof Error?error.message:'No se pudo confirmar el guardado. Vuelve a intentarlo.');setSaving(false);return;}

        // Reset & Close
        setSaving(false);setShowAdd(false);if(window.history.state?.form==='growth')window.history.back();
        setFormWeight('');
        setFormHeight('');
        setFormHead('');
        setEditing(null);setError('');pendingId.current=null;
        // Keep date
    };

    if (babies.length === 0) {
        return <div className="p-6 overflow-y-auto h-full"><h3 className="text-xl text-orange-50 mb-4">Su historia empieza aquí</h3><BabyProfileForm onSave={addBaby}/></div>;
    }

    if (!currentBaby) return null; // Should not happen if babies > 0

    return (
        <div className="flex flex-col h-full bg-slate-950">
            {/* 1. Top Bar: Sticky Subheader for Context */}
            <div className="bg-slate-900/95 backdrop-blur-md border-b border-white/5 pb-2 sticky top-0 z-30 shadow-md">

                {/* Baby Switcher - Prominent Subheader */}
                <div className="px-4 py-3 overflow-x-auto no-scrollbar">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-slate-300 uppercase mr-1">Bebé:</span>
                        {babies.map(baby => (
                            <button
                                key={baby.id}
                                onClick={() => {
                                    setViewBabyId(baby.id);
                                    setActiveBabyId(baby.id); // Sync global active baby
                                }}
                                className={`relative pl-1.5 pr-3.5 py-1.5 rounded-full border transition-all flex items-center gap-2 ${viewBabyId === baby.id
                                    ? 'bg-orange-100 border-orange-100 text-slate-950'
                                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                                    }`}
                            >
                                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold ${baby.gender === 'girl' ? 'bg-pink-100/20 text-pink-100' : 'bg-blue-100/20 text-blue-100'}`}>
                                    {baby.name[0].toUpperCase()}
                                </div>
                                <span className="text-xs font-bold">{baby.name}</span>
                            </button>
                        ))}
                        <button aria-label="Abrir ajustes del perfil" onClick={onOpenSettings} className="p-1.5 ml-auto rounded-full bg-slate-800 text-slate-500 hover:text-white border border-transparent hover:border-slate-700">
                            <Settings size={14} />
                        </button>
                    </div>
                </div>

                {/* Metric Tabs */}
                <div className="px-4 flex items-center justify-between mt-1">
                    <div className="flex bg-slate-800/80 p-1 rounded-xl w-full mr-2 overflow-x-auto no-scrollbar">
                        <button onClick={() => setTab('weight')} className={`flex-1 min-w-fit px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${tab === 'weight' ? 'bg-orange-100 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}>Peso</button>
                        <button onClick={() => setTab('height')} className={`flex-1 min-w-fit px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${tab === 'height' ? 'bg-orange-100 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}>Altura</button>
                        <button onClick={() => setTab('head')} className={`flex-1 min-w-fit px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${tab === 'head' ? 'bg-orange-100 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}>{t('head_circumference_tab')}</button>
                        <button onClick={() => setTab('all')} className={`flex-1 min-w-fit px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${tab === 'all' ? 'bg-orange-100 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}>Todos</button>
                    </div>

                    <button
                        onClick={() => {
                            setFormBabyId(currentBaby.id);
                            setFormDate(localInputDate());setFormWeight('');setFormHeight('');setFormHead('');setHeightMethod('unknown');setCautions([]);setConfirmed(false);setEditing(null);setError('');
                            pendingId.current=crypto.randomUUID();
                            try {const draft=JSON.parse(NativeStorage.getItem(draftKey(currentBaby.id))??'null');if(draft&&typeof draft.date==='string'&&['weight','height','head'].every(key=>typeof draft[key]==='string')){setFormDate(draft.date);setFormWeight(draft.weight);setFormHeight(draft.height);setFormHead(draft.head);setHeightMethod(['standing','recumbent'].includes(draft.heightMethod)?draft.heightMethod:'unknown');pendingId.current=typeof draft.id==='string'?draft.id:pendingId.current;}}catch{}
                            openForm();
                        }}
                        aria-label="Añadir medidas"
                        className="shrink-0 p-2 bg-orange-100 hover:bg-orange-200 text-slate-950 rounded-xl shadow-lg shadow-indigo-900/20 active:scale-95 transition-all"
                    >
                        <Plus size={20} />
                    </button>
                </div>
            </div>

            {/* 2. Content Area */}
            <div className="flex-1 overflow-y-auto relative p-4 space-y-6">

                {/* Unified Add Modal (Overlay) */}
                {showAdd && (
                    <RecordDialog title={editing?'Editar medidas':'Nuevo registro'} closeLabel="Cerrar formulario de medidas" hint={editing?'Los cambios se aplican al guardar.':'Puedes cerrar y continuar después. El borrador se conserva en este dispositivo.'} onClose={closeForm} onSave={()=>void handleSave()} saving={saving}>
                        <p className="text-sm text-orange-100">Medidas de {babies.find(b=>b.id===formBabyId)?.name}</p>
                        <label className="block text-xs text-slate-300">Fecha
                            <input aria-label="Fecha de las medidas" type="date" value={formDate} max={localInputDate()} onChange={e=>setFormDate(e.target.value)} className="app-input mt-2"/>
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                            <label className="block text-xs text-emerald-300">Peso (kg)
                                <input aria-label="Peso en kilogramos" type="text" inputMode="decimal" placeholder="0.0" value={formWeight} onChange={e=>setFormWeight(e.target.value)} className="app-input mt-2 text-center"/>
                            </label>
                            <label className="block text-xs text-teal-300">Longitud/talla (cm)
                                <input aria-label="Longitud en centímetros" type="text" inputMode="decimal" placeholder="0" value={formHeight} onChange={e=>setFormHeight(e.target.value)} className="app-input mt-2 text-center"/>
                            </label>
                            <label className="block text-xs text-cyan-300">Cabeza (cm)
                                <input aria-label="Perímetro craneal en centímetros" type="text" inputMode="decimal" placeholder="0" value={formHead} onChange={e=>setFormHead(e.target.value)} className="app-input mt-2 text-center"/>
                            </label>
                        </div>

                            <label className="block text-sm text-slate-300">Cómo se midió la longitud o talla<select aria-label="Método de longitud o talla" value={heightMethod??'unknown'} onChange={e=>setHeightMethod(e.target.value as GrowthLog['heightMethod'])} className="app-input mt-2"><option value="unknown">Sin indicar</option><option value="recumbent">Longitud tumbado</option><option value="standing">Talla de pie</option></select></label>{cautions.length>0&&<div className="p-3 rounded-xl border border-amber-200/30 text-sm text-amber-100">{cautions.map(text=><p key={text} className="mb-2">{text}</p>)}<label className="flex gap-3"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>He comprobado que las unidades y los datos son correctos.</label><p className="text-xs mt-2">Es una comprobación de transcripción, no una valoración de salud.</p></div>}{error&&<p role="alert" className="text-sm text-red-200">{error}</p>}
                    </RecordDialog>
                )}
                {saved&&<p role="status" className="text-sm text-orange-100">{saved}</p>}

                {/* Chart Section(s) */}
                {!currentBaby.birthDate ? (
                    <div className="flex flex-col items-center justify-center h-48 space-y-4 text-center border-2 border-dashed border-slate-800 rounded-2xl">
                        <Activity className="text-slate-700 opacity-50" size={48} />
                        <p className="text-sm text-slate-400 max-w-[200px]">Se necesita fecha de nacimiento para calcular percentiles.</p>
                        <button aria-label="Abrir ajustes del perfil" onClick={onOpenSettings} className="text-xs font-bold text-indigo-400 hover:text-white uppercase tracking-wider border-b border-indigo-500/30 pb-0.5">Configurar Perfil</button>
                    </div>
                ) : (
                    <>
                        {/* If tab is 'all', map through properties, else show single */}
                        {(tab === 'all' ? ['weight', 'height', 'head'] as const : [tab]).map((chartType) => (
                            <div key={chartType} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 min-h-[220px]">
                                <div className="flex items-center justify-between mb-2">
                                    <h4 className={`text-xs font-bold uppercase tracking-wider ${chartType === 'weight' ? 'text-emerald-400' :
                                        chartType === 'height' ? 'text-teal-400' : 'text-cyan-400'
                                        }`}>
                                        {chartType === 'weight' ? 'Peso (kg)' :
                                            chartType === 'height' ? t('growth_chart_height') : 'Perímetro Craneal (cm)'}
                                    </h4>
                                </div>
                                <GrowthChart
                                    logs={filteredLogs}
                                    birthDate={currentBaby.birthDate}
                                    gender={currentBaby.gender}
                                    bornPreterm={currentBaby.bornPreterm}
                                    type={chartType as any}
                                />
                            </div>
                        ))}
                    </>
                )}

                {/* History List */}
                <div className="pb-20 space-y-3">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                        <History size={12} />
                        Historial: {currentBaby.name}
                    </h4>

                    {filteredLogs.length === 0 ? (
                        <div className="py-8 text-center border-2 border-dashed border-slate-800 rounded-2xl">
                            <p className="text-sm text-slate-500 font-medium">{t('no_growth_records')}</p>
                        </div>
                    ) : (
                        [...filteredLogs].reverse().map((log) => (
                            <div key={log.timestamp} className="bg-slate-900 border border-white/5 rounded-xl p-3 flex items-center justify-between group hover:border-white/10 transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2.5 rounded-lg ${tab === 'weight' ? 'bg-emerald-500/10 text-emerald-400' : (tab === 'height' ? 'bg-teal-500/10 text-teal-400' : (tab === 'head' ? 'bg-cyan-500/10 text-cyan-400' : 'bg-slate-800 text-slate-400'))}`}>
                                        {tab === 'weight' ? <Scale size={18} /> : (tab === 'height' ? <Ruler size={18} /> : (tab === 'head' ? <AlertCircle size={18} /> : <Activity size={18} />))}
                                    </div>
                                    <div>
                                        <div className="flex items-baseline gap-2">
                                            {/* Logic to show primary value depending on tab */}
                                            {tab !== 'all' ? (
                                                <>
                                                    <span className={`text-lg font-bold font-mono ${tab === 'weight' ? 'text-emerald-100' : (tab === 'height' ? 'text-teal-100' : 'text-cyan-100')}`}>
                                                        {tab === 'weight' ? (log.weightKg || '--') : (tab === 'height' ? (log.heightCm || '--') : (log.headCm || '--'))}
                                                    </span>
                                                    <span className="text-xs text-slate-500 font-medium">
                                                        {tab === 'weight' ? 'kg' : 'cm'}
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="text-sm font-bold text-slate-200">Registro Completo</span>
                                            )}
                                        </div>
                                        <span className="text-[10px] text-slate-500 capitalize">
                                            {new Date(log.timestamp).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}
                                        </span>
                                        <div className="flex items-center gap-1.5 mt-1">
                                            {(() => {
                                                const currentIdx = filteredLogs.findIndex(l => l.timestamp === log.timestamp);
                                                if (currentIdx > 0) {
                                                    const prev = filteredLogs[currentIdx - 1];
                                                    if (log.weightKg && prev.weightKg) {
                                                        const diff = (log.weightKg - prev.weightKg).toFixed(2);
                                                        const isIncrease = parseFloat(diff) >= 0;
                                                        return (
                                                            <>
                                                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300`}>
                                                                    {isIncrease ? '+' : ''}{diff}kg
                                                                </span>
                                                            </>
                                                        );
                                                    }
                                                }
                                                return null;
                                            })()}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    {/* Secondary Values (Small) - Show all available */}
                                    <div className="flex flex-col items-end gap-1 text-[10px] text-slate-600 font-mono text-right">
                                        {(tab === 'all' || tab !== 'weight') && log.weightKg && <span className="text-emerald-500/70">{log.weightKg}kg</span>}
                                        {(tab === 'all' || tab !== 'height') && log.heightCm && <span className="text-teal-500/70">{log.heightCm}cm</span>}
                                        {(tab === 'all' || tab !== 'head') && log.headCm && <span className="text-cyan-500/70">HC:{log.headCm}</span>}
                                    </div>

                                    <button type="button" aria-label="Editar medidas" className="p-2 text-indigo-300 text-xs" onClick={()=>{
                                        setEditing(log);setFormBabyId(log.babyId ?? currentBaby.id);setFormDate(localInputDate(log.timestamp));
                                        setFormWeight(log.weightKg===undefined?'':String(log.weightKg));setFormHeight(log.heightCm===undefined?'':String(log.heightCm));setFormHead(log.headCm===undefined?'':String(log.headCm));setHeightMethod(log.heightMethod??'unknown');setCautions([]);setConfirmed(false);setError('');openForm();
                                    }}>Editar</button>
                                    <button aria-label="Retirar medidas"
                                        onClick={() => {
                                            removeLog(l => sameRecord(l,log));
                                        }}
                                        className="p-2 text-slate-600 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all ml-2"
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
    );
};
