import React,{useState} from 'react';
import {NativeStorage} from '../services/StorageService';
export type ReadingSize='normal'|'large'|'larger';
export const readingSize=(saved:string|null):ReadingSize=>saved==='large'||saved==='larger'?saved:'normal';
export const ReadingSettings:React.FC=()=>{
    const [size,setSize]=useState(()=>readingSize(NativeStorage.getItem('nanapp_text_size'))),[error,setError]=useState('');
    const change=async(value:ReadingSize)=>{setSize(value);NativeStorage.setItem('nanapp_text_size',value);window.dispatchEvent(new Event('nanapp_reading_changed'));try{await NativeStorage.flush();setError('');}catch{setError('No se pudo guardar el tamaño para la próxima vez.');}};
    return <section className="rounded-3xl border border-white/10 bg-slate-800/30 p-5 space-y-3"><h3 className="text-base font-medium text-orange-50">Leer con comodidad</h3><label className="block text-sm text-slate-300">Tamaño del texto<select aria-label="Tamaño del texto" value={size} onChange={event=>void change(event.target.value as ReadingSize)} className="app-input mt-2"><option value="normal">Normal</option><option value="large">Grande</option><option value="larger">Más grande</option></select></label><p className="text-xs text-slate-300 leading-relaxed">Elige cómo te resulte más cómodo. También se respeta el tamaño de texto de Android.</p>{error&&<p role="status" className="text-xs text-amber-200">{error}</p>}</section>;
};
