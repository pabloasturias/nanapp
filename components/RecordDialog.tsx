import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { PlaybackShortcut } from '../services/PlaybackContext';
import { useOverlayBack } from '../services/hooks/useOverlayBack';

export const RecordDialog:React.FC<{title:string;onClose:()=>void;onSave:()=>void;saving:boolean;children:React.ReactNode;saveLabel?:string;hint?:string;closeLabel?:string;saveDisabled?:boolean;confirmDiscard?:boolean}>=({title,onClose,onSave,saving,children,saveLabel='Guardar registro',hint,closeLabel='Cerrar formulario',saveDisabled=false,confirmDiscard=true})=>{
    const [height,setHeight]=useState(()=>window.visualViewport?.height??window.innerHeight);
    const dialog=useRef<HTMLDivElement>(null);
    const dirty=useRef(false);
    const [discarding,setDiscarding]=useState(false);
    const requestClose=()=>{if(saving)return;if(confirmDiscard&&dirty.current){setDiscarding(true);return;}onClose();};
    useOverlayBack(requestClose,140);
    useEffect(()=>{
        const previous=document.activeElement as HTMLElement|null;
        dialog.current?.querySelector<HTMLElement>('input:not([disabled]), button:not([disabled])')?.focus();
        return()=>{if(previous?.isConnected)previous.focus();};
    },[]);
    useEffect(()=>{const resize=()=>setHeight(window.visualViewport?.height??window.innerHeight);window.visualViewport?.addEventListener('resize',resize);window.addEventListener('resize',resize);return()=>{window.visualViewport?.removeEventListener('resize',resize);window.removeEventListener('resize',resize);};},[]);
    useEffect(()=>{const key=(event:KeyboardEvent)=>{
        if(event.key==='Tab'){
            const fields=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary')??[]).filter(field=>field.getClientRects().length>0);
            const first=fields[0],last=fields.at(-1);
            if(!first){event.preventDefault();return;}
            if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
            else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
        }
    };window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[onClose,saving]);
    return createPortal(<div ref={dialog} role="dialog" aria-modal="true" aria-label={title} className="readable-surface record-dialog fixed inset-x-0 top-0 z-[140] bg-slate-950/90 p-3 flex items-center justify-center" style={{height}}>
        <form onInputCapture={()=>{dirty.current=true;}} onChangeCapture={()=>{dirty.current=true;}} onSubmit={event=>{event.preventDefault();if(!saving&&!saveDisabled)onSave();}} className="w-full max-w-md max-h-full min-h-0 flex flex-col rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex shrink-0 items-center gap-2 p-4 border-b border-white/10"><h3 className="text-lg text-orange-50 font-medium flex-1">{title}</h3><PlaybackShortcut/><button type="button" aria-label={closeLabel} disabled={saving} onClick={requestClose} className="w-11 h-11 grid place-items-center rounded-xl text-slate-300"><X size={20}/></button></div>
            <div className="record-fields flex-1 min-h-0 overflow-y-auto p-4"><fieldset disabled={saving} className="min-w-0 space-y-5">{children}</fieldset></div>
            <div className="shrink-0 p-4 border-t border-white/10">{discarding&&<div role="alert" className="mb-3 space-y-3"><p className="text-sm text-orange-100">Hay cambios sin guardar. ¿Quieres seguir editando o salir del formulario?</p><div className="flex gap-2"><button type="button" disabled={saving} onClick={()=>setDiscarding(false)} className="app-button-secondary flex-1 text-xs">Seguir editando</button><button type="button" disabled={saving} onClick={onClose} className="app-button-secondary flex-1 text-xs">Salir sin guardar</button></div></div>}<button type="submit" disabled={saving||saveDisabled} className="app-button-primary w-full">{saving?'Guardando…':saveLabel}</button>{hint&&<p className="text-xs text-slate-400 mt-2">{hint}</p>}</div>
        </form>
    </div>,document.body);
};
