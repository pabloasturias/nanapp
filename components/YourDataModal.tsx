import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,FolderHeart,HardDrive,Download,Trash2,ShieldCheck} from 'lucide-react';
import {NativeStorage} from '../services/StorageService';
import {familySummary} from '../services/dataPrivacy';
import {BACKUP_REMINDER_KEY,persistBackupReminder,readBackupReminder} from '../services/backupReminder';
import {cleanNativePersonalData} from '../services/privacyCleanup';
import {BackupPanel} from './BackupPanel';
import {DeletedRecordsPanel} from './DeletedRecordsPanel';
import {RecordDialog} from './RecordDialog';

export const YourDataModal:React.FC<{onClose:()=>void}>=({onClose})=>{
    const [revision,refresh]=useState(0),[backupBusy,setBackupBusy]=useState(false),[confirm,setConfirm]=useState(false),[typed,setTyped]=useState(''),[checked,setChecked]=useState(false),[deleting,setDeleting]=useState(false),[started,setStarted]=useState(false),[message,setMessage]=useState('');
    const root=useRef<HTMLDivElement>(null);
    useEffect(()=>{const update=()=>refresh(v=>v+1);for(const event of ['nanapp_backup_changed','nanapp_data_changed','nanapp_statistics_changed'])window.addEventListener(event,update);return()=>{for(const event of ['nanapp_backup_changed','nanapp_data_changed','nanapp_statistics_changed'])window.removeEventListener(event,update);};},[]);
    useEffect(()=>{root.current?.focus();},[]);
    useEffect(()=>{
        const key=(event:KeyboardEvent)=>{
            if(confirm)return;
            if(event.key==='Escape'&&!started){event.preventDefault();onClose();}
            if(event.key!=='Tab')return;
            const targets=Array.from(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), summary')??[]).filter(element=>element.getClientRects().length>0);
            const first=targets[0],last=targets.at(-1);
            if(event.shiftKey&&(document.activeElement===first||document.activeElement===root.current)){event.preventDefault();last?.focus();}
            else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===root.current)){event.preventDefault();first?.focus();}
        };
        document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);
    },[confirm,started,onClose]);
    const summary=familySummary(NativeStorage.getAllData()),reminder=readBackupReminder(NativeStorage.getItem(BACKUP_REMINDER_KEY));
    const erase=async()=>{
        if(typed!=='BORRAR' || !checked || deleting)return;
        setDeleting(true);setStarted(true);setMessage('');
        try{await NativeStorage.eraseAllData(cleanNativePersonalData);window.history.replaceState({tab:'audio'},'');window.location.reload();}
        catch{setMessage('El borrado no ha terminado. La app queda bloqueada para evitar que reaparezcan datos. Puedes reintentarlo; si la cierras, continuará al abrirla de nuevo.');setDeleting(false);}
    };
    return createPortal(<div ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Tus datos" className="safe-screen fixed inset-0 z-[120] bg-slate-950 flex flex-col outline-none readable-surface">
        <header className="safe-header safe-sides shrink-0 border-b border-white/10 px-4 pb-3 flex items-center gap-3"><button type="button" aria-label="Volver desde Tus datos" disabled={started} onClick={onClose} className="w-11 h-11 rounded-xl grid place-items-center text-orange-100 disabled:opacity-30"><ArrowLeft size={22}/></button><div><p className="text-xs text-slate-300">En tu dispositivo, bajo tu control</p><h2 className="text-xl font-medium text-orange-50">Tus datos</h2></div></header>
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-5 pb-12 space-y-6 max-w-xl w-full mx-auto">
            <section className="rounded-3xl border border-orange-100/15 bg-orange-100/5 p-5"><FolderHeart size={28} className="text-orange-100 mb-3"/><h3 className="text-xl text-orange-50">Vuestra historia se queda contigo</h3><p className="text-sm leading-relaxed text-slate-300 mt-3">Nanapp no tiene una cuenta ni una base de datos propia en la nube para tus registros. El teléfono guarda los perfiles, las anotaciones, el historial de sonidos y tus ajustes.</p><div className="grid grid-cols-3 gap-2 mt-5 text-center">{[[summary.profiles,'perfiles'],[summary.records,'anotaciones'],[summary.sessions,'sesiones de sonido']].map(([count,label])=><div key={label} className="bg-slate-950/40 rounded-2xl p-3"><p className="text-2xl text-orange-100 tabular-nums">{count}</p><p className="text-xs text-slate-300 mt-1">{label}</p></div>)}</div>{summary.unavailable&&<p className="text-xs text-amber-200 mt-3">Hay datos que no se pueden contar. No se han modificado; puedes crear una copia antes de hacer cambios.</p>}</section>
            <section className="space-y-4 text-sm text-slate-300 leading-relaxed"><h3 className="text-base font-medium text-orange-50 flex gap-2 items-center"><HardDrive size={19}/>Qué debes tener en cuenta</h3><p>Las copias, imágenes y PDF que exportes se guardan donde tú elijas. Si los compartes, salen de Nanapp y quedan sujetos al destino que elijas.</p><p>Android puede incluir datos en las copias de tu dispositivo según su configuración. Los enlaces externos tienen sus propias condiciones de privacidad.</p><p>Quitar un perfil conserva sus registros. Retirar una anotación puede dejarla en «Registros retirados». El borrado completo de abajo elimina también esos datos.</p></section>
            <section className="space-y-3" id="backup-settings"><h3 className="text-lg font-medium text-orange-50 flex items-center gap-2"><Download size={20}/>Una copia, a tu ritmo</h3><label className="block text-sm text-slate-300">Recordarme una copia<select aria-label="Frecuencia del recordatorio de copia" value={reminder.intervalDays} disabled={backupBusy||started} onChange={event=>void persistBackupReminder(NativeStorage,{...reminder,intervalDays:Number(event.target.value),snoozedUntil:null}).catch(()=>setMessage('No se pudo guardar la frecuencia.'))} className="app-input mt-2"><option value={7}>Cada semana</option><option value={30}>Cada 30 días</option><option value={90}>Cada 3 meses</option><option value={0}>No recordármelo</option></select></label><p className="text-xs leading-relaxed text-slate-400">El aviso aparece al usar Nanapp, si hay datos y cambios desde la última copia. Puedes posponerlo una semana. No crea archivos ni los envía automáticamente.</p><p className="text-sm text-orange-100">{reminder.lastBackupAt?`Último archivo de copia creado: ${new Date(reminder.lastBackupAt).toLocaleDateString('es-ES')}`:'Todavía no hay una copia creada registrada en este dispositivo.'}</p><p className="text-xs text-slate-400">Comprueba que conservas el archivo y su contraseña. Nanapp no puede comprobar si después lo borras o lo mueves.</p><BackupPanel onBusyChange={setBackupBusy}/><DeletedRecordsPanel/></section>
            <section className="rounded-3xl border border-rose-200/20 p-5 space-y-3"><h3 className="text-base text-orange-50 flex items-center gap-2"><Trash2 size={19}/>Borrar los datos de Nanapp</h3><p className="text-sm text-slate-300 leading-relaxed">Elimina perfiles, registros, anotaciones retiradas, historial, ajustes, avisos programados y archivos temporales privados. Se detendrá la reproducción.</p><p className="text-xs text-slate-400 leading-relaxed">No elimina archivos que hayas exportado o compartido ni copias guardadas fuera de Nanapp. Tampoco borra copias anteriores del sistema: revísalas en tu teléfono.</p><button type="button" disabled={backupBusy||started} onClick={()=>{setConfirm(true);setMessage('');}} className="min-h-12 rounded-xl border border-rose-200/30 text-rose-100 px-4 py-3 text-sm disabled:opacity-40">Borrar todos los datos de este dispositivo</button></section>
            {message&&!confirm&&<p role="status" className="text-sm text-amber-200">{message}</p>}
        </div>
        {confirm&&<RecordDialog title="Borrar todos los datos" onClose={()=>{if(!started)setConfirm(false);}} onSave={()=>void erase()} saving={deleting} saveDisabled={!checked||typed!=='BORRAR'} saveLabel={started?'Reintentar borrado':'Borrar definitivamente'} hint="Esta acción no se puede deshacer desde Nanapp."><p className="text-sm text-slate-300">Se borrará toda la información guardada dentro de Nanapp en este dispositivo. Crea una copia antes si quieres conservarla.</p><label className="flex gap-3 text-sm text-slate-200"><input type="checkbox" checked={checked} onChange={event=>setChecked(event.target.checked)} className="w-5 h-5 shrink-0 mt-1"/>Entiendo que se eliminarán los datos y los registros retirados.</label><label className="block text-sm text-slate-300">Escribe BORRAR para confirmar<input aria-label="Escribe BORRAR para confirmar" value={typed} autoComplete="off" onChange={event=>setTyped(event.target.value)} className="app-input mt-2"/></label>{(!checked||typed!=='BORRAR')&&<p className="text-xs text-slate-400">Marca la casilla y escribe BORRAR para habilitar el borrado.</p>}{message&&<p role="alert" className="text-sm text-amber-200">{message}</p>}</RecordDialog>}
    </div>,document.body);
};
