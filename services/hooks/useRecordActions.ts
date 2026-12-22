import { useRef,useState } from 'react';
import { useBabyToolData } from './useBabyToolData';
import { NativeStorage } from '../StorageService';
import { parseLogs,sameRecord,StoredLog } from '../toolLogs';
import type { ToolId } from '../../components/tools/types';

export function useRecordActions<T extends StoredLog>(tool:ToolId) {
    const data=useBabyToolData<T>(tool);
    const pending=useRef<string|null>(null),locked=useRef(false);
    const [saving,setSaving]=useState(false),[error,setError]=useState('');
    const reset=()=>{pending.current=null;setError('');};
    const save=async(entry:T,editing?:T|null)=>{
        if(locked.current)return false;
        locked.current=true;setSaving(true);setError('');
        try {
            const id=editing?.id??pending.current??crypto.randomUUID();pending.current=id;
            const current=parseLogs<T>(NativeStorage.getItem(`dw_tool_data_${tool}`));
            const existing=current.find(log=>log.id===id&&(!editing||log.babyId===editing.babyId))
                ??(editing?current.find(log=>log.babyId===editing.babyId&&sameRecord(log,editing)):undefined);
            if(editing&&!existing)throw new Error('El registro ya no está disponible.');
            // Legacy records acquire a stable identity before their date changes.
            // A retry after a failed flush must find the already edited record.
            if(existing)data.updateLog(log=>sameRecord(log,existing),{...entry,id});
            else data.addLog({...entry,id});
            await NativeStorage.flush();pending.current=null;return true;
        }catch{setError('No se pudo confirmar el guardado. Puedes volver a intentarlo sin duplicar el registro.');return false;}
        finally{locked.current=false;setSaving(false);}
    };
    return {...data,save,saving,error,setError,reset};
}
