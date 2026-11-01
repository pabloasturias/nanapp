import { GuideTip } from '../CareNotice';
import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { useBaby } from '../../services/BabyContext';
import { useBabyToolData } from '../../services/hooks/useBabyToolData';
import { useRecordActions } from '../../services/hooks/useRecordActions';
import { MILESTONE_OPTIONS, FAMILY_MEMORY_IDS, milestoneTitle } from '../../services/milestoneCatalog';
import { localInputDate } from '../../services/recordDates';
import { memoryDate } from '../../services/babyStory';
import { sameRecord } from '../../services/toolLogs';
import { MilestoneLog } from './types';
import { RecordDialog } from '../RecordDialog';
import { ProfileNeeded, ToolEmptyState } from './ToolEmptyState';

export const MilestonesDashboard:React.FC=()=>{
    const {logs}=useBabyToolData<MilestoneLog>('milestones');
    return <span>{logs.length?`${logs.length} ${logs.length===1?'primera vez':'primeras veces'} · ${milestoneTitle(logs[0])}`:'Sus primeras veces, con fecha y recuerdo'}</span>;
};
export const MilestonesFull:React.FC<{onClose:()=>void}>=()=>{
    const {activeBaby}=useBaby();
    const {logs,save,saving,error,setError,reset,removeLog}=useRecordActions<MilestoneLog>('milestones');
    const [open,setOpen]=useState(false),[editing,setEditing]=useState<MilestoneLog|null>(null);
    const [milestone,setMilestone]=useState('custom'),[title,setTitle]=useState(''),[note,setNote]=useState(''),[date,setDate]=useState(localInputDate);
    const [search,setSearch]=useState('');
    const begin=(log?:MilestoneLog)=>{reset();setEditing(log??null);setMilestone(log?.milestoneId??'custom');setTitle(log?milestoneTitle(log):'');setNote(log?(log.title||!log.milestoneId.startsWith('custom:')?log.note??'':''):'');setDate(localInputDate(log?.timestamp));setOpen(true);};
    if(!activeBaby)return <ProfileNeeded/>;
    const saveEntry=async()=>{
        try{
            const clean=title.trim();if(!clean)throw new Error('Pon un título a esta primera vez.');
            const timestamp=memoryDate(date,activeBaby.birthDate,Date.now(),editing?.timestamp);
            if(await save({timestamp,milestoneId:milestone==='custom'?editing?.milestoneId??`custom:${crypto.randomUUID()}`:milestone,title:clean,note:note.trim()},editing))setOpen(false);
        }catch(error){setError(error instanceof Error?error.message:'Revisa el recuerdo.');}
    };
    const filtered=logs.filter(log=>`${milestoneTitle(log)} ${log.note??''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
    return <div className="h-full overflow-y-auto p-4 space-y-5"><GuideTip id="development" title="Sus habilidades: observar sin comparar"/>
        <div className="rounded-3xl border border-orange-100/15 bg-orange-100/5 p-5"><h3 className="text-xl text-orange-50">La primera vez que…</h3><p className="text-sm text-slate-400 mt-2">No es una carrera. Es vuestra historia, a su ritmo. Este registro no evalúa el desarrollo; consulta si algo te preocupa.</p><button type="button" onClick={()=>begin()} className="app-button-primary mt-4 flex items-center gap-2"><Plus size={17}/>Guardar una primera vez</button></div>
        <button type="button" className="app-button-secondary w-full text-sm" onClick={()=>window.dispatchEvent(new CustomEvent('nanapp_open_tool',{detail:'baby_story'}))}>Ver su historia mes a mes</button>
        {logs.length>0&&<label className="block text-sm text-slate-300">Buscar entre sus primeras veces<input type="search" value={search} onChange={event=>setSearch(event.target.value)} className="app-input mt-2"/></label>}
        {!logs.length?<ToolEmptyState title="Algunas primeras veces duran un segundo" description="Guarda cuándo pasó y cómo lo viviste. También aparecerá en su historia mensual."/>:!filtered.length?<p className="text-sm text-slate-400">No hay recuerdos con esa búsqueda.</p>:<ul className="space-y-3">{filtered.map(log=><li key={log.id??log.timestamp} className="p-4 rounded-2xl border border-white/10 bg-slate-900"><div className="flex gap-3"><Check size={18} className="text-orange-100 shrink-0 mt-1"/><div className="min-w-0 flex-1"><h4 className="text-orange-50 break-words">{milestoneTitle(log)}</h4><p className="text-xs text-slate-400 mt-1">{new Date(log.timestamp).toLocaleDateString('es-ES')}</p></div></div>{log.note&&(!log.milestoneId.startsWith('custom:')||log.title)&&<p className="text-sm text-slate-300 mt-3 whitespace-pre-wrap break-words">{log.note}</p>}<div className="flex gap-3 mt-3"><button type="button" onClick={()=>begin(log)} className="app-button-secondary text-xs flex items-center gap-2"><Pencil size={14}/>Editar recuerdo</button><button type="button" aria-label={`Retirar ${milestoneTitle(log)}`} onClick={()=>removeLog(record=>sameRecord(record,log))} className="p-3 text-slate-400"><Trash2 size={17}/></button></div></li>)}</ul>}
        {open&&<RecordDialog title={editing?'Editar primera vez':'Una primera vez'} onClose={()=>!saving&&setOpen(false)} onSave={()=>void saveEntry()} saving={saving} saveLabel="Guardar recuerdo" hint="Aparecerá también en su historia mes a mes.">
            {!editing&&<label className="block text-sm text-slate-300">Elige una idea, si te ayuda<select aria-label="Idea para un hito" value={milestone} onChange={event=>{setMilestone(event.target.value);setTitle(MILESTONE_OPTIONS.find(option=>option.id===event.target.value)?.label??'');}} className="app-input mt-2">{editing&&FAMILY_MEMORY_IDS.includes(editing.milestoneId)&&<option value={editing.milestoneId}>{milestoneTitle(editing)} · recuerdo anterior</option>}<option value="custom">Un momento propio</option>{MILESTONE_OPTIONS.filter(option=>!FAMILY_MEMORY_IDS.includes(option.id)).map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>}
            <label className="block text-sm text-slate-300">Qué hizo<input aria-label="Título de la primera vez" maxLength={100} value={title} onChange={event=>setTitle(event.target.value)} placeholder="Se rio al verme llegar" className="app-input mt-2"/></label>
            <label className="block text-sm text-slate-300">Cuándo pasó<input aria-label="Fecha de la primera vez" type="date" min={localInputDate(activeBaby.birthDate)} max={localInputDate()} value={date} onChange={event=>setDate(event.target.value)} className="app-input mt-2"/></label>
            <label className="block text-sm text-slate-300">Lo que no quieres olvidar<textarea aria-label="Detalles de la primera vez" rows={4} maxLength={2000} value={note} onChange={event=>setNote(event.target.value)} placeholder="Dónde estabais, quién estaba, cómo te sentiste…" className="app-input mt-2"/></label>
            {error&&<p role="alert" className="text-sm text-red-200">{error}</p>}
        </RecordDialog>}
    </div>;
};
