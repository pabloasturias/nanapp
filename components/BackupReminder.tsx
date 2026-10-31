import React, { useEffect, useState } from 'react';
import { CloudDownload, X } from 'lucide-react';
import { isFamilyContent } from '../services/dataPrivacy';
import { NativeStorage } from '../services/StorageService';
import { BACKUP_REMINDER_KEY, backupIsDue, initializeBackupReminder, persistBackupReminder, readBackupReminder, snoozeBackup } from '../services/backupReminder';

export const BackupReminder:React.FC<{hidden:boolean;onOpen:()=>void}>=({hidden,onOpen})=>{
    const [revision,refresh]=useState(0),[error,setError]=useState('');
    useEffect(()=>{
        const check=()=>refresh(value=>value+1);
        const visible=()=>{if(!document.hidden)check();};
        for(const event of ['nanapp_data_changed','nanapp_statistics_changed','nanapp_backup_changed'])window.addEventListener(event,check);
        const stored=(event:Event)=>{if(isFamilyContent((event as CustomEvent).detail?.key??''))check();};
        window.addEventListener('nanapp_storage_changed',stored);
        document.addEventListener('visibilitychange',visible);
        const interval=setInterval(visible,60000);
        return()=>{for(const event of ['nanapp_data_changed','nanapp_statistics_changed','nanapp_backup_changed'])window.removeEventListener(event,check);document.removeEventListener('visibilitychange',visible);window.removeEventListener('nanapp_storage_changed',stored);clearInterval(interval);};
    },[]);
    const data=NativeStorage.getAllData(),state=readBackupReminder(NativeStorage.getItem(BACKUP_REMINDER_KEY));
    useEffect(()=>{
        if(NativeStorage.isErasing())return;
        const next=initializeBackupReminder(readBackupReminder(NativeStorage.getItem(BACKUP_REMINDER_KEY)),NativeStorage.getAllData());
        if(next.firstDataAt!==state.firstDataAt)void persistBackupReminder(NativeStorage,next).catch(()=>setError('No se pudo actualizar el recordatorio.'));
    },[revision,state.firstDataAt]);
    if(hidden || !backupIsDue(state,data))return null;
    return <aside aria-label="Recordatorio de copia" className="safe-sides shrink-0 px-4 py-3 bg-[#182737] border-b border-orange-100/15 text-orange-50">
        <div className="flex items-start gap-3"><CloudDownload className="shrink-0 mt-1 text-orange-100" size={21}/><div className="flex-1 min-w-0"><p className="text-sm font-medium">Tus recuerdos merecen una copia</p><p className="text-xs text-slate-300 mt-1">Hay datos que no están en la última copia creada. Guárdalos cuando te venga bien.</p><div className="flex flex-wrap gap-3 mt-2"><button type="button" onClick={onOpen} className="text-sm underline underline-offset-4 min-h-11">Crear copia</button><button type="button" onClick={()=>void persistBackupReminder(NativeStorage,snoozeBackup(state)).catch(()=>setError('No se pudo posponer. Vuelve a intentarlo.'))} className="text-xs text-slate-300 min-h-11">En una semana</button></div>{error&&<p role="status" className="text-xs text-amber-200">{error}</p>}</div></div>
    </aside>;
};
