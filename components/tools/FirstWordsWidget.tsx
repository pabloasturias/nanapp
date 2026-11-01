import { GuideTip } from '../CareNotice';
import React,{useState} from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useBaby } from '../../services/BabyContext';
import { useBabyToolData } from '../../services/hooks/useBabyToolData';
import { useRecordActions } from '../../services/hooks/useRecordActions';
import { localInputDate } from '../../services/recordDates';
import { memoryDate } from '../../services/babyStory';
import { sameRecord } from '../../services/toolLogs';
import { FirstWordsLog } from './types';
import { RecordDialog } from '../RecordDialog';
import { ProfileNeeded,ToolEmptyState } from './ToolEmptyState';

export const FirstWordsDashboard:React.FC=()=>{const {logs}=useBabyToolData<FirstWordsLog>('first_words');return <span>{logs.length?`${logs.length} ${logs.length===1?'palabra':'palabras'} · «${logs[0].pronunciation||logs[0].word}»`:'Sus palabras, tal como las decía'}</span>;};
export const FirstWordsFull:React.FC<{onClose:()=>void}>=()=>{
    const {activeBaby}=useBaby();const {logs,save,saving,error,setError,reset,removeLog}=useRecordActions<FirstWordsLog>('first_words');
    const [open,setOpen]=useState(false),[editing,setEditing]=useState<FirstWordsLog|null>(null);
    const [word,setWord]=useState(''),[pronunciation,setPronunciation]=useState(''),[notes,setNotes]=useState(''),[date,setDate]=useState(localInputDate),[search,setSearch]=useState('');
    if(!activeBaby)return <ProfileNeeded/>;
    const begin=(log?:FirstWordsLog)=>{reset();setEditing(log??null);setWord(log?.word??'');setPronunciation(log?.pronunciation??'');setNotes(log?.notes??'');setDate(localInputDate(log?.timestamp));setOpen(true);};
    const saveEntry=async()=>{try{if(!word.trim())throw new Error('Escribe la palabra que quieres recordar.');const timestamp=memoryDate(date,activeBaby.birthDate,Date.now(),editing?.timestamp);if(await save({timestamp,word:word.trim(),pronunciation:pronunciation.trim(),notes:notes.trim()},editing))setOpen(false);}catch(error){setError(error instanceof Error?error.message:'Revisa el recuerdo.');}};
    const filtered=logs.filter(log=>`${log.word} ${log.pronunciation??''} ${log.notes??''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
    return <div className="h-full overflow-y-auto p-4 space-y-5"><GuideTip id="signing" title="Acompañar sus primeras palabras"/><div className="p-5 rounded-3xl border border-orange-100/15 bg-orange-100/5"><h3 className="text-xl text-orange-50">Su manera de decir el mundo</h3><p className="text-sm text-slate-400 mt-2">Guarda su manera de decir el mundo, sin comparar fechas ni contar palabras como una prueba de desarrollo.</p><button type="button" className="app-button-primary mt-4 flex items-center gap-2" onClick={()=>begin()}><Plus size={17}/>Guardar una palabra</button></div>
        {logs.length>0&&<label className="block text-sm text-slate-300">Buscar palabras<input type="search" value={search} onChange={event=>setSearch(event.target.value)} className="app-input mt-2"/></label>}
        {!logs.length?<ToolEmptyState title="Su voz también se recuerda por escrito" description="Anota la palabra, cómo la pronunciaba y ese instante. Aparecerá en su historia mensual."/>:<ul className="space-y-3">{filtered.map(log=><li key={log.id??log.timestamp} className="bg-slate-900 border border-white/10 rounded-2xl p-4"><p className="text-xs text-slate-400">{new Date(log.timestamp).toLocaleDateString('es-ES')}</p><h4 className="text-xl text-orange-50 mt-2 break-words">{log.word}</h4>{log.pronunciation&&<p className="text-lg italic text-orange-100/80 break-words">«{log.pronunciation}»</p>}{log.notes&&<p className="mt-3 text-sm text-slate-300 whitespace-pre-wrap break-words">{log.notes}</p>}<div className="flex gap-3 mt-3"><button type="button" className="app-button-secondary text-xs flex items-center gap-2" onClick={()=>begin(log)}><Pencil size={14}/>Editar palabra</button><button type="button" aria-label={`Retirar palabra ${log.word}`} className="p-3 text-slate-400" onClick={()=>removeLog(record=>sameRecord(record,log))}><Trash2 size={17}/></button></div></li>)}</ul>}
        {open&&<RecordDialog title={editing?'Editar palabra':'Una palabra para guardar'} onClose={()=>!saving&&setOpen(false)} onSave={()=>void saveEntry()} saving={saving} saveLabel="Guardar recuerdo">
            <label className="block text-sm text-slate-300">La palabra<input aria-label="La palabra" value={word} maxLength={100} onChange={event=>setWord(event.target.value)} placeholder="Agua" className="app-input mt-2"/></label>
            <label className="block text-sm text-slate-300">Cómo la decía<input aria-label="Cómo la decía" value={pronunciation} maxLength={100} onChange={event=>setPronunciation(event.target.value)} placeholder="Aba" className="app-input mt-2"/></label>
            <label className="block text-sm text-slate-300">Cuándo pasó<input aria-label="Fecha de la palabra" type="date" min={localInputDate(activeBaby.birthDate)} max={localInputDate()} value={date} onChange={event=>setDate(event.target.value)} className="app-input mt-2"/></label>
            <label className="block text-sm text-slate-300">Cómo fue<textarea aria-label="Contexto de la palabra" value={notes} rows={3} maxLength={2000} onChange={event=>setNotes(event.target.value)} placeholder="Estábamos en la bañera cuando…" className="app-input mt-2"/></label>{error&&<p role="alert" className="text-sm text-red-200">{error}</p>}
        </RecordDialog>}
    </div>;
};
