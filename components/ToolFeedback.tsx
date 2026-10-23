import React,{useEffect,useState} from 'react';
import { NativeStorage } from '../services/StorageService';
import type { ToolId } from './tools/types';
export const ToolFeedback:React.FC<{tool:ToolId}>=({tool})=>{
    const [message,setMessage]=useState('');
    useEffect(()=>{
        let revision=0,alive=true;let timeout:ReturnType<typeof setTimeout>|undefined;
        const changed=async(event:Event)=>{
            const detail=(event as CustomEvent).detail;if(detail?.toolId!==tool)return;
            const current=++revision;setMessage('Guardando…');
            try{await NativeStorage.flush();if(alive&&current===revision){setMessage(detail.action==='removed'?'Registro retirado. Puedes recuperarlo en Ajustes.':'Guardado en este dispositivo.');clearTimeout(timeout);timeout=setTimeout(()=>setMessage(''),5000);}}
            catch{if(alive&&current===revision)setMessage('No se pudo confirmar el guardado. Revisa el registro antes de continuar.');}
        };
        window.addEventListener('nanapp_data_changed',changed);return()=>{alive=false;clearTimeout(timeout);window.removeEventListener('nanapp_data_changed',changed);};
    },[tool]);
    return message?<p role="status" className="shrink-0 px-4 py-2 bg-orange-100/5 border-b border-orange-100/10 text-xs text-orange-100">{message}</p>:null;
};
