import React,{ useCallback,useRef,useState,useSyncExternalStore } from 'react';
import { NativeStorage } from '../services/StorageService';
import { DELETED_RECORDS_KEY, readDeletedRecords, restoreDeletedRecords } from '../services/deletedRecords';
import { useLanguage } from '../services/LanguageContext';
import { isAvailableTool } from '../services/toolPreferences';

export const DeletedRecordsPanel: React.FC = () => {
    const {t}=useLanguage();
    const [message,setMessage]=useState('');
    const [restoring,setRestoring]=useState(false),locked=useRef(false);
    const subscribe=useCallback((notify:()=>void)=>{window.addEventListener('nanapp_data_changed',notify);return()=>window.removeEventListener('nanapp_data_changed',notify);},[]);
    const saved=useSyncExternalStore(subscribe,()=>NativeStorage.getItem(DELETED_RECORDS_KEY),()=>null);
    let batches;
    try {batches=readDeletedRecords(saved).filter(batch=>isAvailableTool(batch.toolId));} catch {return <p className="text-sm text-amber-200">No se pueden leer los registros retirados. Los datos originales se conservan en la copia.</p>;}
    if(!batches.length)return message ? <p role="status" className="text-sm text-emerald-200">{message}</p> : null;
    return <details className="p-4 rounded-2xl border border-slate-700 text-slate-200">
        <summary className="text-sm cursor-pointer">Recuperar registros retirados ({batches.length})</summary>
        <p className="text-xs text-slate-400 my-3">Vuelven a su perfil original. Las retiradas anteriores a esta versión no se pueden recuperar desde aquí.</p>
        <ul className="space-y-3 max-h-64 overflow-y-auto">{[...batches].reverse().map(batch=><li key={batch.id} className="text-xs flex items-center gap-3 justify-between">
            <span>{t(`tool_${batch.toolId}` as any)} · {batch.records.length} registros<br/>{new Date(batch.deletedAt).toLocaleString()}</span>
            <button type="button" disabled={restoring} className="p-3 rounded-xl bg-indigo-600 text-white disabled:opacity-40" onClick={async()=>{
                if(locked.current)return;locked.current=true;setRestoring(true);
                try {const toolId=await restoreDeletedRecords(NativeStorage,batch.id);if(toolId){window.dispatchEvent(new CustomEvent('nanapp_data_changed',{detail:{toolId}}));setMessage('Registros recuperados.');}else setMessage('Este grupo ya no figura entre los registros retirados.');}
                catch {setMessage('No se han podido recuperar. Los datos se conservan.');}
                finally{locked.current=false;setRestoring(false);}
            }}>{restoring?'Recuperando…':'Recuperar'}</button>
        </li>)}</ul>
        {message&&<p role="status" className="text-xs mt-3">{message}</p>}
    </details>;
};
