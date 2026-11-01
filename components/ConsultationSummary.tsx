import React,{useState} from 'react';
import { useBaby } from '../services/BabyContext';
import { NativeStorage } from '../services/StorageService';
import { localInputDate,parseLocalDate } from '../services/recordDates';
import { CONSULTATION_SECTIONS,consultationLines,consultationPages,type ConsultationSection } from '../services/consultationSummary';
import { svgToCanvas,canvasBytes } from '../services/keepsakeExport';
import { storyPdf } from '../services/storyExport';
import { saveFile } from '../services/fileExport';
export const ConsultationSummary:React.FC=()=>{
 const {activeBaby}=useBaby();
 const [start,setStart]=useState(()=>localInputDate(Date.now()-30*86400000)),[end,setEnd]=useState(()=>localInputDate()),[sections,setSections]=useState<ConsultationSection[]>(['growth','notes']),[questions,setQuestions]=useState('');
 const [pages,setPages]=useState<string[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const invalidate=()=>{setPages([]);setMessage('');};
 const prepare=()=>{
  if(!activeBaby)return [];
  const from=parseLocalDate(start),last=parseLocalDate(end);
  if(from===null||last===null||last<from||last>new Date().setHours(0,0,0,0))throw new Error('Elige un periodo válido hasta hoy.');
  const after=new Date(last);after.setDate(after.getDate()+1);
  return consultationPages(consultationLines(key=>NativeStorage.getItem(key),{baby:activeBaby,start:from,end:after.getTime(),sections,questions}));
 };
 const preview=()=>{try{const next=prepare();setPages(next);setMessage('Vista previa preparada. Revisa lo que quieres incluir antes de guardar.');}catch(error){setMessage(error instanceof Error?error.message:'No se pudo leer el contenido. Los datos se conservan.');}};
 const exportPdf=async()=>{
  if(busy||!activeBaby)return;setBusy(true);setMessage('Preparando el resumen…');
  try{
   const chosen=pages,images:{jpeg:Uint8Array;width:number;height:number}[]=[];let size=0;
   if(chosen.length>60)throw new Error('Reduce el periodo para guardar menos de 60 páginas.');
   for(let i=0;i<chosen.length;i++){setMessage('Preparando página '+(i+1)+' de '+chosen.length+'…');const canvas=await svgToCanvas(chosen[i],1120);try{const jpeg=await canvasBytes(canvas,'image/jpeg');size+=jpeg.length;if(size>20*1024*1024)throw new Error('Reduce el periodo o las secciones del resumen.');images.push({jpeg,width:canvas.width,height:canvas.height});}finally{canvas.width=0;canvas.height=0;}}
   const result=await saveFile('nanapp-consulta-'+localInputDate()+'.pdf','application/pdf',storyPdf(images));setMessage(result.cancelled?'Guardado cancelado.':'Resumen guardado. Compártelo solo con quien tú elijas.');
  }catch(error){setMessage(error instanceof Error?error.message:'No se pudo guardar el resumen.');}finally{setBusy(false);}
 };
 if(!activeBaby)return null;
 return <details className="rounded-3xl border border-orange-100/20 bg-orange-100/5"><summary className="p-4 text-orange-50 cursor-pointer text-base">Preparar resumen para la consulta</summary><div className="p-4 pt-0 space-y-4"><p className="text-sm text-slate-300">Elige qué incluir de {activeBaby.name}. Se prepara en este dispositivo, sin enviar datos. Es independiente del recuerdo para compartir.</p><fieldset disabled={busy} className="space-y-4"><div className="grid grid-cols-2 gap-3"><label className="text-sm text-slate-300">Desde<input aria-label="Inicio del resumen" type="date" value={start} max={end} onChange={e=>{setStart(e.target.value);invalidate();}} className="app-input mt-2"/></label><label className="text-sm text-slate-300">Hasta<input aria-label="Final del resumen" type="date" value={end} max={localInputDate()} onChange={e=>{setEnd(e.target.value);invalidate();}} className="app-input mt-2"/></label></div><div className="space-y-3">{Object.entries(CONSULTATION_SECTIONS).map(([id,title])=><label key={id} className="flex gap-3 items-center text-sm text-slate-300"><input type="checkbox" checked={sections.includes(id as ConsultationSection)} onChange={e=>{setSections(current=>e.target.checked?[...current,id as ConsultationSection]:current.filter(key=>key!==id));invalidate();}}/>{title}</label>)}</div><label className="block text-sm text-slate-300">Preguntas para llevar, si quieres<textarea aria-label="Preguntas para la consulta" maxLength={6000} rows={3} value={questions} onChange={e=>{setQuestions(e.target.value);invalidate();}} className="app-input mt-2"/></label><div className="flex flex-wrap gap-3"><button type="button" onClick={preview} className="app-button-secondary">Revisar resumen</button><button type="button" disabled={!pages.length} onClick={()=>void exportPdf()} className="app-button-primary disabled:opacity-40">Guardar PDF de consulta</button></div></fieldset>{message&&<p role="status" className="text-sm text-orange-100">{message}</p>}{pages.map((svg,index)=><img key={index} src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)} alt={'Vista previa del resumen, página '+(index+1)} className="w-full rounded-xl border border-slate-600"/>)}<p className="text-xs text-slate-400">Incluye solo registros familiares seleccionados, que pueden estar incompletos. No es un informe médico ni una receta verificada. Los archivos exportados quedan fuera del control de Nanapp.</p></div></details>;
};
