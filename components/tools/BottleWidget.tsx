import React, { useState } from 'react';
import { CareNotice,GuideTip } from '../CareNotice';
import { bottleCare } from '../../services/pediatricCare';
import { useToolData } from '../../services/hooks/useToolData';
import { BottleLog } from './types';
import { useBaby } from '../../services/BabyContext';
import { bottleHistory, feedingToday, parseBottleAmount } from '../../services/feedingSummary';
import { localInputDate, parseRecordDate } from '../../services/recordDates';
import { sameRecord } from '../../services/toolLogs';
import { parseLogs } from '../../services/toolLogs';
import { NativeStorage } from '../../services/StorageService';

const TYPE_NAMES: Record<BottleLog['type'], string> = {
    formula: 'Fórmula', breastmilk: 'Leche materna', mixed: 'Mezcla', cow: 'Leche de vaca', water: 'Agua',
};
const fieldClass = 'w-full mt-2 p-3 bg-slate-800 border border-slate-600 rounded-xl text-white';
const recordLabel = (log: BottleLog) => `${log.amount} ${log.unit} · ${TYPE_NAMES[log.type] ?? log.type}`;

export const BottleDashboard: React.FC = () => {
    const { activeBaby } = useBaby();
    const { logs } = useToolData<BottleLog>('bottle', { babyId: activeBaby?.id ?? null });
    const latest = logs.find(log => log.timestamp <= Date.now());
    if (!latest) return <span className="opacity-60">Sin registros</span>;
    return <div className="flex flex-col">
        <span className="font-bold text-blue-300">{recordLabel(latest)}</span>
        <span className="text-[10px] opacity-70">Hoy: {feedingToday(logs, []).bottleToday} ml de leche registrados</span>
    </div>;
};

export const BottleFull: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { activeBaby } = useBaby();
    const scope = activeBaby?.id ?? null;
    const { logs, addLog, updateLog, removeLog } = useToolData<BottleLog>('bottle', { babyId: scope });
    const { logs: unassigned } = useToolData<BottleLog>('bottle', { babyId: null });
    const [view, setView] = useState<'log' | 'stats'>(()=>window.history.state?.fromToday?'stats':'log');
    const [amount, setAmount] = useState('');
    const [unit, setUnit] = useState<BottleLog['unit']>('ml');
    const [type, setType] = useState<BottleLog['type']>('formula');
    const [error, setError] = useState('');
    const [date, setDate] = useState(()=>localInputDate(Date.now(),true));
    const [editing, setEditing] = useState<BottleLog | null>(null);
    const [saved, setSaved] = useState(false);
    const [saving,setSaving]=useState(false);
    const [loadedScope,setLoadedScope]=useState<string|null|undefined>(undefined);
    const pendingId=React.useRef<string|null>(null);
    const draftKey=`nanapp_bottle_draft_${scope??'unassigned'}`;
    React.useEffect(()=>{
        setEditing(null);setAmount('');setSaved(false);setDate(localInputDate(Date.now(),true));setLoadedScope(scope);pendingId.current=crypto.randomUUID();
        try{const draft=JSON.parse(NativeStorage.getItem(draftKey)??'null');if(draft&&typeof draft.amount==='string'&&typeof draft.date==='string'){
            setAmount(draft.amount);setDate(draft.date);if(draft.unit==='ml'||draft.unit==='oz')setUnit(draft.unit);if(Object.hasOwn(TYPE_NAMES,draft.type))setType(draft.type);if(typeof draft.id==='string')pendingId.current=draft.id;
        }}catch{}
    },[scope]);
    React.useEffect(()=>{if(loadedScope===scope&&view==='log'&&!editing)NativeStorage.setItem(draftKey,JSON.stringify({id:pendingId.current,amount,unit,type,date}));},[loadedScope,scope,view,editing,amount,unit,type,date]);
    const history = bottleHistory(logs);
    const recordedDays = history.filter(day => day.count > 0);
    const total = history.reduce((sum, day) => sum + day.totalMl, 0);
    const peak = Math.max(1, ...history.map(day => day.totalMl));

    const save = async (event: React.FormEvent) => {
        event.preventDefault();
        if(saving)return;
        const parsed = parseBottleAmount(amount);
        if (parsed === null) { setError('Introduce una cantidad mayor que cero.'); return; }
        const timestamp = parseRecordDate(date);
        if (timestamp === null) {setError('Introduce una fecha y hora válidas, anteriores o iguales a ahora.');return;}
        setSaving(true);setError('');
        try {
            const id=editing?.id??pendingId.current??crypto.randomUUID();pendingId.current=id;
            const existing=parseLogs<BottleLog>(NativeStorage.getItem('dw_tool_data_bottle')).find(log=>log.id===id)??editing;
            if(existing)updateLog(log=>sameRecord(log,existing),{id,amount:parsed,unit,type,timestamp});
            else addLog({id,amount:parsed,unit,type,timestamp});
            await NativeStorage.flush();if(!editing)NativeStorage.removeItem(draftKey);
            setEditing(null);setAmount('');setSaved(true);setView('stats');pendingId.current=crypto.randomUUID();
        } catch {
            setError('No se pudo confirmar el guardado. Puedes volver a intentarlo sin duplicar la toma.');
        }finally{setSaving(false);}
    };
    return <div className="flex flex-col h-full bg-slate-950 text-slate-50">
        <p className="px-4 pt-4 text-sm text-blue-200">Registros de {activeBaby?.name ?? 'Sin asignar'}</p>
        {!activeBaby && <p className="px-4 mt-1 text-xs text-slate-400">Puedes crear un perfil en Ajustes. Esta toma se guardará sin asignar.</p>}
        <div className="flex p-4 gap-2 border-b border-white/5">
            {(['log', 'stats'] as const).map(tab => <button key={tab} type="button" disabled={saving} aria-pressed={view === tab}
                onClick={() => setView(tab)} className={`flex-1 py-3 rounded-xl font-bold text-sm ${view === tab ? 'bg-blue-600' : 'bg-slate-800 text-slate-300'}`}>
                {tab === 'log' ? 'Registrar toma' : 'Historial'}
            </button>)}
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {view === 'log' ? <form id="bottle-entry" onSubmit={event=>void save(event)}><fieldset disabled={saving} className="min-w-0 space-y-5">
                <label className="block text-sm font-bold" htmlFor="bottle-amount">Cantidad tomada
                    <input id="bottle-amount" value={amount} onChange={e => { setAmount(e.target.value); setError(''); }}
                        inputMode="decimal" autoComplete="off" placeholder="Introduce la cantidad" aria-describedby={error ? 'bottle-error' : undefined}
                        aria-invalid={!!error} className={fieldClass} />
                </label>
                <label className="block text-sm font-bold" htmlFor="bottle-unit">Unidad
                    <select id="bottle-unit" value={unit} onChange={e => setUnit(e.target.value as BottleLog['unit'])} className={fieldClass}>
                        <option value="ml">Mililitros (ml)</option><option value="oz">Onzas líquidas estadounidenses (oz)</option>
                    </select>
                </label>
                <label className="block text-sm font-bold" htmlFor="bottle-type">Contenido
                    <select id="bottle-type" value={type} onChange={e => setType(e.target.value as BottleLog['type'])} className={fieldClass}>
                        {Object.entries(TYPE_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                </label>
                <label className="block text-sm font-bold" htmlFor="bottle-date">Fecha y hora de la toma
                    <input id="bottle-date" type="datetime-local" value={date} max={localInputDate(Date.now(),true)} onChange={event=>setDate(event.target.value)} className={fieldClass}/>
                </label>
                <p className="text-xs text-slate-400">La cantidad corresponde a lo que ha tomado. Puedes registrar una toma anterior.</p>
                <CareNotice message={bottleCare(type,activeBaby?.birthDate,parseRecordDate(date)??NaN)}/><GuideTip id="formula" title="Preparar un biberón con seguridad"/>{error && <p id="bottle-error" role="alert" className="text-sm text-red-300">{error}</p>}
            </fieldset></form> : <>
                {saved && <p role="status" className="text-sm text-emerald-200">Toma guardada.</p>}
                <section className="p-4 bg-slate-900 rounded-2xl space-y-3">
                    <h3 className="font-bold">Leche registrada · últimos 14 días</h3>
                    <p className="text-sm text-slate-300">{Math.round(total)} ml en {recordedDays.length} días con registros.</p>
                    {recordedDays.length > 0 && <p className="text-xs text-slate-400">Media: {Math.round(total / recordedDays.length)} ml por día con registros. No incluye agua ni días sin tomas registradas.</p>}
                    <div className="flex items-end gap-1 h-32" aria-hidden="true">
                        {history.map(day => <div key={day.timestamp} className="flex-1 bg-blue-400 rounded-t"
                            style={{ height: `${day.totalMl / peak * 100}%` }} />)}
                    </div>
                    <details><summary className="text-sm cursor-pointer">Ver cantidades por día</summary>
                        <ul className="mt-2 space-y-1 text-xs text-slate-300">{history.map(day => <li key={day.timestamp}>
                            {new Date(day.timestamp).toLocaleDateString()} · {day.count ? `${Math.round(day.totalMl)} ml` : 'Sin registros de leche'}
                        </li>)}</ul>
                    </details>
                    <p className="text-xs text-slate-400">Son cantidades anotadas; un día sin registros no significa que no haya tomado leche. No permiten valorar por sí solas si la alimentación es suficiente.</p>
                </section>
                <section><h3 className="font-bold mb-3">Tomas guardadas</h3>
                    {logs.length ? <ul className="space-y-2">{logs.map((log, i) => <li key={`${log.timestamp}-${i}`} className="p-3 bg-slate-900 rounded-xl text-sm">
                        <p>{recordLabel(log)}</p><p className="text-xs text-slate-400 mt-1">{new Date(log.timestamp).toLocaleString()}</p>
                        <button type="button" className="mt-2 p-2 text-blue-200" onClick={()=>{pendingId.current=log.id??crypto.randomUUID();setEditing(log);setAmount(String(log.amount));setUnit(log.unit);setType(log.type);setDate(localInputDate(log.timestamp,true));setView('log');setError('');setSaved(false);}}>Editar toma</button>
                        <button type="button" className="mt-2 p-2 text-slate-400" onClick={()=>{removeLog(record=>sameRecord(record,log));setSaved(false);}}>Retirar toma</button>
                    </li>)}</ul> : <p className="text-sm text-slate-400">Todavía no hay tomas registradas.</p>}
                </section>
                <p className="text-xs text-slate-400">Puedes recuperar las tomas retiradas en Ajustes.</p>
                {activeBaby && unassigned.length > 0 && <details className="p-4 border border-slate-700 rounded-xl">
                    <summary className="text-sm cursor-pointer">Registros sin asignar ({unassigned.length})</summary>
                    <p className="text-xs text-slate-400 my-3">Se conservan aparte y no se suman a los de {activeBaby.name}.</p>
                    <ul className="space-y-2 text-sm">{unassigned.map((log, i) => <li key={`${log.timestamp}-${i}`}>
                        {recordLabel(log)} · {new Date(log.timestamp).toLocaleString()}
                    </li>)}</ul>
                </details>}
            </>}
        </div>
        {view==='log'&&<div className="shrink-0 p-4 border-t border-white/10 bg-slate-900"><button type="submit" form="bottle-entry" disabled={saving} className="app-button-primary w-full">{saving?'Guardando…':editing?'Guardar cambios':'Guardar toma'}</button><button type="button" disabled={saving} onClick={onClose} className="w-full text-xs text-slate-300 pt-3">Cerrar · conservar borrador nuevo</button></div>}
    </div>;
};
