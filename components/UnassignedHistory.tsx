import React, { useCallback, useMemo, useSyncExternalStore } from 'react';
import { NativeStorage } from '../services/StorageService';
import { parseLogs } from '../services/toolLogs';
import { useBaby } from '../services/BabyContext';
import { useLanguage } from '../services/LanguageContext';
import { parseTreatments } from '../services/treatments';

export const UnassignedHistory: React.FC = () => {
    const { babies } = useBaby();
    const { t } = useLanguage();
    const subscribe=useCallback((notify:()=>void)=>{window.addEventListener('nanapp_data_changed',notify);return()=>window.removeEventListener('nanapp_data_changed',notify);},[]);
    const snapshot=useSyncExternalStore(subscribe,()=>JSON.stringify(NativeStorage.getAllData()),()=> '{}');
    const records=useMemo(()=>{
        const result: {tool:string;timestamp:number;label:string;orphan:boolean}[]=[];
        for(const [key,value] of Object.entries(JSON.parse(snapshot) as Record<string,string>)) {
            if (key === 'nanapp_treatments' || (key.startsWith('nanapp_treatments_') && !babies.some(baby => key === `nanapp_treatments_${baby.id}`))) {
                try {
                    for (const treatment of parseTreatments(value)) result.push({tool:'meds',timestamp:0,label:`${treatment.name} · ${treatment.dose} · configuración conservada`,orphan:key !== 'nanapp_treatments'});
                } catch { /* Preserve the original data. */ }
            }
            if(!key.startsWith('dw_tool_data_'))continue;
            try {
                for(const log of parseLogs<any>(value)) {
                    if(log.babyId && babies.some(baby=>baby.id===log.babyId))continue;
                    const label= typeof log.amount==='number'?`${log.amount} ${log.unit ?? 'ml'}`
                        : ['title','content','reason','medName','word','food','vaccineName','activity','type'].map(field=>log[field]).find(value=>typeof value==='string') ?? 'Registro conservado';
                    result.push({tool:key.slice('dw_tool_data_'.length),timestamp:log.timestamp,label,orphan:!!log.babyId});
                }
            } catch { /* Unreadable histories are preserved in storage and in backups. */ }
        }
        return result.sort((a,b)=>b.timestamp-a.timestamp);
    },[snapshot,babies]);
    if(!records.length)return null;
    return <details className="mx-4 mt-5 p-4 rounded-2xl border border-slate-700 bg-slate-900/40">
        <summary className="text-sm text-slate-300 cursor-pointer">Registros conservados aparte ({records.length})</summary>
        <p className="text-xs text-slate-400 my-3">No tienen un perfil disponible o nunca se asignaron a un bebé. Se conservan y se incluyen en tu copia; no se suman a ningún perfil.</p>
        <ul className="space-y-3 max-h-64 overflow-y-auto">{records.map((record,index)=><li key={`${record.tool}-${record.timestamp}-${index}`} className="text-sm text-slate-200">
            <span className="text-xs text-orange-200/70">{t(`tool_${record.tool}` as any)}</span><p className="break-words">{record.label}</p>
            <p className="text-xs text-slate-500">{record.timestamp ? `${new Date(record.timestamp).toLocaleString()} · ` : ''}{record.orphan?'Perfil retirado':'Sin asignar'}</p>
        </li>)}</ul>
    </details>;
};
